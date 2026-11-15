import { afterEach, describe, expect, it, vi } from "vitest";
import { searchLiterature } from "./literature";

/**
 * ─── 文献检索编排:查询间并行 / S2 兜底 / 去重排序 ──────────────────────────────
 *
 * searchLiterature 原为三条查询串行 for-await(单查询 OpenAlex 20s + S2 兜底 20s,
 * 最坏 120s);现查询间经 mapWithConcurrency 并行。fetch 全程 stub:
 * - 并行性用「手动控制的延迟 Promise」证明——任一 resolve 前三条查询的首次 fetch 均已发出
 *   (串行实现下此处 fetchMock 只会被调 1 次,用例天然咬住回归);
 * - 兜底/去重/排序断言确保编排迁移不改检索语义。
 */

afterEach(() => {
  vi.unstubAllGlobals();
});

const openAlexOk = (works: Array<Record<string, unknown>>) =>
  new Response(JSON.stringify({ results: works }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

const s2Ok = (papers: Array<Record<string, unknown>>) =>
  new Response(JSON.stringify({ data: papers }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

const work = (title: string, year: number, citedBy: number) => ({
  display_name: title,
  publication_year: year,
  cited_by_count: citedBy,
});

function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe("searchLiterature 查询间并行(mapWithConcurrency)", () => {
  it("三条查询的首次 fetch 在任一 resolve 前已全部发出(并行)", async () => {
    const pending: Array<ReturnType<typeof deferred<Response>>> = [];
    const fetchMock = vi.fn<typeof fetch>(() => {
      const d = deferred<Response>();
      pending.push(d);
      return d.promise;
    });
    vi.stubGlobal("fetch", fetchMock);

    const p = searchLiterature(["alpha query", "beta query", "gamma query"]);
    // 三条查询的首次 fetch(OpenAlex)同步全部在途;串行实现此处只会是 1
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(pending).toHaveLength(3);

    for (const [i, d] of pending.entries()) {
      d.resolve(openAlexOk([work(`Paper ${i}`, 2024, 10)]));
    }
    const out = await p;
    expect(out.errors).toEqual([]);
    expect(out.papers.map((x) => x.title).sort()).toEqual(["Paper 0", "Paper 1", "Paper 2"]);
  });

  it("单查询 OpenAlex 抛错后仍走 Semantic Scholar 兜底", async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("boom", { status: 500 }))
      .mockResolvedValueOnce(
        s2Ok([
          {
            title: "S2 Fallback Paper",
            year: 2024,
            venue: "Journal of Testing",
            citationCount: 7,
            authors: [{ name: "Alice" }],
            abstract: "fallback abstract",
            externalIds: { DOI: "10.1/fallback" },
            url: "",
          },
        ]),
      );
    vi.stubGlobal("fetch", fetchMock);

    const out = await searchLiterature(["solo query"]);
    expect(out.source).toBe("Semantic Scholar");
    expect(out.errors).toHaveLength(1);
    expect(out.errors[0]).toContain("OpenAlex(solo query)");
    expect(out.errors[0]).toContain("500");
    expect(out.papers).toHaveLength(1);
    expect(out.papers[0].title).toBe("S2 Fallback Paper");
    expect(out.papers[0].url).toBe("https://doi.org/10.1/fallback");
  });

  it("normTitle 去重(同形变体按首现保留)与 citedBy 优先/年份其次排序不回归", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      openAlexOk([
        work("Attention Is All You Need", 2023, 5), // 首现保留
        work("ATTENTION IS ALL YOU NEED!", 2024, 99), // 同 normTitle 键 → 丢弃
        work("Deep RL for Traffic", 2025, 50),
        work("Other Work", 2024, 5), // 与首条同被引:年份新者在前
      ]),
    );
    vi.stubGlobal("fetch", fetchMock);

    const out = await searchLiterature(["dedupe query"]);
    expect(out.papers.map((p) => p.title)).toEqual([
      "Deep RL for Traffic",
      "Other Work",
      "Attention Is All You Need",
    ]);
    expect(out.papers.some((p) => p.citedBy === 99)).toBe(false);
  });
});
