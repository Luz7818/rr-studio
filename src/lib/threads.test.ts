import { describe, expect, it } from "vitest";
import { pickThreadInput } from "./threads";

/**
 * ─── PATCH 线程写路径白名单闸 ──────────────────────────────────────────────────
 *
 * 此前两个 PATCH 路由的新线程分支是整包 push({...incoming, updatedAt}),客户端可注入
 * 任意额外字段入库并随 GET 回读;pickThreadInput 是唯一的入库形状(threads.ts)。
 */

const BASE = { commentId: "c1", commentText: "baseline issue", type: "minor" } as const;

describe("pickThreadInput(PATCH 线程白名单闸)", () => {
  it("额外字段(hacker 等)经挑取后消失,不随线程入库", () => {
    const t = pickThreadInput({ ...BASE, hacker: "pwned", isAdmin: true, sections: [{ evil: 1 }] });
    expect(t).not.toBeNull();
    const raw = JSON.stringify(t);
    expect(raw).not.toContain("hacker");
    expect(raw).not.toContain("pwned");
    expect(raw).not.toContain("isAdmin");
    expect(raw).not.toContain("evil");
  });

  it("verdict 传「bogus」被弃(不落值)", () => {
    const t = pickThreadInput({ ...BASE, verdict: "bogus" });
    expect(t?.verdict).toBeUndefined();
    expect(JSON.stringify(t)).not.toContain("verdict");
  });

  it("verdict 合法值 valid/invalid 收下,null/缺省归 undefined", () => {
    expect(pickThreadInput({ ...BASE, verdict: "valid" })?.verdict).toBe("valid");
    expect(pickThreadInput({ ...BASE, verdict: "invalid" })?.verdict).toBe("invalid");
    expect(pickThreadInput({ ...BASE, verdict: null })?.verdict).toBeUndefined();
    expect(pickThreadInput(BASE)?.verdict).toBeUndefined();
  });

  it("非法 type 归「minor」,合法 major/minor 原样收下", () => {
    expect(pickThreadInput({ ...BASE, type: "bogus" })?.type).toBe("minor");
    expect(pickThreadInput({ ...BASE, type: "MAJOR" })?.type).toBe("minor");
    expect(pickThreadInput({ ...BASE, type: "major" })?.type).toBe("major");
    expect(pickThreadInput({ ...BASE, type: "minor" })?.type).toBe("minor");
  });

  it("commentId 缺失(非字符串/空白)或整体非对象 → null", () => {
    expect(pickThreadInput({ commentText: "x", type: "minor" })).toBeNull();
    expect(pickThreadInput({ ...BASE, commentId: "" })).toBeNull();
    expect(pickThreadInput({ ...BASE, commentId: "   " })).toBeNull();
    expect(pickThreadInput({ ...BASE, commentId: 42 })).toBeNull();
    expect(pickThreadInput(null)).toBeNull();
    expect(pickThreadInput("junk")).toBeNull();
    expect(pickThreadInput(42)).toBeNull();
  });

  it("最小合法输入(commentId+commentText+type)通过,draft/polished/reviewer 归一为空串", () => {
    const t = pickThreadInput(BASE);
    expect(t).toEqual({
      commentId: "c1",
      reviewer: "",
      type: "minor",
      commentText: "baseline issue",
      draft: "",
      polished: "",
      verdict: undefined,
      commitment: undefined,
      updatedAt: expect.any(String),
    });
  });

  it("updatedAt 一律服务端生成,客户端传入值不被信任", () => {
    const t = pickThreadInput({ ...BASE, updatedAt: "1999-01-01T00:00:00.000Z" });
    expect(t?.updatedAt).not.toBe("1999-01-01T00:00:00.000Z");
    expect(Number.isNaN(Date.parse(t?.updatedAt ?? ""))).toBe(false);
  });

  it("commitment 与存量合并同口径:trim 后空白归 undefined,非字符串归 undefined", () => {
    expect(pickThreadInput({ ...BASE, commitment: "  改 Methods 增基线  " })?.commitment).toBe("改 Methods 增基线");
    expect(pickThreadInput({ ...BASE, commitment: "   " })?.commitment).toBeUndefined();
    expect(pickThreadInput({ ...BASE, commitment: 123 })?.commitment).toBeUndefined();
  });

  it("reviewer 非字符串归一为空串,字符串原样收下", () => {
    expect(pickThreadInput({ ...BASE, reviewer: 7 })?.reviewer).toBe("");
    expect(pickThreadInput({ ...BASE, reviewer: "Reviewer #2" })?.reviewer).toBe("Reviewer #2");
  });
});
