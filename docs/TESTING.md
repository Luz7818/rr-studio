# 测试规范

> 用途:写测试与跑门禁的人。分层策略、门禁命令、改动后的固定验证表、用例规范。

## 测试分层

| 层 | 现状 | 说明 |
|---|---|---|
| 静态检查 | `npm run lint` | eslint + react-hooks 规则,0 告警放行 |
| 单元测试 | `npm test` | vitest 10 文件 83 用例:parse(切分+上传取文)/sanitize(脱敏)/citations(引用导出,含 CSL 对拍)/share(分享,含 404 防探测与 index 并发锁)/threads(线程白名单)/llm(统一重试·超时覆盖·有界并发,fake timers 驱动退避节奏)/quota(本地自然月口径)/auth(登录错误文案映射)/literature(去重排序)/store(原子写并发、根目录注入工厂) |
| 类型/构建 | `npm run build` | tsc 全仓类型检查 + 生产构建 + 预渲染 |
| 端到端冒烟 | `npm run smoke` | 18 步走完全部产品能力并断言,主力门禁 |

## 门禁命令(仓库根执行)

```bash
npm run lint            # 0 告警 0 错误
npm test                # 83/83 通过
npm run build           # 编译 + 25 路由 + 10 页面全部生成
LLM_API_KEY= npm run smoke   # 演示模式,零 API 消耗,18/18 通过
npm run smoke            # 真实模式:所有 LLM 环节真实调用,需可用 key 与网络
SMOKE_BASE_URL=https://<域名> npm run smoke   # 验线上部署
```

## 冒烟脚本约定(`scripts/smoke.mjs`)

- **实例指纹前置自检**:第一步探测未知资源 API 路径,断言返回 JSON——3000 端口被陈旧进程
  或其他应用占用时立即报「不是 R&R Studio 实例」退出,不放跑后面 18 步的误导性失败。
- 18 步按用户旅程排序:首页 → 上传脱敏 → 文献对标(自动 + 自定义检索词)→ 引用导出(BibTeX/APA/GB-T 7714)→
  Critique → 模拟审稿 → 回复打磨 → Word×2 → Cover Letter → 组会+PPTX → 修改稿对照 → 承诺核查 → 洞察 →
  分享链接(创建+匿名只读 → 撤销后 404)→ 清理。
- 每步自建数据、末步清理,可对同一实例重复执行;新增功能**必须**补对应步骤与断言。
- 断言口径:结构断言(章节数、线程数、zip 魔数)在演示模式即可验;语义质量不进断言,
  人工看真实模式输出。
- 修改稿样例的敏感信息断言注意:标题页内容被整体排除不算正文脱敏,URL 类要放进章节正文。

## 改动后的固定验证表

| 动了什么 | 必须跑 |
|---|---|
| `src/lib/prompts.ts` 提示词 | 真实模式 smoke + 人工看一条 Critique/审稿输出 |
| `src/lib/llm.ts` 调用层 | `npm test`(llm.test.ts 重试/超时/并发)+ 两种模式 smoke + 一次真实调用确认降级路径 |
| `src/lib/store.ts` / `quota.ts` | `npm test` + 两种模式 smoke(覆盖存储与额度路径) |
| 任一 API 路由 | 演示模式 smoke;改了 LLM 环节加真实模式 |
| 页面/组件 | `npm run build` + 手工过对应页签;动了通用外壳加移动端宽度目检 |
| `package.json` 依赖 | build + smoke,并在 `AGENTS.md` 当前状态更新依赖数 |

## 用例规范

- 框架用 vitest,测试文件与被测对象同目录 `*.test.ts`;先写可失败的用例再实现。
- `parse.ts`/`sanitize.ts`/`citations.ts` 是纯函数,已覆盖;`citations.test.ts` 的期望值是
  CSL 官方样式(apa.csl 与 GB/T 7714-2015 numeric)经 citeproc-js 的**实渲染对拍基准**,
  与自写输出的已登记差异逐条写在测试文件头注释——改 `citations.ts` 先读该注释。
- 依赖外部世界的模块用注入隔离,不在单测里真调外部服务:`llm.ts` 全程 stub fetch
  (重试节奏用 fake timers 精确断言,不在真实时钟上等 4.5s),`store.ts`/`share.ts` 用
  `createLocalStore(root)`/可注入根目录落临时目录,`quota.ts` 只测本地口径纯函数——
  SaaS 侧(依赖 Supabase 连接的 `getPlanInfo` 等)仍归 SaaS 全链路验收(docs/DEPLOYMENT.md 清单)。
- 测试数写进 `AGENTS.md` 时必须带复核命令。

## 已知局限

- **单测覆盖纯函数与可注入依赖的模块,不覆盖真调外部服务的路径**:真调模型/Supabase/检索
  API 的链路仍靠端到端 smoke 与 SaaS 全链路验收;`parse.ts` 改 `HEADING_RULES` 时仍需真实
  PDF 复验,单测是第一道而非唯一防线。
- smoke 对真实 LLM 的**语义质量**不做断言:提示词退化(输出变泛、编造引用)只能靠人工抽检,
  文献对标步骤仅断言检索返回数量。
