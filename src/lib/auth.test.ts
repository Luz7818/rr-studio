import { describe, expect, it } from "vitest";
import { mapAuthError } from "./auth";

/**
 * ─── Supabase 登录错误信息中文化(mapAuthError 纯函数)──────────────────────────
 *
 * login 路由此前直接透传 Supabase 英文 error.message;mapAuthError 把已登记串映射为
 * 中文,未识别串原样返回以保留排查线索。SaaS 登录链路的端到端验证归 DEPLOYMENT 清单
 * (docs/TESTING.md),此处覆盖纯函数映射。
 */

describe("mapAuthError(Supabase 登录错误中文化)", () => {
  it("已登记英文串逐条返回中文", () => {
    expect(mapAuthError("Invalid login credentials")).toBe("邮箱或密码不正确");
    expect(mapAuthError("Email not confirmed")).toBe("邮箱尚未验证,请先查收验证邮件");
    expect(mapAuthError("Email rate limit exceeded")).toBe("请求过于频繁,请稍后再试");
    expect(mapAuthError("User already registered")).toBe("该邮箱已注册,请直接登录");
    expect(mapAuthError("Password should be at least 6 characters")).toBe("密码强度不足,请查看密码要求");
    expect(mapAuthError("Unable to validate email address: invalid format")).toBe("邮箱格式不正确");
    expect(mapAuthError("Signups not allowed for this instance")).toBe("当前未开放注册");
    expect(mapAuthError("User banned")).toBe("该账号已被禁用");
    expect(mapAuthError("Failed to fetch")).toBe("网络异常,请稍后重试");
  });

  it("大小写与空白变体同样命中(真实 Supabase 串形态)", () => {
    expect(mapAuthError("invalid login credentials")).toBe("邮箱或密码不正确");
    expect(mapAuthError("EMAIL NOT CONFIRMED")).toBe("邮箱尚未验证,请先查收验证邮件");
  });

  it("未识别串原样返回(保留排查线索)", () => {
    const unknown = "Database error saving new user";
    expect(mapAuthError(unknown)).toBe(unknown);
    expect(mapAuthError("Access token expired")).toBe("Access token expired");
  });

  it("空串与中文串安全原样返回", () => {
    expect(mapAuthError("")).toBe("");
    expect(mapAuthError("请先登录")).toBe("请先登录");
  });
});
