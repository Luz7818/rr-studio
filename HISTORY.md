# HISTORY.md —— 版本与决策更新记录

> 用途:记录版本节点与关键决策,只追加,禁止删除或改写历史条目。计划不写在这里(那是 TODO.md)。

## 2026-10-12 · v0.1.0 M1 完整投稿流水线

- 初始化 Next.js 16 + TypeScript + Tailwind v4 项目(`create-next-app`,git 由脚手架初始化)。
- 实现解析分节(`lib/parse.ts`,IMRaD 启发式 + PDF 断词修复)、脱敏层(`lib/sanitize.ts`,
  邮箱/ORCID/基金号/链接/单位行打码)、LLM 客户端(`lib/llm.ts`)。
- 五条流水线 API:上传、Critique、模拟审稿(3 persona)、回复打磨、Cover Letter;
  工作台五页签;本地 JSON 文件存储(`.data/`)。
- 决策:存储层预留接口,自用阶段用本地文件,开放注册时切 Supabase;提示词集中在
  `lib/prompts.ts` 作为产品调优主战场。未配 key 时全链路演示模式(占位示例),保证零成本走通。

## 2026-10-12 · v0.2.0 M2 组会引擎 + 修改稿对照 + 审稿洞察

- 组会引擎:5/10/15 分钟、中英文讲稿,`pptxgenjs` 导出真实 PPTX,讲稿写入演讲者备注,
  导师 Q&A 预演 5 问。9 页 PPTX 结构经 zip 解包验证(备注、要点齐全)。
- 修改稿对照:上传修改稿 → AI 逐节差异(新增/删除/修改/未变)+ 总评 → 对修改稿重审
  (不覆盖原稿回复线程,不计入额度)。
- 审稿洞察页 `/insights`:跨项目聚合审稿建议分布、Critique 类型与时间线。
- 接入 `Secrets/harness.env` 的 SEU aicloud 端点(qwen3.8-27b)为本机默认配置,
  `llm.ts` 支持 `LLM_EXTRA_BODY`(关思考模式/移除 response_format)与 WAF HTML 响应识别。
- 决策:发现校外被 WAF 420 拦截,明确「错误透出 + 提示连校园网」而不是静默降级。

## 2026-10-13 · v0.3.0 M3 SaaS 化

- Supabase SSR 认证(`@supabase/ssr`):登录/注册(服务端邀请码校验,service role)、邮箱确认回调。
- 路由保护:Next 16 `src/proxy.ts`(middleware 新约定),`/` 与 `/pricing` 公开。
- 免费额度:Free 每自然月 1 篇,Pro/Lab 无限,到期自动回落;存储层重构为 `ProjectStore`
  接口(本地文件 / Supabase 双实现,按 user_id 隔离,旧数据自动迁移)。
- 定价页 + 邀请码内测 + SQL 手动开通;`supabase/migration.sql` 建表、触发器与 RLS。
- 决策:支付通道需商户资质,内测期用 SQL 手动开通(定价页有模板),TODO 挂账。

## 2026-10-13 · v0.4.0 交付件补齐

- Word 导出:`docx` 生成 Response Letter(审稿人分组、Comment 斜体、Response 逐点)与
  Critique 报告(章节分组、采纳勾选)。
- 批量打磨(顺序执行带进度)、复制全部回复;SaaS 公开落地页 + 首页按登录态分流。
- 交付自检 `npm run smoke`(端到端断言,支持 `SMOKE_BASE_URL` 检线上)。
- 真实模式(校园网 + qwen)全链路验证,并加固:`jsonrepair` 修复 LLM 偶发 JSON 语法错误、
  网络层自动重试、重审按 commentId 保留草稿/打磨稿。

## 2026-10-13 · v0.5.0 前端设计系统重构

- 浏览器实测 flolab.cn 提取设计语言,建立令牌系统(`globals.css` @theme):白底 + 靛蓝
  `#5147E5` 单主色、胶囊几何、超粗黑标题、浮岛卡片、点阵装饰。
- 顶栏改左侧工作台侧栏(`AppShell.tsx`,移动端自动顶栏);落地页重写(hero 点阵 + 浮岛
  mockup + 深色 CTA 带);全站控件胶囊化;新增 favicon。
- 修复:`new Date()` 阻塞预渲染(抽 `FooterYear` 客户端组件)、proxy getUser 容错。

## 2026-10-14 · v0.6.0 质量闭环 + 文献对标

- 意见裁决:每条审稿意见可标记「有道理/不成立」,洞察页新增审稿人命中率;重审保留裁决。
- 修改承诺 + 承诺兑现核查(独有功能):回复线程可手填或 AI 批量提取「在哪改什么」;
  上传修改稿后逐条对照验证(已兑现/部分/未兑现 + 原文证据)。
- 文献对标(补齐最大短板):OpenAlex 优先、Semantic Scholar 兜底检索近三年真实文献,
  审稿提示词注入文献清单并禁止编造引用;检索结果按被引优先排序。真实模式 smoke 14/14 通过。
- lint 清零(修 re-review 未传 literatureBlock 的真 bug 等),文档按工作区《项目整体规范》建齐。

## 2026-10-17 · v0.7.0 全站视觉与交互打磨

- 全局质感层(`globals.css`):统一缓动曲线 `cubic-bezier(0.23,1,0.32,1)`、新工具类
  `card-lift`(hover 上浮)/`rise-in`(内容块进入)/`stagger`(列表交错,≤240ms)/`bar-fill`
  (数据条过渡)/`skeleton`(加载脉冲),细化滚动条与 `card-shadow`。
- 侧栏导航点指示与本地模式状态灯;仪表盘稿件卡加流水线进度点、骨架加载与新空态;
  上传器拖放区悬停动效与文件选中胶囊。
- 工作台:页签切换轻过渡(key 重挂载)、Critique 筛选胶囊带计数 + 工具栏卡片化、审稿人卡片
  头像与文献行化(hover 高亮)、回复工具栏加打磨进度条、审稿意见改引用块、Cover Letter
  信纸排版、组会页卡交错入场;全站按钮形状统一为胶囊(`rounded-xl` 残留清零)。
- 修复两处真 bug:①洞察页 Critique 分布进度条用了无效类名 `bg-accent-soft0`,条形图一直
  不显示;②工作台标题改名 onBlur 拿已更新的 state 判「未变化」,导致改名永不保存(改为
  聚焦时快照对比)。另:工作台状态徽章英文名(project.status)中文化。
- 登录/注册卡与输入风格对齐全站;落地页功能卡统一 `card-lift`。
- 验证:lint 0 告警、生产构建通过(21 路由 + 6 页面不变)、演示模式 smoke 14/14、
  浏览器截图逐页复查(仪表盘/Critique/回复/洞察/定价)。

## 2026-10-17 · v0.8.0 体验与细节第二轮(异步反馈 + 交互组件)

- 异步反馈:`.spinner` 圆环进入所有 busy 按钮(上传/Critique/审稿/Cover Letter/组会);
  回复线程草稿与修改承诺失焦保存后显示「已保存 ✓」(1.6s 自动淡出)。
- 交互组件:新增 `components/ConfirmDialog.tsx`(遮罩 blur + rise-in,Escape/遮罩取消,
  危险操作红色确认),替换仪表盘删除项目与修改稿面板清除修改稿两处原生 `window.confirm`;
  DESIGN.md 新增「交互组件」节,禁止再写 window.confirm。
- 空态可行动:`EmptyState` 支持行动按钮——Critique 空态直接「生成」、回复空态「去模拟审稿」、
  Cover Letter 空态直接「生成」。
- 内容细节:解析概览章节结构加字数占比条(`bar-fill`,相对最长章节);组会 Q&A 改「先自己答,
  再看要点 →」默认折叠,点击才展开 💡 提示;洞察页统计数字 count-up(600ms ease-out,
  reduced-motion 直显终值);登录/注册卡加品牌 R 标识。
