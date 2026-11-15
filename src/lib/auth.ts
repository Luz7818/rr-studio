import { NextResponse } from "next/server";
import { createSupabaseServerClient, isSupabaseConfigured } from "./supabase/server";
import { localStore, supabaseStore, type ProjectStore } from "./store";

export const isSaasMode = isSupabaseConfigured;

/**
 * Supabase auth 错误信息中文化:常见英文串映射为中文文案(大小写不敏感),
 * 未识别串原样返回——保留原始线索,便于排查新出现的错误形态。
 */
const AUTH_ERROR_MAP: Array<[RegExp, string]> = [
  [/invalid login credentials/i, "邮箱或密码不正确"],
  [/email not confirmed/i, "邮箱尚未验证,请先查收验证邮件"],
  [/rate limit/i, "请求过于频繁,请稍后再试"],
  [/user already registered/i, "该邮箱已注册,请直接登录"],
  [/password should be at least/i, "密码强度不足,请查看密码要求"],
  [/unable to validate email address|invalid email/i, "邮箱格式不正确"],
  [/signups not allowed/i, "当前未开放注册"],
  [/user banned/i, "该账号已被禁用"],
  [/failed to fetch|fetch failed|network/i, "网络异常,请稍后重试"],
];

export function mapAuthError(message: string): string {
  for (const [re, zh] of AUTH_ERROR_MAP) {
    if (re.test(message)) return zh;
  }
  return message;
}

export interface SessionUser {
  id: string;
  email?: string;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user ? { id: user.id, email: user.email ?? undefined } : null;
  } catch {
    // Supabase 不可达(网络抖动/构建期预渲染)按未登录处理,与 proxy.ts 容错口径一致
    return null;
  }
}

export interface ApiContext {
  store: ProjectStore;
  userId: string;
  saas: boolean;
  user: SessionUser | null;
}

/** API 路由统一入口:本地模式用 localStore("local"),SaaS 模式强制登录并按用户隔离 */
export async function getApiContext(): Promise<
  { ok: true; ctx: ApiContext } | { ok: false; res: NextResponse }
> {
  if (isSupabaseConfigured()) {
    const user = await getSessionUser();
    if (!user) {
      return { ok: false, res: NextResponse.json({ error: "请先登录" }, { status: 401 }) };
    }
    return { ok: true, ctx: { store: supabaseStore, userId: user.id, saas: true, user } };
  }
  return { ok: true, ctx: { store: localStore, userId: "local", saas: false, user: null } };
}
