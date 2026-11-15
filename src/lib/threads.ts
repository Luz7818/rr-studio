import type { ResponseThread } from "./types";

/**
 * PATCH 线程写路径白名单闸:客户端提交的线程对象只挑取白名单字段并归一类型,
 * 杜绝任意额外字段整包入库并随 GET 回读。
 * - commentId 缺失(非字符串/空白)返回 null,调用方跳过该条;
 * - 非法 type 归「minor」;verdict 只收 valid/invalid,其余(含 null/bogus)视为缺省;
 * - commitment 与存量合并同口径:trim 后空白归 undefined;
 * - updatedAt 一律服务端生成,不信任客户端值。
 */
export function pickThreadInput(incoming: unknown): ResponseThread | null {
  if (typeof incoming !== "object" || incoming === null) return null;
  const t = incoming as Record<string, unknown>;
  if (typeof t.commentId !== "string" || !t.commentId.trim()) return null;
  return {
    commentId: t.commentId,
    reviewer: typeof t.reviewer === "string" ? t.reviewer : "",
    type: t.type === "major" ? "major" : "minor",
    commentText: typeof t.commentText === "string" ? t.commentText : "",
    draft: typeof t.draft === "string" ? t.draft : "",
    polished: typeof t.polished === "string" ? t.polished : "",
    verdict: t.verdict === "valid" || t.verdict === "invalid" ? t.verdict : undefined,
    commitment: typeof t.commitment === "string" ? t.commitment.trim() || undefined : undefined,
    updatedAt: new Date().toISOString(),
  };
}