- 移动端与效率:工作台页签条改横向滑动(`overflow-x-auto no-scrollbar`),窄屏不再折行;
  数字键 1–7 直跳页签(输入控件聚焦时忽略),页签 title 提示快捷键。
- 验证:lint 0 告警(修 react-hooks/set-state-in-effect 一处)、构建通过、演示模式 smoke 14/14、
  桌面 + 390px 移动端截图复查(含确认弹窗打开态、Q&A 展开态)。

## 2026-10-17 · v0.9.0 补齐大规模使用差距(代码可解部分)

- **LLM 月度限额(堵成本敞口)**:SaaS 模式 Free 每月默认 60 次 LLM 分析(环境变量
  `FREE_LLM_MONTHLY_LIMIT` 可调,Pro/Lab 不限)。`supabase/migration.sql` 追加 `llm_usage` 表
  与 `increment_llm_usage` RPC(幂等,已建环境重跑即可);`lib/quota.ts` 新增
  `guardLlmQuota`(入口 403)/`consumeLlmCalls`(成功后按实际次数原子累加,失败静默);
  9 条 LLM 路由全部接入(critique 按实际段落数、review/re-review 3 次、其余 1-2 次);
  本地/演示模式不计不挡。仪表盘横幅显示「LLM 分析 x/60 次」。
- **写冲突保护**:8 条「get → 长时间 LLM → 整包 save」路由改为完成后重读最新数据、只回写本路由
  拥有的字段(critique/reviews+responses/seminar/coverLetter/revision.*/单条线程 polished),
  竞态窗口从分钟级缩到毫秒级;修改稿类路由在修改稿被清除时返回 409 放弃结果。
- **Serverless 时长声明**:9 条 LLM 路由加 `export const maxDuration = 60`(Vercel 函数上限)。
- **单元测试层(P4 补齐)**:vitest 3(兼容 @types/node@20,选 3 而非 5 是 peer 依赖冲突最小解),
  parse 10 用例 + sanitize 7 用例,全绿。测试揪出一个认知偏差:FUNDING 规则会吞并 GRANT 占位符
  (隐私结果等价,断言按行为修正而非改代码)。
- **CI**:GitHub Actions(lint + test + build + 启动后演示模式 smoke),push/PR 触发。
- **隐私说明页** `/privacy`:脱敏承诺的准确边界(自动打码范围、正则覆盖不到的形态、SaaS 下
  脱敏后送 LLM 供应商),proxy 放行,落地页页脚入口。
- **signup 路由**复用新抽出的 `createSupabaseAdminClient()`(原内联实现删除)。
- 验证:lint 0 告警、`npm test` 17/17、构建通过(6→7 页面)、演示模式 smoke 14/14、
  /privacy 200。部署清单(Supabase 重跑迁移/公共供应商/Pro 时长/SMTP/Sentry)见
  docs/DEPLOYMENT.md「上线前检查清单」。

## 2026-10-18 · v0.10.0 去AI感:设计语言转向中性密度工具风

诊断:胶囊几何(全站 102 处 rounded-full)+ 粉彩徽章(35 处 100 底色块)+ emoji 图标(21 处)
+ 满屏浮岛卡,是「精修过的 AI 感」的来源。本轮重写设计语言(DESIGN.md 同步重写),
参照 Linear / Vercel Dashboard 的纪律。

- **图标系统(P0)**:引入 `lucide-react`(运行时依赖 10→11),替换全部 emoji/字符图标;
  16px/1.75 线宽规范;chrome 内禁 emoji 写进 DESIGN.md。
- **形状系统(P0)**:按钮/输入框/分段控件 → `rounded-lg`,内嵌块 `rounded-md`,面板
  `rounded-xl`;胶囊收敛为**只给状态徽章**(剩余 ~30 处全部合法:徽章/进度条几何);
  分段控件改 `bg-band p-0.5` 槽 + `rounded-md` 活动块。
- **状态色降饱和(P0)**:100 底色块全部改「50 底 + 200 描边 + 700 字」;审稿意见改 4px
  左色条形态;采纳态行用 `bg-emerald-50/40` 弱化。
- **密度(P1)**:Critique 条目、回复线程、组会讲稿从卡片流改为 `divide-y` 行列表(单容器,
  行 hover 灰底);审稿人卡去投影与头像徽标,Overall/Major/Minor 用左色条排版。
- **字阶(P1)**:产品内字重 600 封顶(工作台标题 text-2xl semibold,原 text-3xl black);
  正文收敛 text-[13px];微标签(micro-label)用于侧栏分组与元信息;侧栏改分组
  (工作区/方案)+ 导航图标。
- **投影纪律(P0/P2)**:静态面板全部去投影(边框优先),`card-shadow` 只留给弹窗;
  `card-lift` 只留仪表盘可点稿件卡。
- **落地页(P2)**:删点阵背景、浮岛 mockup 装饰与漂浮胶囊标签;hero 改左文右图 split 布局,
  产品示意改三栏 grid + gap-px 分隔线的静态结构;功能带同构;按钮 rounded-lg。
- **认证/定价/隐私/弹窗同步**:输入框与按钮统一 rounded-lg;定价卡去 ring 与 emerald ✓ 字符
  (改 Lucide Check),Free 档注明 60 次 LLM 分析;ConfirmDialog 面板 shadow-xl 代替 card-shadow。
- 验证:lint 0 告警、`npm test` 17/17、构建通过(17 页面)、演示模式 smoke 14/14、
  截图复查(仪表盘/工作台概览/Critique 行列表/定价);落地页 SaaS 未登录态待部署后目检。

## 2026-10-18 · v0.10.1 功能实测 + 细节补齐

- **浏览器功能实测(演示数据全流程)**:数字键 1–7 切页签、Critique 采纳勾选(行高亮)、
  草稿失焦自动保存(「已保存」出现 → 1.6s 消失 → 刷新后持久)、删除确认弹窗(Escape 取消、
  不误删)、Q&A 折叠展开、移动端 390px 页签横滑——全部通过。测试方法备注:React onBlur
  需合成 focusout 而非 blur 事件才能在自动化里触发。
- **修复**:仪表盘删除按钮图标化时丢失的无障碍标注与加载反馈(补 aria-label/title/spinner);
  privacy 页与确认弹窗残留 font-bold(600 封顶纪律)。
- **升级**:洞察页加载态改骨架脉冲(原一行「加载中…」);工作台/洞察页 document.title
  跟随内容(「稿件名 · R&R Studio」),离开自动还原;仪表盘稿件卡改相对时间
  (刚刚/x 分钟前/x 天前,30 天以上回退日期)。
- lint 过程修正两处新引入问题:title effect 依赖收窄为 projectTitle 局部变量;
  Dashboard 挂载 effect 保持内联 async IIFE(react-hooks/set-state-in-effect 不穿透函数边界,
  `void load()` 形态会误报)。
- 验证:lint 0 告警、`npm test` 17/17、构建通过、smoke 14/14、洞察页截图 + document.title 复查。
- **品牌图标重绘**:原 icon.svg 用 `<text>`+Arial(favicon 跨平台渲染不一致)。两轮被否:
  「R.」句点方案(字母组合与工作性质无关)→ 平涂「稿件行+对勾」(无光影层次,与全站
  反 AI 平面感的方向自相矛盾)。第三版换立体路线:靛蓝渐变底 + -4° 微旋白纸页
  (渐变+feDropShadow 投影)+ 三行浅紫稿件行 + 主色判定对勾——「被审过的稿件」。
  立体/层叠双案对比,E2 徽章在 16px 缩成一点被否,E1 定稿。DESIGN.md 品牌节同步
  (禁 <text>、四档尺寸实测、质感来自渐变+层叠+投影而非平涂)。
