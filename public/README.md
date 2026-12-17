# public/ —— 静态资源

> 用途:Next.js 约定的静态资源目录,文件经 `/` 根路径直接对外服务。

当前有 4 个资源文件(不含本说明):界面 Logo 副本 `logo.svg` 与 3 张产品实况截图(`showcase-*.png`,落地页
展示与 OG 卡用)。站点 favicon 本体走 `src/app/icon.svg`(App Router 约定,优先于本目录)。
放入本目录的文件会原样进构建产物并被公网直接访问,不要放任何含密钥
或用户数据的东西。

## 文件清单

| 文件 | 干什么 | 被谁引用 |
|---|---|---|
| `logo.svg` | 品牌图标(`src/app/icon.svg` 的界面引用副本) | `AppShell.tsx`、`MarketingNav.tsx`、`Landing.tsx`、登录/注册卡 |
| `showcase-review.png` | 落地页「模拟审稿」实况截图 | `Landing.tsx:154` |
| `showcase-response.png` | 落地页「回复信」实况截图;OG 卡底图 | `Landing.tsx:162`、`app/opengraph-image.tsx:12` |
| `showcase-critique.png` | Critique 报告实况截图 | 全仓 grep 未发现引用(遗留,清理时确认后可删) |

新增资源时在此登记一行:文件名、干什么、被谁引用。

## 和谁打交道

- **上游**:手工放入的静态资源。
- **下游**:浏览器直接按根路径访问;Next 构建原样拷贝。
- **改这里之后要跑**:`npm run build`(确认无资源引用错误)。

## 别动

- 不要把 favicon 放这里与 `src/app/icon.svg` 双轨并存,两处都有时行为不易预期;图标统一走
  `src/app/icon.svg`。
