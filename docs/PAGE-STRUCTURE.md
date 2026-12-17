# 页面与组件结构

> 用途:改页面的人。每个页面是什么、由哪些组件与数据来源构成。视觉规则看 `DESIGN.md`。

## 页面清单(10 个,复核:`find src/app -name page.tsx`)

| 路由 | 文件 | 作用 | 数据来源 |
|---|---|---|---|
| `/` | `app/page.tsx` | 本地模式=仪表盘;SaaS 未登录=落地页 | 服务端判 `getSessionUser` |
| `/projects/[id]` | `app/projects/[id]/page.tsx` | 流水线工作台(Suspense 包 Workspace) | `GET /api/projects/[id]` |
| `/insights` | `app/insights/page.tsx` | 审稿洞察 | `GET /api/insights` |
| `/pricing` | `app/pricing/page.tsx` | 定价(公开) | 静态文案(无 API) |
| `/login` `signup` | 各自 `page.tsx` | 认证表单 | `POST /api/auth/*` |
| `/auth/callback` | `app/auth/callback/route.ts` | 邮箱确认回调(非页面) | code 换 session |
| `/guide` | `app/guide/page.tsx` | 使用指南(七步流水线) | 静态文案(无 API) |
| `/changelog` | `app/changelog/page.tsx` | 更新日志(用户视角亮点) | 静态文案(无 API) |
| `/privacy` | `app/privacy/page.tsx` | 隐私说明 | 静态文案(无 API) |
| `/s/[token]` | `app/s/[token]/page.tsx` | 只读分享页(token 校验不过 404;隐藏导航) | 公开兑换 |

公开性由 `src/proxy.ts` 控制:`/`、`/pricing`、`/privacy`、`/guide`、`/changelog` 与 `/s/*`
6 类公开页放行,其余未登录跳 `/login`。

## 工作台页签(`projects/[id]/Workspace.tsx`)

七个页签,同页切换不换路由:解析概览 / Critique 报告 / 模拟审稿(含文献对标卡)/
回复审稿人(裁决 + 修改承诺 + 批量打磨)/ Cover Letter / 组会汇报 / 修改稿对照
(`RevisionPanel.tsx`:上传、差异、重审、承诺核查)。

## 组件

| 组件 | 职责 | 备注 |
|---|---|---|
| `AppShell.tsx` | 侧栏外壳(桌面)+ 顶栏(移动)、账号区 | 唯一用 `usePathname` 的地方 |
| `DashboardClient.tsx` | 方案额度条、上传器、稿件列表 | 列表拉取 + 删除 |
| `Uploader.tsx` | 文件/粘贴双模式新建 | FormData 上传,成功跳工作台 |
| `Landing.tsx` | SaaS 落地页 | hero 点阵、浮岛 mockup、对比区、CTA |
| `MarketingNav.tsx` | 营销壳浮岛胶囊导航 | 仅 `data-bare` 营销壳显示,应用壳 CSS 强制隐藏 |
| `FooterYear` | 版权年份 | 客户端组件,绕开预渲染时间限制 |
| `SegmentedControl.tsx` | 分段控件(滑动白胶囊) | 工作台页签、上传/修改稿模式切换、Critique 筛选 |
| `FillBar.tsx` | 数据条入场填充 | 章节占比、打磨进度、洞察条形图 |
| `ConfirmDialog.tsx` | 确认弹窗(入退场 + 焦点圈) | 替代 window.confirm |
| `IconChip.tsx` | 面板标题图标芯片 | 圆形浅底座 + Lucide 图标,内容卡头部统一装饰位 |
| `DecoCluster.tsx` | 几何装饰角件(圆环+十字+点 SVG) | 登录/注册卡等静态角落,`aria-hidden` |
| `PageDeco.tsx` | 页面级底图(极光 + 十字纹理层) | 全页恒存装饰层,reduced-motion 整层退出 |
| `Reveal.tsx` | 滚动入场(IntersectionObserver) | 营销页动效系统基座,reduced-motion 直显 |
| `CountUp.tsx` | 数字滚动入场 | 洞察页统计卡,600ms 与 `.bar-fill` 同节奏 |
| `BackToTop.tsx` | 回到顶部按钮 | 落地页/使用指南/更新日志等长页滚动后出现 |
| `EmptyArt.tsx` | 空态小幅插画 | 仪表盘空列表等,`float-soft-xs` 漂浮 |

## 交互约定

- 所有写操作经 `runPipeline` / `patchProject` / `saveThread`,失败进页面错误条;
  `busy` 单值防重入。
- 乐观写路径(`toggleAdopted` / `setVerdict` / RevisionPanel `clearRevision`)必须
  捕获前值并在 PATCH 失败时回滚 + 条目级内联提示(`patchProject`/`saveThread` 返回
  boolean 供调用方判定);`saveThread` 保持悲观——savedIds 仅在服务端确认后点亮,
  不回归乐观语义(RR5-4 拍板,见综合路线图 §3.6-3)。
- 工作台页签持久化在 URL `?tab=`(replaceState,不产生路由历史);键盘 1–7 切签直跳不加动画
  (容器 `data-still`)。
- 自动保存:标题、期刊、回复草稿、承诺在 `onBlur` 时 PATCH;乐观更新本地 state 再落库。
- 导出按钮一律 `<a href>` 直链 GET;PPTX/DOCX 响应带 `attachment` 头;导出路由的
  文档构建+打包段包 try/catch,失败返回 `{error}` JSON 500——绝不落 HTML 错误页
  (直链导航下 HTML 500 会整页打断工作台)。
