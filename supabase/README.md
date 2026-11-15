# supabase/ —— SaaS 模式数据库

> 用途:存放 Supabase 建表迁移 SQL。开放注册(SaaS 模式)前在 Supabase SQL Editor 执行。

`migration.sql` 是主库结构事实源:projects(稿件,`data jsonb` 存完整 Project)、
profiles(方案,注册触发器自动建档)、invite_codes(内测邀请码,仅 service role 可读写)、
llm_usage(SaaS 免费档 LLM 月度限额计数)四张表加 RLS;`migration-002-shares.sql` 增量建
report_shares(只读分享,owner 全权 RLS、anon 无任何 select 策略,公开兑换走 service role)。
本地模式(未配 Supabase 环境变量)完全不碰数据库。

## 文件清单

| 文件 | 干什么 | 备注 |
|---|---|---|
| `migration.sql` | 建表 + 索引 + 注册触发器 + RLS 策略 + `increment_llm_usage` 函数 | 幂等(if not exists / drop if exists),可重复执行 |
| `migration-002-shares.sql` | `report_shares` 分享表 + RLS(v0.22.0 增量) | 幂等可重复执行;公开读取依赖 `SUPABASE_SERVICE_ROLE_KEY` |

## 和谁打交道

- **上游**:`src/lib/store.ts`(supabaseStore 的表名与字段必须与本 SQL 一致)、
  `src/lib/quota.ts`(读 `profiles.plan` 计数 `projects.created_at`,经 `increment_llm_usage`
  计数 `llm_usage`)、`src/lib/share.ts`(读写 `report_shares`,公开兑换走 service role)、
  `src/app/api/auth/signup`(service role 校验 `invite_codes`)。
- **下游**:Supabase 项目本体;`docs/DEPLOYMENT.md` 的接入步骤以本文件为核心。
- **改这里之后要跑**:Supabase SQL Editor 重新执行 + `npm run build` + 演示模式 smoke;
  表结构变更需同步检查 `store.ts`/`quota.ts` 字段名。

## 别动

- 已在用的线上库**禁止改写既有列语义**(尤其 `data jsonb` 的内部结构)——应用按整文档读写,
  删字段等于删用户数据;演进只能加列或加 JSON 字段。
- `invite_codes` 不建任何 client 策略是有意的(仅 service role),别为「方便」加 anon 策略;
  `report_shares` 的 anon 无任何 select 策略同理(公开读取走 service role 兑换,防存在性探测)。
