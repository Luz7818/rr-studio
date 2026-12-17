# 架构总览

> 用途:要理解或修改架构的人。架构决策、目录结构、数据组织、模块依赖。操作步骤看 `docs/GET-START.md`。

## 总体架构

Next.js 16 App Router 单体全栈:同一进程承载 React 页面与 Route Handlers(Node runtime API)。
根布局声明 `force-dynamic`,全部页面按请求渲染(`next.config.ts` 关闭 PPR;构建输出除
`icon.svg`/`opengraph-image` 外均为动态路由)。无独立后端。两条运行主线:

- **请求线**:浏览器 → `src/proxy.ts`(SaaS 模式下校验会话、放行公开页)→ 页面或 API →
  `getApiContext()`(鉴权 + 选存储)→ 存储 → 响应。
- **LLM 线**:API 路由 → `lib/llm.ts`(OpenAI 兼容 chat,统一超时/重试规格/WAF 识别/有界并发)→
  `lib/prompts.ts` 提示词 → `jsonrepair` 兜底解析 → 结果并入 Project → 存储落盘。

关键决策(变更需在 `HISTORY.md` 记录缘由):

1. **双模式**:是否配置 Supabase 环境变量决定本地/SaaS 模式,代码零分叉——所有 API 通过
   `getApiContext()` 拿到 `{store, userId}`,本地模式固定 `userId="local"`。
2. **Project 单 JSON 文档**:一个稿件 = 一份 `Project`(含 sections/critique/reviews/responses/
   revision/seminar/literature),整读整写,无局部更新。规模(单稿 < 数 MB)下换来零迁移成本;
   Supabase 侧存 `data jsonb`。
3. **提示词即产品**:全部 LLM 提示词集中在 `lib/prompts.ts`,调优不散落在路由里。
4. **演示模式兜底**:`isLlmConfigured()` 为假时各路由走 `lib/mocks.ts` 占位实现,流水线永远可走通。
5. **文献 grounding**:审稿前可选检索(OpenAlex→S2 兜底),真实文献清单注入审稿提示词并
   禁止编造引用;结果存 `project.literature` 供初稿审稿与修改稿重审共用。

## 目录结构

```
src/
├── app/                  页面与 API(App Router 约定)
│   ├── api/              25 个 Route Handler,见下表
│   ├── auth/callback/    邮箱确认回调(code 换 session)
│   ├── changelog/        更新日志页(公开)
│   ├── guide/            使用指南页(公开)
│   ├── insights/         审稿洞察页
│   ├── login/ signup/    认证页
│   ├── pricing/          定价页(公开)
│   ├── privacy/          隐私说明页(公开)
│   ├── projects/[id]/    流水线工作台(7 页签)
│   ├── s/[token]/        只读分享页(公开,token 校验不过 404)
│   ├── layout.tsx        根布局:元数据/OG + 按会话分壳(营销壳/应用壳),force-dynamic
│   ├── page.tsx          首页:本地模式=仪表盘,SaaS 未登录=落地页
│   ├── globals.css       Tailwind v4 令牌与全局样式
│   ├── icon.svg / favicon.ico   站点图标(icon.svg 优先)
│   └── opengraph-image.tsx      OG 卡(构建期静态生成)
├── components/           可复用 UI(16 个,逐个职责见 docs/PAGE-STRUCTURE.md 组件表)
├── lib/                  核心逻辑(见下)
├── types/                mammoth 类型 shim
└── proxy.ts              Next 16 路由保护(middleware 新名)
```

`src/lib/` 模块与职责:

| 模块 | 职责 |
|---|---|
| `types.ts` | 全部领域类型;`Project` 是中心文档 |
| `parse.ts` | PDF/DOCX/文本 → 章节(IMRaD 启发式);`readUploadPayload`(multipart/JSON 取文 + 大小闸)与 `sectionizeAndSanitize`(切分+逐节脱敏)供上传类路由共用 |
| `sanitize.ts` | 敏感信息打码规则与报告 |
| `llm.ts` | OpenAI 兼容客户端;`LLM_EXTRA_BODY`;jsonrepair;统一重试规格(网络错与 429/500/502/503/504 重试 2 次,语义 4xx 不重试)、默认 55s 超时(`LLM_TIMEOUT_MS` 可覆)、`mapWithConcurrency` 有界并发 |
| `prompts.ts` | 全部提示词与 persona 定义 |
| `mocks.ts` | 演示模式占位实现 |
| `store.ts` | `ProjectStore` 接口 + 本地文件/Supabase 双实现;本地写经 `atomicWriteJson`(唯一 tmp + rename)原子替换,`createLocalStore(root)` 工厂根目录可注入 |
| `threads.ts` | `pickThreadInput`:PATCH 新线程白名单闸(挑取白名单字段并归一类型,commentId 缺失返回 null) |
| `auth.ts` | `getApiContext()`:API 统一鉴权入口;`mapAuthError` 登录错误文案中文化 |
| `quota.ts` | 方案读取与免费额度(自然月);`monthStartIso` + `localPlanInfo` 本地口径 |
| `literature.ts` | OpenAlex/Semantic Scholar 检索(多查询并行,单查询内 OpenAlex→S2 兜底)、摘要重建、去重排序 |
| `citations.ts` | 引用导出三纯函数(BibTeX/APA/GB-T 7714),期望值与 CSL 实渲染对拍 |
| `share.ts` | 报告分享:create/redeem/revoke/list 双实现 + 只读投影白名单(404 防探测语义);本地 `withIndexLock` 互斥锁 + 过期/撤销跨项目清扫 |
| `supabase/server.ts` | SSR 客户端工厂 |

