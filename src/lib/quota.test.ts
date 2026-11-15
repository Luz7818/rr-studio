import { afterEach, describe, expect, it, vi } from "vitest";
import { localPlanInfo, monthStartIso } from "./quota";

/**
 * ─── 本地额度口径(monthStartIso / localPlanInfo)────────────────────────────────
 *
 * getPlanInfo(SaaS 分支)依赖 Supabase 连接,不在单测覆盖(docs/TESTING.md:配额模块
 * 归入 SaaS 全链路验收);此处覆盖纯函数部分。getPlanInfo 与 monthStartIso 的一致性
 * 由「同一公式抽取」保证:monthStartIso 即原 getPlanInfo:43 的内联表达式原样收口,
 * SaaS 分支除该替换外零改动。
 */

afterEach(() => {
  vi.useRealTimers();
});

describe("monthStartIso", () => {
  it("返回当月 UTC 首日 0 点的 ISO 串", () => {
    vi.useFakeTimers({ now: new Date("2026-11-13T10:30:45.123Z") });
    expect(monthStartIso()).toBe("2026-11-01T00:00:00.000Z");
  });

  it("UTC 月初边界不串月(固定在当月首日 0 点)", () => {
    vi.useFakeTimers({ now: new Date("2027-01-01T00:00:00.000Z") });
    expect(monthStartIso()).toBe("2027-01-01T00:00:00.000Z");
  });

  it("与 getPlanInfo 原内联公式同构(独立复核)", () => {
    vi.useFakeTimers({ now: new Date("2026-06-18T23:11:02.000Z") });
    const now = new Date();
    const expected = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
    expect(monthStartIso()).toBe(expected);
  });
});

describe("localPlanInfo(本地模式 PlanInfo,used=当前自然月已创建稿件数)", () => {
  it("上月 createdAt 的项目排除在 used 之外,本月项目计入", () => {
    const now = new Date();
    // 上月 15 号:对任何运行时刻都严格早于当月首日(跨年也成立,Date.UTC 月份可负)
    const lastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15)).toISOString();
    const plan = localPlanInfo([
      { createdAt: lastMonth },
      { createdAt: now.toISOString() },
      { createdAt: now.toISOString() },
    ]);
    expect(plan.used).toBe(2);
  });

  it("tier 恒为「local」,limit 恒 null,planExpiresAt 恒 null", () => {
    const plan = localPlanInfo([]);
    expect(plan.tier).toBe("local");
    expect(plan.limit).toBeNull();
    expect(plan.planExpiresAt).toBeNull();
    expect(plan.used).toBe(0);
  });
});
