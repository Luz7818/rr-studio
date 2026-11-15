import { promises as fs } from "fs";
import { randomUUID } from "crypto";
import { tmpdir } from "os";
import path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createLocalStore } from "./store";
import type { Project } from "./types";

/**
 * localStore 本地持久化正确性:工厂注入根目录 + save 原子写(唯一 tmp + rename)。
 * 并发场景对应「并发 PATCH 期间读者读到半截 JSON」的历史缺陷——原子替换后读者
 * 任何时刻读到的都是某一次完整写入(旧版或新版),绝不出现撕裂内容。
 */

let root = "";
let store: ReturnType<typeof createLocalStore>;

const baseProject = (id: string, version: string): Project => ({
  id,
  title: `并发 ${version}`,
  createdAt: "2026-11-13T00:00:00.000Z",
  updatedAt: "2026-11-13T00:00:00.000Z",
  status: "uploaded",
  sections: [{ id: "s1", heading: "Abstract", text: `payload of ${version}`, chars: 16 }],
  sanitize: { redactions: 0, details: {}, removedAuthorBlock: false },
  // targetJournal 兼作版本标记:最终内容必须与 title 指向同一版本(无跨版本撕裂混合)
  meta: { targetJournal: version, language: "en" },
});

beforeAll(async () => {
  root = await fs.mkdtemp(path.join(tmpdir(), "rr-store-test-"));
  store = createLocalStore(root);
});

afterAll(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

describe("createLocalStore(根目录可注入的本地存储工厂)", () => {
  it("save→get 往返:字段保真", async () => {
    const id = randomUUID();
    const p = baseProject(id, "roundtrip");
    await store.save("local", p);
    const out = await store.get("local", id);
    expect(out).not.toBeNull();
    expect(out!.title).toBe("并发 roundtrip");
    expect(out!.sections[0]?.text).toBe("payload of roundtrip");
    expect(out!.meta.targetJournal).toBe("roundtrip");
    expect(typeof out!.updatedAt).toBe("string");
  });

  it("同一项目 5 次 Promise.all 并发 save:每次 get 均 JSON.parse 成功且内容为其中一次完整写入", async () => {
    const id = randomUUID();
    const versions = ["v0", "v1", "v2", "v3", "v4"];
    await store.save("local", baseProject(id, "v0")); // 预置:并发期间读者至少有旧版可读
    const writes = versions.slice(1).map((v) => store.save("local", baseProject(id, v)));
    const reads = Array.from({ length: 10 }, () => store.get("local", id));
    const results = await Promise.all([...writes, ...reads]);
    const got = results.slice(writes.length) as Array<Project | null>;
    // 每个并发读者都读到完整旧版或完整新版,不因撕裂 JSON 落入 null(catch 吞 parse 错)
    expect(got.every((p) => p !== null)).toBe(true);
    for (const p of got as Project[]) {
      // 内容为某一次完整写入:标记与版本一致,无跨版本字段混合
      expect(p.meta.targetJournal).toMatch(/^v[0-4]$/);
      expect(p.title).toBe(`并发 ${p.meta.targetJournal}`);
      expect(p.sections[0]?.text).toBe(`payload of ${p.meta.targetJournal}`);
    }
    // 收敛后:最终内容恰为其中一次写入
    const final = await store.get("local", id);
    expect(final?.meta.targetJournal).toMatch(/^v[0-4]$/);
    expect(final?.title).toBe(`并发 ${final?.meta.targetJournal}`);
    // 唯一 tmp 名下无互踩:全部 rename 走完,目录不留 .tmp 残留
    const leftovers = (await fs.readdir(path.join(root, "local"))).filter((f) => f.endsWith(".tmp"));
    expect(leftovers).toEqual([]);
  });

  it("remove 后 get 为 null;非法 id 拒绝", async () => {
    const id = randomUUID();
    await store.save("local", baseProject(id, "rm"));
    expect(await store.remove("local", id)).toBe(true);
    expect(await store.get("local", id)).toBeNull();
    expect(await store.get("local", "not-a-uuid")).toBeNull();
    expect(await store.remove("local", "not-a-uuid")).toBe(false);
  });
});
