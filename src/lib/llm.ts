import { jsonrepair } from "jsonrepair";

const BASE_URL = (process.env.LLM_BASE_URL ?? "https://open.bigmodel.cn/api/paas/v4").replace(/\/+$/, "");
const API_KEY = process.env.LLM_API_KEY ?? "";
const MODEL = process.env.LLM_MODEL ?? "glm-4.6";

/**
 * 供应商特定的额外请求体。值为 null 的键表示从默认请求体中删除该字段,
 * 例如 {"response_format": null, "enable_thinking": false} 表示不发送
 * response_format 且关闭思考模式(东南大学 aicloud 等 qwen 部署需要)。
 */
const EXTRA_BODY: Record<string, unknown> = (() => {
  try {
    return process.env.LLM_EXTRA_BODY ? (JSON.parse(process.env.LLM_EXTRA_BODY) as Record<string, unknown>) : {};
  } catch {
    return {};
  }
})();

/**
 * 客户端超时,默认 55s:全部 LLM 路由 maxDuration=60(Vercel serverless),180s 的客户端
 * 超时永远等不到结果就被平台杀掉。本地慢端点可用 LLM_TIMEOUT_MS 显式调高。
 */
export const REQUEST_TIMEOUT_MS = (() => {
  const v = Number(process.env.LLM_TIMEOUT_MS);
  return v > 0 ? v : 55_000;
})();

/** 统一重试规格:网络层错误与 429/500/502/503/504,至多重试 2 次(共 3 次尝试),退避 1.5s→3s */
const MAX_RETRIES = 2;
const RETRY_BACKOFF_MS = [1_500, 3_000];
/** 瞬时服务端错误(限速/网关或上游过载);语义类 4xx(400/401/403 等)不重试,直接抛 */
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * 按「至多重试 2 次(共 3 次尝试),退避 1.5s→3s」的统一规格处理两类瞬时故障:
 * 网络层错误(代理抖动/连接重置/超时)与 429/500/502/503/504(限速/网关过载)。
 * 其余 4xx 是语义错误,原样返回交由调用方抛出,不重试。
 */
async function fetchWithRetry(body: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${BASE_URL}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY}` },
        body,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (RETRYABLE_STATUS.has(res.status) && attempt < MAX_RETRIES) {
        await sleep(RETRY_BACKOFF_MS[attempt]);
        continue;
      }
      return res;
    } catch (e) {
      if (attempt >= MAX_RETRIES) throw e;
      await sleep(RETRY_BACKOFF_MS[attempt]);
    }
  }
}

export const isLlmConfigured = () => API_KEY.length > 0;

export class LlmNotConfiguredError extends Error {
  constructor() {
    super("LLM_API_KEY 未配置,当前为演示模式");
  }
}

export interface LlmMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

async function chat(messages: LlmMessage[], opts?: { json?: boolean }): Promise<string> {
  if (!isLlmConfigured()) throw new LlmNotConfiguredError();
  const body: Record<string, unknown> = { model: MODEL, messages, temperature: 0.3, stream: false };
  if (opts?.json) body.response_format = { type: "json_object" };
  for (const [k, v] of Object.entries(EXTRA_BODY)) {
    if (v === null) delete body[k];
    else body[k] = v;
  }

  const res = await fetchWithRetry(JSON.stringify(body));

  if (!res.ok && opts?.json && res.status === 400) {
    // 部分供应商不支持 response_format,降级重试
    return chat(messages, { json: false });
  }
  if (!res.ok) {
    throw new Error(`LLM 请求失败 ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }

  const ct = res.headers.get("content-type") ?? "";
  const raw = await res.text();
  if (!ct.includes("application/json")) {
    // 网关/WAF 拦截页(如校园网外访问高校端点)会返回 HTML
    throw new Error(
      `LLM 端点返回非 JSON 响应(content-type: ${ct || "未知"})。若为高校内网端点,请确认已连接校园网/VPN。原文片段: ${raw.slice(0, 120)}`,
    );
  }
  const data = JSON.parse(raw) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content ?? "";
  if (!content) throw new Error("LLM 返回内容为空");
  return content;
}

export function extractJson<T>(raw: string): T {
  const cleaned = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error(`LLM 返回内容无法解析为 JSON: ${raw.slice(0, 200)}`);
  }
  const slice = cleaned.slice(start, end + 1);
  try {
    return JSON.parse(slice) as T;
  } catch {
    // 模型偶发 JSON 语法错误(引号未转义/尾逗号等),自动修复后重试
    return JSON.parse(jsonrepair(slice)) as T;
  }
}

/** 要求模型输出 JSON 对象并解析;解析失败自动重试一次,不支持 response_format 的供应商自动降级 */
export async function chatJSON<T>(system: string, user: string): Promise<T> {
  const messages: LlmMessage[] = [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await chat(messages, { json: true });
    try {
      return extractJson<T>(raw);
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error(
    `${lastError instanceof Error ? lastError.message : "JSON 解析失败"}(已重试,模型仍未返回合法 JSON)`,
  );
}

export async function chatText(system: string, user: string): Promise<string> {
  return chat([
    { role: "system", content: system },
    { role: "user", content: user },
  ]);
}

/**
 * 有界并发映射:任意时刻最多 limit 个 fn 在跑,结果按 items 原序返回。
 * 单项失败不吞其他项的结果:队列一定跑完(失败项记下第一个错误),全部结束后
 * 才把该错误抛给调用方——逐项容错(如 Critique 逐段、文献多查询)在 fn 内部自行 try/catch。
 */
export async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  let firstError: unknown;
  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const i = next++;
      try {
        results[i] = await fn(items[i], i);
      } catch (e) {
        firstError ??= e;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(Math.max(limit, 1), items.length) }, () => worker()));
  if (firstError !== undefined) throw firstError;
  return results;
}