- **按钮图标微动效统一**:导出 Download hover 下探、返回 ArrowLeft hover 左移、拖放区 Upload
  hover 上浮变色、仪表盘 RefreshCw 加载时自旋、复制成功 Check 以新 `.icon-pop` 弹入
  (0.6 起跳,避免 scale(0) 违例);全部 200ms 级、只动 transform,reduced-motion 自动降级。

## 2026-10-19 · v0.11.0 一切对齐 flolab.cn(用户拍板唯一设计锚点)

- **决策**:连续三版品牌图标被否后,用户给出唯一参照 https://flolab.cn——「一切像这个网站
  对齐」。浏览器实测提取语言:白底浮岛、白胶囊容器承载彩色图形(白底蓝鲸 favicon)、
  点阵装饰、居中大标题带主色强调、悬浮胶囊标签、全胶囊控件、粘性白胶囊导航。
  中途偏移到 Linear/Vercel 风的几何系统(v0.10)整体回退,DESIGN.md 重写并固化锚点。
- **图标 v4(第四版,定稿)**:白底圆角方块 + 单色靛蓝实体稿件图形(-5° 微旋,白色行与
  判定勾镂空)——与 flolab「白底蓝鲸」同构:白底承载单色实体形。三案对比(实体纸/纯勾/
  审稿双气泡),F5 双气泡在 16px 糊掉、F4b 丢稿件语义,F4a 精修(勾加粗至 5、延长至
  45px)后定稿。副本 public/logo.svg 供界面引用。
- **Logo 对齐**:侧栏/移动顶栏/登录注册卡的 Logo 改为**白胶囊容器(card-shadow)+
  logo.svg**——直接复刻 flolab 顶栏的 Logo 处理。
- **落地页**:恢复点阵 hero、悬浮胶囊标签(三位 AI 审稿人/讲稿在演讲者备注)、居中主色
  强调标题、胶囊 CTA;功能带/对比/CTA 带同步胶囊化。
- **控件几何回退**:按钮/页签/筛选/输入框/导航项全站回归 `rounded-full`(v0.10 的
  rounded-lg 体系撤销);提示横幅 rounded-2xl;工具页保留行列表密度与 Lucide 图标纪律
  (这两项与 flolab 不冲突,是 AI 感治理的正确部分)。
- 验证:lint 0 告警(新增两处 img 豁免注释)、构建通过、smoke 14/14、仪表盘截图复查
  (白胶囊 Logo/胶囊控件/相对时间);落地页 SaaS 未登录态待部署后目检。

## 2026-10-19 · v0.11.1 营销壳 + 滚动动效系统(对齐 flolab 第二阶段)

- **双壳布局**:根布局按会话分壳——SaaS 未登录走**营销壳**(body[data-bare],无侧栏),
  落地页/定价/隐私/登录/注册自备 `MarketingNav` 浮岛胶囊导航(白胶囊 Logo + 居中链接 +
  CTA,sticky);应用壳内 `bare-only` 元素由 CSS 隐藏。本地模式维持应用壳。
- **动效系统**:`Reveal` 组件(IntersectionObserver + CSS 过渡,transform/opacity 专用,
  reduced-motion 直显)用于落地页各区滚动交错显现;`float-soft`/`float-soft-slow` 长周期
  漂浮用于 mockup 与悬浮标签;hero 用 `.stagger` 入场编排(60ms 步进)。
- **落地页内容扩充**:新增数据带(40+ 意见/篇 · 3 审稿人 · 100% 文献可溯 · 4 类交付物)、
  特性卡 Lucide 图标徽章、FAQ 手风琴(原生 details,5 问)、三栏页脚。
- **修复三处带 Supabase 构建的阻塞 bug**(哑环境预览时暴露):①proxy 把带扩展名路径
  (logo.svg/icon.svg 等静态资源)重定向到登录页导致裂图——静态路径直接放行;
  ②getSessionUser 网络失败时抛错全站 500——按 proxy 口径容错返回未登录;
  ③根布局读会话的 cookies() 与 cacheComponents(PPR)静态预渲染冲突——关闭 PPR,
  全站 force-dynamic(登录工具,代价可接受)。
- **验证方式突破**:以自指哑 Supabase 变量构建,首次在本机完整预览 SaaS 落地页
  (首屏/功能区/FAQ/页脚逐屏截图确认);正式构建后 smoke 14/14。
- 下一步追差距方向:产品截图替换 mockup 示意、OG 卡片图、移动端落地页细查。

## 2026-10-20 · v0.11.2 真实产品截图 + OG 卡 + 移动端细查(对齐第三阶段)

- **真实截图进落地页**:手工构造逼真演示项目(直接写入 .data JSON,零 API 消耗——含真实
  论文标题、5 条中英 Critique、3 份审稿报告、3 条已打磨回复线程与修改承诺),浏览器截取
  Critique / 审稿 / 回复三页存入 public/showcase-*.png;落地页 mockup 从结构示意替换为
  **真实界面截图**(回复线程主图 + 审稿卡后景层叠 + 漂浮标签),营销说服力质变。
  截图前按类名隐藏演示模式横幅与本地模式提示框(策划过的呈现)。
- **OG 分享卡**:`src/app/opengraph-image.tsx`(next/og,1200×630):品牌行 + 主标语 +
  流水线副标 + 三枚胶囊标签,社交分享不再裸链接。
- **移动端 390px 细查**:仪表盘/落地页首屏/截图区/FAQ 逐屏通过;浮动标签移动端隐藏、
  层叠图降为单图,无需修复。
- **测试方法教训**:截图管道对动画敏感——无限 float 动画会让截图等不到空闲帧(需暂停注入,
  但暂停也会冻结 rise-in 的 opacity:0 起点导致"空面板"假象);正确做法是等有限动画完成
  (workbench 300ms)再截。页签切换用按钮 click 而非键盘合成事件(后者本会话不稳定)。
- 验证:lint 0 告警、构建通过(/opengraph-image 路由生成)、smoke 14/14、移动端 390px 与
  桌面端截图复查;showcase 演示项目保留在 .data(本地模式可见,作为活样例)。

## 2026-10-20 · v0.11.3 内容层补齐(对齐第四阶段)

- **使用指南 `/guide`**:七步流水线步骤卡(编号 + 正文 + 场景提示),SaaS 营销壳/本地应用壳
  双态可用,尾部 CTA。
- **更新日志 `/changelog`**:用户视角的版本亮点(v0.6→v0.11 六个版本),开发者细节仍以
  仓库 HISTORY.md 为准。
- **导航/页脚接线**:MarketingNav 加入使用指南与更新日志(lg 起 5 项),落地页页脚资源区
  补全;proxy 对未登录放行两页。
- **OG 卡 v2**:背景换真实产品截图(回复线程页),深色渐变压暗后叠品牌行与英文胶囊标签;
  中文不进 satori(satori 无内置 CJK 字体,中文会渲染为空)——中文语义由截图像素承载,
  这也是选截图背景的技术原因。渐变从「压死」调浅为「上亮下沉」,产品 UI 清晰透出。
- **空态插画**:工作台与仪表盘空状态加品牌母题内联 SVG(双纸叠 + 判定勾,仅令牌色),
  替代纯文字。
- 验证:lint 0 告警、构建通过、smoke 14/14、/guide /changelog 200、OG 图形目检
  (截图透出度达标)。

## 2026-10-29 · v0.12.0 动效/逻辑/质感三层打磨 + 手动检索词(P2 首项)

