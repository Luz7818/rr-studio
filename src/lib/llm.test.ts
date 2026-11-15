import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * ─── LLM 调用层:统一重试规格 / 超时覆盖 / 有界并发助手 ──────────────────────────
 *
 * llm.ts 在模块加载时读取环境变量(API_KEY / LLM_TIMEOUT_MS 等),因此每个用例先
 * vi.resetModules() 再 stubEnv,动态 import 拿到按当前环境求值的新实例。
 * fetch 全程 stub,不真调模型(docs/TESTING.md「LLM 相关模块用注入 mock」)。
 * 重试用例用 fake timers 精确驱动 1.5s→3s 退避并断言调用节奏,不在真实时钟上等 4.5s。
 */

const loadLlm = () => import("./llm");

const okContent = (content: string) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

const statusResponse = (status: number, body = "blocked") =>
  new Response(body, { status, headers: { "content-type": "application/json" } });

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("chat 统一重试规格(网络错误与 429/500/502/503/504:至多 2 次重试,退避 1.5s→3s)", () => {
  beforeEach(() => {
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubEnv("LLM_TIMEOUT_MS", "");
    vi.useFakeTimers();
  });

  it("网络层错误两次后成功:fetch 共 3 次", async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(okContent("ok"));
    vi.stubGlobal("fetch", fetchMock);
    const { chatText } = await loadLlm();
    const p = chatText("sys", "user");
    const assertion = expect(p).resolves.toBe("ok");
    await vi.advanceTimersByTimeAsync(1_500);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(3_000);
    await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("429 两次后 200:成功且 fetch 共 3 次", async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(statusResponse(429))
      .mockResolvedValueOnce(statusResponse(429))
      .mockResolvedValueOnce(okContent("ok"));
    vi.stubGlobal("fetch", fetchMock);
    const { chatText } = await loadLlm();
    const p = chatText("sys", "user");
    const assertion = expect(p).resolves.toBe("ok");
    await vi.advanceTimersByTimeAsync(1_500);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(3_000);
    await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("连续 3 次 429:退避 1.5s→3s 穷尽后抛错且含状态码", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(statusResponse(429));
    vi.stubGlobal("fetch", fetchMock);
    const { chatText } = await loadLlm();
    const p = chatText("sys", "user");
    const assertion = expect(p).rejects.toThrow(/429/);
    await vi.advanceTimersByTimeAsync(1_500);
    expect(fetchMock).toHaveBeenCalledTimes(2); // 第一次退避恰为 1.5s
    await vi.advanceTimersByTimeAsync(3_000);
    expect(fetchMock).toHaveBeenCalledTimes(3); // 第二次退避恰为 3s
    await assertion;
  });

  it("连续 3 次 500:同款,穷尽后抛错且含状态码", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(statusResponse(500));
    vi.stubGlobal("fetch", fetchMock);
    const { chatText } = await loadLlm();
    const p = chatText("sys", "user");
    const assertion = expect(p).rejects.toThrow(/500/);
    await vi.advanceTimersByTimeAsync(1_500);
    await vi.advanceTimersByTimeAsync(3_000);
    await assertion;
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("400 语义错误:立即抛、fetch 仅 1 次(不重试)", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(statusResponse(400, "bad request"));
    vi.stubGlobal("fetch", fetchMock);
    const { chatText } = await loadLlm();
    await expect(chatText("sys", "user")).rejects.toThrow(/400/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("400 + json 降级路径(既有行为不回退)", () => {
  beforeEach(() => {
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubEnv("LLM_TIMEOUT_MS", "");
  });

  it("response_format 不支持(400)→ 去掉 json 重发一次并成功", async () => {
    const fetchMock = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(statusResponse(400, "response_format unsupported"))
      .mockResolvedValueOnce(okContent('{"ok":true}'));
    vi.stubGlobal("fetch", fetchMock);
    const { chatJSON } = await loadLlm();
    await expect(chatJSON("sys", "user")).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const secondBody = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body ?? "{}")) as Record<string, unknown>;
    expect(secondBody.response_format).toBeUndefined(); // 降级后不再发送 response_format
  });
});

describe("请求超时:默认 55s,LLM_TIMEOUT_MS 可覆盖", () => {
  it("LLM_TIMEOUT_MS=1000 → 导入的超时常量 = 1000", async () => {
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubEnv("LLM_TIMEOUT_MS", "1000");
    const { REQUEST_TIMEOUT_MS } = await loadLlm();
    expect(REQUEST_TIMEOUT_MS).toBe(1000);
  });

  it("未设置 LLM_TIMEOUT_MS → 默认 55_000(≤ 60s serverless maxDuration)", async () => {
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubEnv("LLM_TIMEOUT_MS", "");
    const { REQUEST_TIMEOUT_MS } = await loadLlm();
    expect(REQUEST_TIMEOUT_MS).toBe(55_000);
  });
});

describe("mapWithConcurrency 有界并发", () => {
  it("5 项 limit 2:峰值并发 ≤2 且结果保持原序", async () => {
    const { mapWithConcurrency } = await loadLlm();
    let inFlight = 0;
    let peak = 0;
    const fn = async (n: number) => {
      inFlight += 1;
      peak = Math.max(peak, inFlight);
      // 各项耗时不同:完成顺序 ≠ 下标顺序,验证结果仍按原序落位
      await new Promise((r) => setTimeout(r, 5 - n));
      inFlight -= 1;
      return n * 10;
    };
    const results = await mapWithConcurrency([0, 1, 2, 3, 4], 2, fn);
    expect(results).toEqual([0, 10, 20, 30, 40]);
    expect(peak).toBe(2); // 上限吃满且从未越界(≤2)
  });

  it("单项失败:其余项全部跑完、结果不丢,整体抛出该错误", async () => {
    const { mapWithConcurrency } = await loadLlm();
    const done: number[] = [];
    const fn = async (n: number) => {
      await new Promise((r) => setTimeout(r, 2));
      if (n === 2) throw new Error(`boom ${n}`);
      done.push(n);
      return n * 10;
    };
    await expect(mapWithConcurrency([0, 1, 2, 3, 4], 2, fn)).rejects.toThrow("boom 2");
    expect(done.sort()).toEqual([0, 1, 3, 4]); // 其余 4 项的结果都算出,未被单项失败吞掉
  });
});