## API 路由一览

| 路由 | 方法 | 作用 |
|---|---|---|
| `api/projects` | GET/POST | 列表+方案信息 / 上传解析(含额度检查) |
| `api/projects/[id]` | GET/PATCH/DELETE | 读 / 标题·期刊·采纳·线程·清修改稿 / 删 |
| `api/projects/[id]/critique` | POST | 逐段 Critique |
| `api/projects/[id]/literature` | POST | 文献对标检索 |
| `api/projects/[id]/review` | POST | 三位审稿人 + 重建回复线程(保留草稿/裁决) |
| `api/projects/[id]/responses` | PATCH/POST | 保存草稿·裁决·承诺 / AI 打磨单条 |
| `api/projects/[id]/responses/commitments` | POST | AI 批量提取修改承诺 |
| `api/projects/[id]/cover-letter` | POST | Cover Letter |
| `api/projects/[id]/seminar` | POST | 组会大纲+讲稿+Q&A |
| `api/projects/[id]/seminar/pptx` | GET | PPTX 导出(讲稿在备注) |
| `api/projects/[id]/revision` | POST | 上传修改稿(解析+脱敏) |
| `api/projects/[id]/revision/summary` | POST | 逐节差异+总评 |
| `api/projects/[id]/revision/re-review` | POST | 修改稿重审 |
| `api/projects/[id]/revision/promise-check` | POST | 承诺兑现核查 |
| `api/projects/[id]/export/*` | GET | Word 导出 ×3(response-letter/critique/cover-letter)+ 引用列表 ×1(citations?format=bibtex\|apa\|gbt7714) |
| `api/projects/[id]/share` | POST/GET | 创建分享({url, expiresAt})/ 列出有效分享(owner 管理视图) |
| `api/projects/[id]/share/[shareId]` | DELETE | 软撤销分享(置 revoked_at) |
| `api/share/[token]` | GET | 公开兑换只读投影;校验不过(不存在/过期/撤销)一律 404 防探测 |
| `api/auth/*`、`auth/callback` | — | 注册/登录/登出/确认回调 |
| `api/insights` | GET | 跨项目聚合(命中率/兑现率) |

共 26 个 Route Handler:25 个在 `src/app/api/`(`find src/app/api -name route.ts` 输出 25 行),
另有 `src/app/auth/callback/route.ts` 1 个(`find src/app -name route.ts` 输出 26 行)。

## 数据组织

- **本地模式**:`.data/projects/<userId>/<uuid>.json`,每稿一文件;旧版单层目录首次访问自动迁入
  `local/`。分享记录在 `.data/shares/<token>.json`(附 `index.json` 项目索引)。整目录已 gitignore。
- **SaaS 模式**:`projects` 表(`id uuid PK, user_id, title, status, data jsonb, created_at,
  updated_at`),`data` 即完整 Project;RLS 限定 `auth.uid() = user_id`;`profiles`(方案)、
  `invite_codes`(邀请码,仅 service role)建表见 `supabase/migration.sql`;`report_shares`
  (分享,owner 全权 RLS、anon 无策略,公开读取走 service role)见 `supabase/migration-002-shares.sql`。
- **`.env.local`**:LLM 与 Supabase 凭据,gitignore;模板在 `.env.example`。

## 模块依赖

```
页面(components) ──▶ API 路由(app/api)
                        │
                getApiContext(auth.ts) ──▶ store.ts ──▶ .data/ 或 Supabase
                        │
                quota.ts(SaaS 上传额度检查)
                        │
                llm.ts ──▶ prompts.ts(与 mocks.ts 互为演示兜底)
                        │            ▲
                literature.ts(检索) ┘(审稿提示词注入)
parse.ts + sanitize.ts(上传与修改稿共用)
```

依赖规则:`lib/` 不得 import 页面代码;API 路由不得绕过 `getApiContext` 直接触存储;
新增 LLM 能力 = `prompts.ts` 加提示词 + 路由编排 + `mocks.ts` 补演示实现 + smoke 补步骤。