- **动效系统**:新增 `SegmentedControl`(分段控件白色活动块滑动过渡,220ms 统一缓动,
  只动 transform/width,首帧定位不滑入,字体加载后补测)——工作台页签、上传/修改稿模式切换、
  Critique 严重度筛选四处接入;新增 `FillBar`(数据条挂载后从 0 填充到目标宽度,之后沿用
  同一过渡)——章节占比条、回复打磨进度、洞察页两类条形图接入。ConfirmDialog 升级:
  面板 pop-in 微缩放入场、退场淡出(reduced-motion 跳过等待)、Tab 焦点圈、背景滚动锁定;
  错误条 rise-in。键盘(数字键)切页签直跳不加动画,与 DESIGN 动效纪律对齐(`data-still` 门控)。
- **使用逻辑**:工作台页签写入 `?tab=`(history.replaceState),刷新/回退/分享不丢位置,
  页签条吸顶(移动端让位顶栏);上传器拖拽悬停高亮(松开即选)、扩展名与 30MB 前置校验、
  粘贴字数统计与一键清空;长审稿意见折叠为 4 行可展开;批量打磨汇总失败数(限速场景可单条重试);
  触屏设备删除按钮常显(原 `hidden group-hover:block` 触屏不可达)。
- **质感层**:`globals.css` 新增 `panel`(静态面板发丝级落影)、`btn-primary`/`btn-dark`
  (实底按钮内高光+主色/墨色柔影)、`field`(输入统一灰底→聚焦白底+主色微光圈,键盘聚焦
  同效)四类,全站面板、实底按钮与输入框接入;移动端导航项胶囊化对齐全站几何语言。
- **新功能(P2 路线图首项)——文献对标手动补充检索词**:literature 路由接受 `queries`
  覆盖自动提取(≤4 条);文献卡加检索词输入行(已有检索词预填),按自定义词检索后结果与
  审稿引用同步更新;使用指南同步更新;smoke 增至 15 步(含自定义检索词回归)。
- **小件**:Critique 报告一键复制 Markdown(与 Word 导出并列);标题失焦保存显示「已保存」
  瞬时反馈;`html` 加 `data-scroll-behavior="smooth"` 消除 Next 路由滚动提示;补
  `metadataBase`;`.env.example` 补入库(gitignore 白名单)。
- 验证:lint 0 告警、vitest 17/17、生产构建通过(21 API 路由 + 7 页面不变)、
  演示模式 smoke 15/15;浏览器实测分段控件滑动、吸顶、`?tab=` 恢复、手动检索词全链路
  (OpenAlex 返回 8 篇真实文献)与质感层渲染。

## 2026-10-29 · v0.13.0 交付链补全与回复线程筛选

- **Cover Letter 一键导出 Word**:新增 `export/cover-letter` 路由(正文按空行分段,页脚署名),
  Cover 页签「复制全文」旁加「导出 Word」——四个产出物(Critique 报告 / Response Letter /
  Cover Letter / 组会 PPTX)至此全部可一键导出,落地页「打磨交付」的表述落为真。
- **回复线程状态筛选**:回复工具栏加「全部 / 未打磨 / 未裁决」分段筛选(带实时计数),
  11+ 条意见时能快速定位还没处理完的;筛选为空有明确提示。裁决/打磨后计数即时联动。
- smoke 的 Cover Letter 步并入导出断言(15 步不变);README/AGENTS 路由数更新为 22,
  PAGE-STRUCTURE 补齐 guide/changelog/privacy 三个页面的欠账。
- 验证:lint 0 告警、vitest 17/17、生产构建通过(22 API 路由 + 9 页面)、演示模式 smoke 15/15、
  浏览器实测筛选计数联动(标记裁决后「未裁决」11→10)。

## 2026-10-29 · v0.13.1 失败可见性与文案一致性

- 仪表盘稿件列表加载失败从「静默吞掉、装作空态」改为错误横幅 + 重试按钮(对齐 CODE-STYLE
  「禁止吞异常」),错误且无数据时不再显示「还没有稿件」误导性空态。
- 登录/注册错误提示统一为全站错误横幅样式(rise-in + 红底);更新日志页补 v0.12/v0.13
  用户视角亮点;EmptyArt 空态插画抽为共享组件(工作台/仪表盘去重)。
- 验证:lint 0 告警、vitest 17/17、生产构建通过、演示模式 smoke 15/15。

## 2026-10-30 · v0.14.0 洞察页升级 + Critique 口径可调(P2 第二项)

- **洞察页**:全部零数据时给行动空态(「还没有可分析的数据 → 去上传稿件」)替代零值仪表;
  承诺兑现率卡加三色堆叠条(绿/黄/红比例一眼可读);审稿时间线交错入场。
- **工作台**:流水线步骤徽章(上传解析/Critique/模拟审稿/回复审稿人/Cover Letter)完成后
  可点击直跳对应页签,当前页签徽章高亮;标题行状态徽章配色与仪表盘一致
  (已解析灰/Critique 完成 amber/审稿完成 emerald)。
- **Critique 口径可调(P2)**:strict(顶刊最挑剔,每节 5–8 条)/ balanced(默认)/
  gentle(只报 1–3 条高信号问题)三档注入提示词;口径随 CritiqueReport 落库并在 UI 回显;
  解析概览与 Critique 工具栏双入口切换;smoke 步骤更名并断言口径落库。
- **一致性小件**:错误横幅统一 role="alert"(读屏可感知);定价/指南/隐私页接入 panel 质感;
  guide/更新日志文案同步。
- 验证:lint 0 告警、vitest 17/17、生产构建通过、演示模式 smoke 15/15、浏览器实测
  口径选择器与报告回显。

## 2026-10-30 · v0.14.1 细节清扫(几何语言合规 + 390px 溢出清零)

- **DESIGN 合规**:chrome 内几何字符箭头(「查看方案 →」「Reviewer #1 → Minor」)全部换成
  Lucide 内联图标;insights 承诺三色徽章与定价「推荐」角标从 rounded-md 归位为胶囊。
- **390px 溢出清零**:根因是响应式网格小于断点时落入隐式 auto 轨道,按内容最宽处撑破容器
  (insights 命中率卡 +74px、Critique 工具栏 +74px)。全站网格补 `grid-cols-1` 显式基线;
  Critique 工具栏两个分段控件包进滚动容器(min-w-0),按钮行开 flex-wrap;七个路由复扫
  全部为 0。规范写入 CODE-STYLE。
- **仪表盘删除按钮与状态徽章重叠修复**:悬停时徽章 transform 左移让位、删除按钮淡入
  (触屏常显路径同步),不再互相压盖。
- **其他**:落地页截图补 width/height 消 CLS、后景图懒加载;登录/注册表单补 autocomplete
  (email/current-password/new-password)与「返回首页」链接;登录邮箱自动聚焦;工作台
  无占位符输入补 aria-label;侧栏与移动导航加 aria-current;服务端双路由补 30MB 上传兜底;
  CopyButton 定时器卸载清理;演示模式下 gentle 口径裁减示例条数,口径切换在演示模式也体感。
- 验证:lint 0 告警、vitest 17/17、生产构建通过、演示模式 smoke 15/15、
  390px 七路由溢出扫描全零。

## 2026-10-30 · v0.15.0 视觉丰盈层(图标/装饰/巧思)

- **装饰词汇三件套**(对齐 flolab「白底承载彩色图形」):`IconChip` 面板标题图标芯片
  (全站 20+ 卡片接入)、`DecoCluster` 几何装饰角件(登录/注册卡)、点阵变体
  `bg-dots-faint`(拖放区/定价标题)与 `bg-dots-light`(落地页深色 CTA)。
- **Critique 页**(用户首触页):条目加两位序号(01…15 文档式排布);严重度徽章配
  AlertCircle/MinusCircle/Lightbulb 微图标;类别徽章按 逻辑=Brain / 表达=Type /
  语法=SpellCheck / 风格=PenLine 配图。
- **工作台**:顶部五枚步骤徽章以 1px 管线轨衔接(完成段 accent、未完成 line)——流水线
  进度静态可视化;三位审稿人固定形象图标(方法=FlaskConical/统计=Sigma/领域=Crown)贯穿
  审稿卡与回复线程(R1/R2/R3 圆座头像);脱敏/稿件信息/章节结构/文献/Cover/组会/修改稿
  对照/承诺核查各卡头部接入图标芯片。
- **其余页面**:仪表盘新建稿件/我的稿件芯片,拖放区点阵铺底 + 上传图标圆座;洞察页五张
  分析卡芯片 + 统计卡图标座;定价三档 Sprout/Zap/Building2 与标题点阵;指南七步逐卡图标;
  登录/注册卡几何装饰角件。
- **顺带**:工作台 load 与首挂载 effect 去重(applyLoaded 统一应用,消除 React Compiler
  手动记忆化警告)。
- 验证:lint 0 告警、vitest 17/17、生产构建通过、DOM 结构断言(序号/轨线/芯片/角件/点阵
  全部落位)。装饰纪律写入 DESIGN.md「装饰词汇」节。

## 2026-10-30 · v0.15.1 页面质感底图

- 全站 body 底色升级为三层质感底图(纯 CSS/SVG,零网络请求):顶部 1100px 靛蓝径向微光
  (0.07)让白色浮岛真正浮起;180px 平铺 feTurbulence 细颗粒噪声(rect opacity 0.05)提供
  纸面触感;底色 #fafafb 不变。白岛、深色 CTA、点阵装饰均不受影响。
- DESIGN.md 底色条目同步(改底色需三层一起动)。
- 验证:构建通过、smoke 15/15、计算样式断言(径向光 + 噪声层均生效)。

## 2026-10-30 · v0.15.2 底图加强版(明显且优雅)

- 反馈「不够明显」后重做底图:①噪声提级(0.05 → 0.07);②新增 `.page-deco` 顶部级底图
  (660px 向下渐隐)——三团靛蓝/紫罗兰极光(0.13–0.16)叠十字网格纹理(0.10,与
  DecoCluster 十字母题同源),白岛浮在可见的有色场上;③body `isolation: isolate`
  解决负 z 装饰层与背景的绘制顺序,layout 挂载单一装饰节点,全站(双壳)生效。
- 验证:lint 0 告警、构建通过、smoke 15/15、计算样式断言(三层背景/遮罩/层级均生效)。

## 2026-10-30 · v0.16.0 微交互与动效精修

- **骨架屏 shimmer**:脉冲改为白光扫过(.skeleton::after,transform-only),加载态更有质感。
- **实底按钮**:悬停 -1px 浮起 + 阴影加深,按压 scale(0.97) 归位(.btn-primary/.btn-dark 内聚,
  不再依赖 .press 组合)。
- **行内链接划线 `.link-fx`**:下划线 scaleX 从左划入(transform-only),落地页页脚、洞察
  时间线、仪表盘「查看方案」接入。
- **极光底图漂移**:.page-deco 26s ease-in-out 往复 translate(±1%),首屏氛围「活」起来。
- **分段控件滑动过冲**:活动块改 cubic-bezier(0.3,1.3,0.35,1),~3% 过冲后回弹。
- **悬停点亮**:Critique 条目与回复线程的引用竖线随行悬停变色;洞察时间线节点悬停放大;
  落地页功能卡图标悬停 scale(1.1);Logo 悬停 -6° 微倾(品牌母题方向);输入框悬停边框加深。
- **其它**:空态插画 float-soft-xs 小幅漂浮;落地页 FAQ 展开内容淡入;锚点跳转 scroll-mt-24
  (浮动导航不遮标题);落地页统计数字 CountUp(600ms ease-out,reduced-motion 直显);
  本地模式状态灯呼吸 ping;批量打磨进度 aria-live。
- 全部动效仅 transform/opacity,`prefers-reduced-motion` 全局降级;lint 0 告警、构建通过、
  smoke 15/15。

## 2026-10-31 · v0.17.0 语义图形与巧思第三轮

- **落地页对比区**:两列清单语义图标化(通用平台 = 弱化 X,R&R Studio = 主色 Check),
  优劣一眼可辨;三步流程加虚线连接线(序列语义,数字圆座以 band 色环脱开底纹);
  主样机悬停微透视(perspective + 1.5°/-2°,300ms);页脚新增「回到顶部」平滑滚动
  (客户端小组件,指南/更新日志页脚复用)。
- **落地页统计 CountUp**:40+/3 位/100%/4 类 四枚数字滚动进场(reduced-motion 直显)。
- **空态行动按钮**:追加 ArrowRight 悬停右移,与全站 CTA 手势一致。
- 验证:lint 0 告警、vitest 17/17、构建通过、smoke 15/15。

## 2026-10-31 · v0.18.0 高级感升维(材质与光学)

- **多层环境光阴影**:.panel 从单影升级为三层(1px 定边 + 近影 + 24px 弥散远影),
  全站白岛获得真实的空气厚度——高级感的最大单一杠杆。
- **实底按钮维度渐变**:顶部白光内高光 + 底部压暗的双层 background-image 叠在令牌色上,
  按钮「立」起来;悬停阴影同步加深。
- **玻璃吸顶层**:工作台页签条(白/65 + blur-xl + 内高光 + 弥散影)、移动顶栏、侧栏
  (白/85 半透明玻璃)、营销导航胶囊组——磨砂玻璃质感。
- **关键数字渐变** `.num-grad`:靛蓝→紫罗兰小面积渐变文字,落地页 hero 强调词、统计数字、
  洞察统计卡。
- **光学细节**:落地页段落 text-balance(避免孤字尾行);页脚分隔改渐隐发丝线;
  深色 CTA 内侧高光 + 大弥散影;分段控件活动胶囊分层影;field 焦点环提级;
  rise-in 0.26s → 0.32s(更从容的入场节奏)。
- 验证:lint 0 告警、vitest 17/17、构建通过、smoke 15/15。

## 2026-10-31 · v0.19.0 背景构图重做(回应「单调」)

- `.page-deco` 从「三层径向光晕」升级为**构图化 SVG 装饰画**(`components/PageDeco.tsx`):
  三个柔色块(靛蓝/紫罗兰/淡蓝,径向渐变)+ 左右两组同心圆环(实环 + 虚环)+ 两条翼侧
  弧线 + 三枚大号手置十字 + 六枚圆点散布——全部由 DecoCluster 同族基元与令牌色构成,
  660px 渐隐遮罩与 26s 漂移保留。
- 新增 `.page-texture` 全页恒存十字纹理层(fixed,0.09):滚动到哪里都有可感知的底纹,
  解决「滚下去就变白纸」的单调感。
- 验证:lint 0 告警、构建通过、smoke 15/15、服务端 HTML 断言(色块渐变/构图层/纹理层/
  虚线环均渲染)。

## 2026-11-01 · v0.20.0 周报收口 + 去AI味与动效纪律

依据 2026-11-01 周报(rr-studio 卡)与《研究-前端品味》对 rr-studio 的落地建议,分两批执行。

- **行为修复(周报 P1/P2/P3 各一项)**:
  - RR-05:工作台 `patchProject`/`saveThread` 补 `res.ok` 检查——保存失败(弱网/500)现在透出
    错误横幅,不再静默丢稿还显示「已保存」。
  - RR-04:邀请码改**原子占码**——`update … where used_by is null` 按命中行数判定,并发同码
    注册恰一次成功;竞态落败方回滚刚建的 auth 账号(回滚失败如实报 500),不再留下绕过邀请码
    的账号。顺手删掉 signup 路由重复的两行注释。
  - RR-01:smoke 增加实例指纹自检(前置,不计步)——请求未知资源路径,断言返回 JSON 而非
    HTML,否则报「不是 R&R Studio 实例」退出。上线当天即实战拦截:3000 端口陈旧进程
    (PID 30236,10-28 起)被指纹步挡下,杀进程后 15/15 全绿。
  - RR-09:`PLAN_UPGRADE_SQL` email 单引号转义,日后做成自动升级也不成注入点。
- **去AI味(《研究-前端品味》§7.3 前三条)**:
  - `.num-grad`(靛蓝→紫罗兰同色系明度渐变文字)删除,三处(落地页 hero 强调词/统计带/
    洞察统计卡)改纯色 `text-accent`——与 DESIGN「强调词用主色」既有条文对齐,flolab 的
    标题强调本就是纯色;DESIGN 补写「禁止同色系明度微渐变」纪律。
  - 底图噪声 0.07 → 0.05(回「纸」档):v0.15.2 提噪声是为「不够明显」,现极光层承担可见性,
    噪声回归工程用途。
  - `prefers-reduced-motion` 下 `.page-deco` 整层 `display: none`——装饰底图对减弱动效用户
    不再占用合成成本(漂移动画本就被全局降级停掉,静态层也退出)。
- **动效纪律(Emil 参数规则落地)**:
  - `FillBar` 从 width 过渡改 **transform scaleX 从左生长**(transform-origin: left,零布局
    开销;极窄圆头轻微压扁,值得)。`.bar-fill` 同步改 transform。
  - `transition-all` 全站清零(RevisionPanel 上传图标改 `transition`);SegmentedControl 活动
    块的 width 过渡是已登记例外(小面积绝对定位元素,DESIGN 注明)。
  - 新增一处低频时刻动效:流水线步骤徽章完成时 Check 以 `.icon-pop` 弹入一次(key 重挂载
    实现)——Emil 频率闸门的「稀有时刻惊喜预算」。
  - 落地页数据带「100% 审稿引用文献真实可溯」改「3 年 · 真实文献检索对标」——机制只保证
    注入真实文献,删绝对化营销口径(体检卡前端评估第①条)。
- **RR-08**:`.data/projects/local/` 清掉 3 个历史测试稿(smoke 残留 ×2、10-14 测试上传 ×1),
  保留 v0.11.2 有意留下的 showcase 活样例(演示数据,供本地模式首视与截图)。
- 验证:lint 0 告警、vitest 17/17、生产构建通过(21 API 路由 + 9 页面)、演示模式 smoke
  15/15(含指纹自检步);浏览器实测工作台/Critique/洞察页(桌面)与落地页(SaaS 哑变量构建
  预览)桌面 + 390px,七路由 390px 溢出扫描全零;FillBar scaleX 条、纯色强调数字、步骤徽章
  状态截图确认。changelog 页补 v0.20 用户视角条目;DESIGN.md 同步(噪声档位/transform 纪律/
  纯色强调/reduced-motion 装饰层退出)。

## 2026-11-05 · 研究二轮 taste 批:三缓动 + 四档时长令牌入 @theme

- `src/app/globals.css` 的 `@theme` 补动效令牌(通吃项,照 zhishuxing 参照值):
  `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` / `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` /
  `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` 与四档时长阶梯
  `--dur-1: 120ms / --dur-2: 180ms / --dur-3: 240ms / --dur-4: 300ms`
  (方案原稿为 120/200/300 三档,按通吃项「web 端新仓直接抄四档口径」取齐四档,
  与 zhishuxing/TH/Marx 体系同源)。覆盖 Tailwind 默认 ease-out/ease-in-out
  工具类值——本仓源码无 `ease-*` 工具类使用(grep 证),零行为影响。
- 规则区既有裸 `cubic-bezier(0.23, 1, 0.32, 1)`(0.2s 系过渡)本批不动,
  归仓逐处替换留待下一批(改动最小化,先立令牌再搬家)。
- 验证:`npm run build` 过(21 API 路由 + 9 页面)、`npm test` vitest 17/17。

## 2026-11-12 · v0.21.0 引用格式导出(BibTeX / APA / GB-T 7714)

- 文献对标结果可一键导出引用列表:工作台文献区新增三个下载按钮,后端
  `GET /api/projects/[id]/export/citations?format=bibtex|apa|gbt7714` 返回纯文本附件
  (.bib / .txt),与既有三条 Word 导出路由同构(getApiContext 鉴权、404/400 语义)。
- 新 `src/lib/citations.ts` 三纯函数 `toBibtex/toApa/toGbT7714`(输入即文献 5 字段,
  缺字段按格式规则降级:无 doi 省略链接段、无卷期页整段省略、无作者题名顶替):
  BibTeX 键 = 首作者姓+年+题名首词(全小写清洗 [a-z0-9],冲突按序追加 a/b/c),
  作者姓前名后 " and " 连接,LaTeX 活跃字符 & % $ # _ 转义;APA 第 7 版
  (作者 (年). 题名. 刊名. doi 链接,年缺 (n.d.));GB/T 7714-2015 顺序编码制
  (>3 作者前三+「等」、西文姓全大写名缩写无点 SMITH J A、DOI/URL 存在用 [J/OL]
  否则 [J]、无年整段省略)。
- 自写纯函数而非 CSL 引擎的决策与调研-业务仓后端 §2.5 一致;**CSL 官方样式
  (apa.csl 与 china-national-standard-gb-t-7714-2015-numeric.csl)经 citeproc-js
  对 6 条受控样本实渲染作为对拍基准**,逐条期望值与已登记差异(纯文本无斜体、
  无卷期页数据段省略、GB/T 序号取入参序、BibTeX 键小写不跳冠词等)写在
  citations.test.ts 文件头注释。citation-js 0.7 旁证:中文条目 BibTeX 导出坏键+空作者,
  佐证自写方案。
- 检索侧补作者数据:`LiteratureRef` 增量加可选 `authors[]`(OpenAlex authorships /
  Semantic Scholar authors,截 30 人),旧存量数据缺字段自动降级不抛错;
  url 为 doi.org 链接时三函数自动提取裸 DOI 并去重 url 段。
- smoke 在两条文献对标步后新增「引用导出」步:断言 BibTeX @article 条目数 ≥3 与 .bib 附件头、
  APA 年份段、GB/T 序号与 [J(/OL)] 标识、未知格式 400;smoke 15 步 → 16 步。
- 验证:lint 0 告警 0 错误、vitest 30/30(parse 10 + sanitize 7 + citations 13)、
  生产构建通过(22 API 路由 + 9 页面)。

## 2026-11-12 · v0.22.0 只读分享链接(token 防探测)

- 工作台标题行新增「分享」按钮:生成只读分享链接(默认 7 天,夹取 1..90 天),面板列有效
  分享与到期日,可逐条软撤销(置 revoked_at 留审计痕迹)。
- 接口四条:`POST /api/projects/[id]/share`({ttlDays?}→{url, expiresAt})、
  `GET /api/projects/[id]/share`(owner 管理视图,仅有效分享)、
  `DELETE /api/projects/[id]/share/[shareId]`(软撤销,不属于该稿件 404)、
  公开 `GET /api/share/[token]`(无登录态)。
- **token 校验不过一律 404**(综合路线图 §3.6-5 红线):不存在/过期/已撤销/形态非法/
  service key 未配/项目已删全部走同一 404,不区分原因,无存在性泄露防枚举探测;
  只读页 `/s/[token]` 同语义 notFound(),metadata robots noindex。
- 新 `src/lib/share.ts` 双实现:SaaS 走 `report_shares` 表(owner 全权 RLS、anon 无任何
  select 策略,公开兑换走 service role——与 invite_codes 同一权限模型;迁移
  `supabase/migration-002-shares.sql` 增量幂等);本地走 `.data/shares/<token>.json`
  + `index.json` 项目索引(刻意不用 fs.readdir 枚举目录,避免 Turbopack 动态 fs 整仓
  tracing 警告,构建保持 0 警告)。token = crypto randomBytes(32) base64url(256-bit,
  43 字符),路由入口先做形态校验再查存储。
- 只读投影 `sanitizeForShare` 纯函数白名单制:title/status/时间戳/meta/critique/reviews/
  revision 七键显式构造,稿件原文 sections、回复线程 responses、Cover Letter、组会、
  文献列表与未来新增字段一律不进公开面;只读页隐藏全部编辑入口(AppShell 按 /s/ 前缀
  裸渲染)与导航,proxy.ts 公开页清单加 `/s/*`(SaaS 匿名访客免登录直达)。
- smoke 16→18 步:分享两步(创建→匿名只读 200+投影断言+无效/非法 token 404 → 撤销→404)。
- smoke 两次实测逮住并修复两个真问题:①`/s/[token]` 页被动态段按需渲染缓存,撤销后仍吐
  旧快照 → 页面 `dynamic = "force-dynamic"`;②根布局 `<Suspense>` 包裹 AppShell 使外壳先
  冲刷,页面内 notFound() 只能落「200 + 带内 404 UI」(NEXT_HTTP_ERROR_FALLBACK;404 已在
  响应体而状态码 200)→ 移除该边界(layout.tsx 带注释;全部路由本就 force-dynamic,
  useSearchParams 预渲染兜底已无必要,build 验证无回归),404 状态码恢复正常。
- 验证:lint 0 告警 0 错误、vitest 41/41(parse 10 + sanitize 7 + citations 13 + share 11)、
  生产构建通过(25 API 路由 + 10 页面,0 警告)。

## 2026-11-12 · v0.22.1 乐观更新补回滚(失败还原 + 条目级内联提示)

- 综合路线图 §3.6-3(Rauno 三件套收官):`patchProject` 与 `saveThread` 返回 boolean
  (saveThread 保持悲观语义不变——savedIds 仅在服务端确认后点亮,拍板项非欠账);
  两个乐观写路径补全「捕获前值 → 失败回滚 → 条目级内联提示」:
  ①`toggleAdopted`(已采纳勾选)失败回滚 critique 条目勾选态,条目旁内联
  「采纳状态保存失败,已还原」;②`setVerdict`(审稿裁决)失败回滚线程裁决态,
  线程内联「裁决保存失败,已还原」。成功或重试成功即清除该条内联提示。
- RR4-2 收口:标题失焦只在 PATCH 成功后点亮「已保存」,失败进页面错误条不再假阳性。
- RR4-3 收口:RevisionPanel `clearRevision` 从「乐观清本地 + fire-and-forget
  .catch(() => {})」改为「捕获前值 → 失败回滚 → 进面板错误条」——PATCH 失败时本地
  不再装作已清除,消除「看着删了、刷新复活」的错觉;违反 PAGE-STRUCTURE 交互约定
  (禁吞异常)的最后一处例外归队。
- changelog 页补 v0.21(引用导出)/v0.22(只读分享)/v0.22.1(回滚)三条用户视角条目,
  收口前两批漏更的用户侧版本记录。
- 验证:lint 0 告警 0 错误、vitest 41/41、生产构建通过(25 API 路由 + 10 页面,0 警告);
  PATCH 契约 curl 实测:adopted 数组回写/title 持久化/revision:null 清空均 200,
  已删项目 PATCH 404 `{error:项目不存在}`(UI 回滚分支所依赖的服务器语义)。
  浏览器级点击回滚路径未验(本环境无交互通道),回滚逻辑为组件闭包内纯状态还原。

## 2026-11-13 · v1.0.0 正式版:LLM 韧性、持久化正确性与错误响应收口,动效体系二轮深修

首个正式版节点。后端一批「韧性 + 正确性 + 错误形状」收口,前端动效体系在令牌归仓
(v0.20/批2)之上做全局类与组件级深修;`package.json` version 从 0.1.0(初仓残留,
从未随版本走)对齐至 1.0.0。

- **后端 · lib/llm(LLM 客户端)韧性规格三件**:
  ①重试规格写死:网络层错误与 429/500/502/503/504 状态码统一为「至多重试 2 次(共 3 次
  尝试),退避 1.5s→3s」。原网络层 `NETWORK_RETRIES=2` 实为 1 次重试、单档 1.5s——统一成
  2 次重试是对现有网络错误路径的显式行为变更(本项明示接受);`!res.ok` 直抛改为仅上述
  五状态码重试,其余 4xx(400/401/403 等语义错)保持立即抛、不重试。背景:一次限速即
  整段失败,8+ 段 critique 逐段调用下尤甚。②默认超时 180s→55s 并支持 `LLM_TIMEOUT_MS`
  环境变量覆盖:全部 LLM 路由 maxDuration=60(如 critique/route.ts:11),180s 客户端超时
  在 serverless 上永远等不到结果就被平台杀;本地慢端点可显式调高,不受影响。③导出
  `mapWithConcurrency(items, limit, fn)` 有界并发纯助手(结果保序、单项失败不吞其余结果),
  供生成编排吞吐项的 critique 逐段与文献多查询复用。不新增依赖。
- **后端 · api/projects 路由族 + lib/parse + lib/quota**:
  ①去重:projects POST 与 revision POST 重复约 40 行「multipart/JSON 取文 + MAX_UPLOAD_MB
  闸」与「sectionize + 逐节脱敏聚合」抽为 parse.ts 导出的 `readUploadPayload(req)` 与
  `sectionizeAndSanitize(text)` 两函数,两路由改调用——上传闸口与脱敏口径单点收口。
  ②本地额度口径修正(tier 契约定死):GET 本地分支原 `used: projects.length` 是累计篇数,
  违反 quota.ts `PlanInfo.used`「当前自然月已创建稿件数」契约——quota.ts 抽出
  `monthStartIso()`(getPlanInfo 内联逻辑收口复用)并新增 `localPlanInfo(projects)`,
  used = createdAt ≥ 当月 UTC 首日的篇数,GET 本地分支改用。tier 一律保持「local」字面量
  不动:DashboardClient 以 `plan.tier !== "local"` 控制方案横幅显隐,tier 改成 free/pro
  会让本地模式误出横幅——本决策明确规避该回归;本地 plan.used 现无 UI 消费,此项是
  API 契约对齐而非 UI 修复,收益定位如实。③smoke:在既有「上传稿件」步内补断言
  `plan.used === createdAt 以当前 YYYY-MM 开头的项目数`,步数保持 18(冒烟自检 18/18
  基线不动);该断言在干净 .data(全部项目均当月)下恒真(明示),上月混入的实质覆盖
  由 vitest localPlanInfo 用例承担,smoke 仅作契约回归;验证命令 `LLM_API_KEY= npm run smoke`
  (原稿 LLE 笔误更正)。
- **后端 · api 线程写路径(PATCH 白名单)**:两个 PATCH 的新线程分支原是整包
  `project.responses.push({ ...incoming, updatedAt })`,客户端可注入任意额外字段入库并随
  GET 回读(存量线程合并已有白名单)。新建 lib/threads.ts 导出
  `pickThreadInput(incoming): ResponseThread | null`——白名单挑取
  commentId/reviewer/type/commentText/draft/polished/verdict/commitment 并归一类型
  (非法 type 归「minor」,verdict 只收 valid/invalid/缺省,updatedAt 一律服务端生成),
  commentId 缺失返回 null;responses/route.ts 与 [id]/route.ts 新线程 push 一律过闸;
  同时 [id]/route.ts 的存量合并(原只合并 draft/polished)补齐 verdict/commitment 两字段,
  与 responses/route.ts 对齐。
- **后端 · lib/store + lib/share(本地持久化正确性)**:
  ①localStore.save 原裸 `fs.writeFile`,并发 PATCH 期间读者可能读到半截 JSON——改
  「同目录唯一临时名 `.<id>.<randomUUID()>.tmp` 写入 + `fs.rename` 原子替换」:唯一后缀
  保证并发写者互不截断/互不 rename 对方半成品(定名 `<id>.json.tmp` 会两个写者互踩,
  Windows 上还会 EPERM);Windows 下 rename 目标被读句柄打开可能 EPERM,10ms 后重试一次
  兜底;导出 `createLocalStore(root)` 工厂使根目录可注入(`localStore = createLocalStore(DATA_ROOT)`
  行为不变)以支撑测试。②index.json 丢失更新修复(手段与症状对齐:addToIndex 是读-改-写,
  tmp+rename 只消撕裂读、不消「后写者整包覆盖先写者 token」的丢项,锁是必须的):新增
  `withIndexLock(root, fn)`——`fs.open(lockPath, "wx")` 独占创建取锁(wx/O_EXCL 在 Windows
  同样生效),25ms 轮询至 2s 超时(超时抛错走请求 500;崩溃残留的陈旧锁以 mtime>5s 判定
  接管),finally unlink 释放;createShare 本地分支的「读 index→加 token→写回」整体置于
  锁内,写回用唯一 tmp+rename。③过期清扫(修全,不只当前项目):createShare 本地分支
  获锁后对 index 全部 token(跨项目)清扫——expiresAt 已过期或 revokedAt 非空即删记录
  文件并从 index 剪除悬挂项(否则 TTL 之上再无清理,.data/shares 永久堆积);清扫整体
  try/catch,fs 失败仅跳过本次清扫、绝不阻断创建主流程;redeemShare/listShares 的
  404 防探测语义不变。
- **后端 · api 认证与导出(错误响应形状)**:①login 路由原直接透传 Supabase 英文
  error.message——lib/auth.ts 新增 `mapAuthError(message)` 纯函数,把 Invalid login
  credentials/Email not confirmed/请求频率超限等常见串映射为中文,未识别串原样返回
  (保留排查线索)。②五个导出路由实查均无 try/catch(critique/cover-letter/response-letter/
  seminar-pptx 的文档构建+打包段与 citations 纯文本路由同样裸奔)——文档构建+打包段包
  try/catch,失败返回 `{error}` JSON 500,不再落 HTML 错误页(导出是一律 `<a href>`
  直链导航,HTML 500 会整页打断工作台)。
- **后端 · api/critique + lib/literature(生成编排吞吐)**:①critique 逐段串行
  for-await(每段一次 chatJSON,8+ 段论文极易顶满 maxDuration=60 而整段超时)——改用
  mapWithConcurrency 以并发 3 跑段级任务,段间错误隔离(errors.push)与 llmCalls 计数
  不变,末尾字段级回写不变。②searchLiterature 三条查询串行(单查询 OpenAlex 20s +
  S2 兜底 20s 最坏 120s)——查询间用同一助手并行,每查询内部 OpenAlex→S2 兜底次序与
  去重/被引排序不变。③literature 路由补 `export const maxDuration = 60`——此前全仓
  LLM 路由(grep 实证 9 处)唯它缺席,而它恰是最坏耗时最长的外部检索链;依赖
  mapWithConcurrency 来自 llm 韧性项,本项晚于其落地。
- **前端 · 动效基础(令牌扩展 + 全局动效类 + 共享组件收编 + lint 门禁):8 处**。
  globals.css 新增全局动效类:`rise-in-x`(rise-in 横移变体,入场方向由消费方写
  `--enter-x` 自定义,缺省退化为 rise-in 同行为)、`enter-fade`/`enter-fade-overlay`
  (@starting-style 可中断入场基类:只写 transition-property/timing-function 长手属性,
  时长由消费方 `duration-(--dur-*)` 单点提供——分层根因是 globals 自定义类优先级恒高于
  @layer utilities,若写 transition 简写会压过消费方退场时长;gotcha:transition 对首次
  渲染同样生效,此类只许挂在交互后才出现的弹层上,禁止全局套)、`.pulse-dot` 呼吸点
  (2s 循环周期豁免四档阶梯,曲线用 --ease-in=linear 语义位,与 shimmer/spinner/极光/
  漂浮同登循环动效登记清单)、`.receipt-cycle`(「已保存」回执全生命周期:一段动画
  0→8%→88%→100% 包办入场→停留→退场,分段换算落 --dur-1/--dur-2 语义,总时长 1.6s 属
  「停留」豁免,与 Workspace 两处 1600ms 写死互为同步约束);pop-in 退役。
  共享组件收编:ConfirmDialog 入退场迁 .enter-fade(退场 120ms 落在 EXIT_MS=130 卸载窗口
  内,不硬切;scale 写进 transform 才落 transition);Uploader 拖拽高亮改 dragenter/leave
  计数(drag 事件在子元素间成对触发会闪断一帧)+ 拖住整块 `scale-[0.995]` 一沉的接住感;
  Landing 漂浮/倾斜分层(float-y 在外层持续占用 transform 会按级联规则覆盖 hover 声明,
  倾斜放内层才能叠加)。lint 门禁:eslint ignores 补 `.zcode/**`(动态工作流会话草稿
  不计入 0 告警基线)。
- **前端 · 工作台动效深修(来源弹层 + 方向页签 + 回执生命周期 + 列表焦点线 + 呼吸点):6 处**。
  分享来源弹层 origin-top 沿触发方向展开 + 链接改可点 `<a>` 带 hover 与 title;页签方向
  感知:新旧页签 TABS 索引差 → `--enter-x: ±8px`,rise-in-x 只指方向不抢内容,键盘 1–7
  切签仍 data-still 直跳;「已保存」回执(标题 + 线程两处)迁 .receipt-cycle,免再写
  两个 setTimeout;Critique 列表焦点竖条(常态 scaleY(0)、hover 自上向下生长,替代
  hover 底色——一个交互时刻一个动效主体,采纳行 emerald 底为语义色零动画);流水线
  步骤徽章当前步挂呼吸点(「进行中」),完成瞬间 Check 以 icon-pop 接棒;CopyButton
  Copy/Check 恒尺寸叠放交叉淡切(高频回执不卸载重挂、容器不跳,icon-pop 让位给低频的
  流水线完成时刻)。另有标题输入失焦 scrollLeft 归零小修(光标停在尾部截断态的观感)。
- **前端 · 洞察页数字与数据条同节奏编排(归一,零新增动效):1 处**。页内
  `RHYTHM_MS = 600` 归一 useCountUp 默认时长与 .bar-fill 的 CSS 过渡时长(0.6s/
  var(--ease-out)),同帧挂载同帧起步;注释双向同步约束(单边改时长须两处同步)。
- changelog 页补 v1.0.0 用户视角条目(后端韧性/错误文案/并发正确性 + 动效质感)。
- 文档对账:AGENTS 当前状态表(83 用例)、TESTING 分层表与固定验证表、README 已知边界
  (单测不再只覆盖纯函数)、ARCHITECTURE(lib 表增 threads 行,llm/store/share/quota/auth
  职责描述随实现更新)、DESIGN 动效节与交互组件节(新全局类/呼吸点/回执/焦点竖条/
  弹层基类登记)、TODO(P4 测试层条目对账)。
- 验证:lint 0 告警 0 错误、vitest 83/83(parse 15 + sanitize 7 + citations 13 + share 14 +
  threads 9 + llm 10 + quota 5 + auth 4 + literature 3 + store 3,10 文件)、生产构建通过
  (25 API 路由 + 10 页面,0 警告)、演示模式 smoke 18/18(自起 `next start -p 3123`
  实测,.env.local 暂移强制演示模式、验后还原;带真实 key 的首轮 10/18 为校园网 WAF
  HTTP 420 拦截,属已知坑非本轮回归)。真实 LLM 模式 smoke 未跑(当前环境校外访问
  高校端点被拦);浏览器级动效目检未做(本环境无交互通道),动效行为以 CSS/组件源码
  与既有断言为准。
