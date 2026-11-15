import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import FooterYear from "@/components/FooterYear";
import MarketingNav from "@/components/MarketingNav";
import Reveal from "@/components/Reveal";
import BackToTop from "@/components/BackToTop";

/** 用户视角的版本亮点(开发者细节见仓库 HISTORY.md) */
const RELEASES: Array<{ version: string; date: string; title: string; items: string[] }> = [
  {
    version: "v1.0.0",
    date: "2026-11",
    title: "正式版:稳、快、顺的大收口",
    items: [
      "弱网与限速更稳:AI 服务限速、网关抖动自动重试再出发,一次限速不再让整篇分析前功尽弃;等待有上限,超时给出明确报错而非无限转圈",
      "长论文生成更快:章节逐条点评与文献多路检索并发执行,8+ 章节的稿件不再动辄整段超时",
      "报错更友好:登录错误改为中文提示(密码不对/邮箱未验证/请求过频等);导出失败给出明确原因,不再落空白错误页",
      "并发安全收口:多人同时编辑不再互相覆盖、不再读到写了一半的数据;回复内容服务端白名单过滤,多余字段不入库;过期分享链接自动清理",
      "动效质感二轮深修:页签切换带方向感、弹层沿触发方向展开、流水线当前步呼吸点提示、「已保存」回执一气呵成,洞察页数字与数据条同节奏生长",
    ],
  },
  {
    version: "v0.22.1",
    date: "2026-11",
    title: "保存失败自动还原",
    items: [
      "「已采纳」勾选与审稿裁决改乐观更新:保存失败自动还原到勾选前状态,并在该条旁内联提示,不再整页报错打断阅读",
      "清除修改稿失败时本地状态同步还原,不会出现「看着删了、刷新又回来」的错觉",
      "标题保存失败不再误显绿色「已保存」,失败原因统一进页面错误条",
    ],
  },
  {
    version: "v0.22",
    date: "2026-11",
    title: "只读分享链接",
    items: [
      "一键生成报告只读分享链接(默认 7 天有效),接收方看到 Critique/审稿意见/修改稿对照,看不到稿件原文与回复草稿",
      "链接可随时撤销,撤销或过期立即失效;失效链接一律显示「不存在」,不泄露链接是否曾有效",
    ],
  },
  {
    version: "v0.21",
    date: "2026-11",
    title: "文献引用一键导出",
    items: [
      "文献对标的真实论文一键导出 BibTeX / GB/T 7714 / APA 引用列表,投稿参考文献直接可用",
      "导出格式经 CSL 官方样式对拍校验,中文条目「等」截断等规则符合国标",
    ],
  },
  {
    version: "v0.20",
    date: "2026-11",
    title: "视觉收敛与保存可信",
    items: [
      "主色强调全面纯色化,去掉同色系渐变文字;底图噪点收敛到「纸」档,更耐看",
      "数据条与图标动效改合成器运行,低端机更顺滑;开启「减弱动态效果」时装饰底图自动退场",
      "草稿/裁决/承诺自动保存失败时明确报错,不再误显「已保存」——弱网下写作更放心",
      "内测邀请码改为原子占用,并发注册不再可能复用同一枚",
    ],
  },
  {
    version: "v0.14",
    date: "2026-10",
    title: "审稿口径与数据洞察",
    items: [
      "Critique 口径三档可调:苛刻(顶刊级)/均衡/温和,按投稿阶段自由切换",
      "洞察页承诺兑现堆叠条与时间线动效,薄弱环节一眼可读",
      "流水线步骤徽章可点击直跳,全站小屏布局与无障碍细节修缮",
    ],
  },
  {
    version: "v0.13",
    date: "2026-10",
    title: "交付链补全",
    items: [
      "Cover Letter 一键导出 Word,四个产出物全部可直出",
      "回复线程按「未打磨 / 未裁决」快速筛选,意见多时不再翻找",
    ],
  },
  {
    version: "v0.12",
    date: "2026-10",
    title: "动效、效率与质感",
    items: [
      "文献对标支持自定义检索词,审稿依据随你聚焦的方向走",
      "工作台页签吸顶且地址可分享,刷新不丢位置",
      "页签滑动切换、数据条填充入场、弹窗入退场,全局质感升级",
      "上传支持拖拽高亮与大小校验,长意见自动折叠",
    ],
  },
  {
    version: "v0.11",
    date: "2026-10",
    title: "品牌与官网全面升级",
    items: [
      "全新品牌图标与浮岛式产品官网",
      "落地页滚动显现动效、常见问题、使用指南与更新日志",
      "社交分享卡片(OG)上线",
    ],
  },
  {
    version: "v0.10",
    date: "2026-10",
    title: "全站体验精修",
    items: [
      "统一图标系统与按压/悬停微动效",
      "确认弹窗替代系统弹窗,草稿自动保存可见",
      "页签支持数字键 1-7 直跳,移动端体验优化",
    ],
  },
  {
    version: "v0.9",
    date: "2026-10",
    title: "面向开放使用的工程底座",
    items: [
      "SaaS 免费档 LLM 月度用量限额,仪表盘实时可见",
      "多人并发编辑保护,长任务不再互相覆盖",
      "隐私说明页与部署检查清单,补齐合规边界",
    ],
  },
  {
    version: "v0.8",
    date: "2026-10",
    title: "等待与反馈体验",
    items: [
      "所有生成步骤带加载指示,等待不再黑箱",
      "空状态支持一键跳转下一步",
      "章节字数分布可视化",
    ],
  },
  {
    version: "v0.7",
    date: "2026-10",
    title: "视觉体系第一轮治理",
    items: [
      "全站统一卡片阴影、缓动与交错入场",
      "审稿人卡片、意见引用块、Cover Letter 信纸排版",
      "修复洞察页条形图与标题保存两处问题",
    ],
  },
  {
    version: "v0.6",
    date: "2026-10",
    title: "质量闭环 + 真实文献对标",
    items: [
      "审稿意见可标记「有道理 / 不成立」,命中率跨项目沉淀",
      "修改承诺:回复里答应改的每一处,上传修改稿后逐条核查",
      "文献对标:OpenAlex / Semantic Scholar 真实文献注入审稿",
    ],
  },
];

export const metadata = {
  title: "更新日志 — R&R Studio",
  description: "R&R Studio 的版本更新:新能力、体验改进与修复,用户视角的变更记录。",
};

export default function ChangelogPage() {
  return (
    <div className="min-h-dvh">
      <MarketingNav />
      <div className="mx-auto max-w-2xl px-4 pb-20 pt-10">
        <Link
          href="/"
          className="group inline-flex items-center gap-1 text-sm text-ink-faint transition hover:text-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-(--dur-2) group-hover:-translate-x-0.5" strokeWidth={1.75} />
          返回首页
        </Link>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">更新日志</h1>
        <p className="mt-2 text-sm text-ink-soft">
          每个版本交付给用户的增量。产品按周迭代,邀请码内测持续中。
        </p>

        <ol className="mt-10 space-y-5">
          {RELEASES.map((r, i) => (
            <Reveal key={r.version} delay={Math.min(i * 50, 200)}>
              <li className="relative rounded-2xl border border-line bg-white p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-[15px] font-semibold">
                    <span className="text-accent">{r.version}</span> · {r.title}
                  </h2>
                  <span className="text-xs text-ink-faint">{r.date}</span>
                </div>
                <ul className="mt-3 space-y-1.5 text-[13px] leading-relaxed text-ink-soft">
                  {r.items.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent/60" />
                      {item}
                    </li>
                  ))}
                </ul>
              </li>
            </Reveal>
          ))}
        </ol>

        <footer className="mt-12 border-t border-line pt-6 text-[13px] text-ink-faint">
          <div className="mb-4 flex justify-center">
            <BackToTop />
          </div>
          <p className="text-center">
          © <FooterYear /> R&amp;R Studio ·{" "}
          <Link href="/guide" className="transition hover:text-accent">
            使用指南
          </Link>{" "}
          ·{" "}
            <Link href="/privacy" className="transition hover:text-accent">
              隐私说明
            </Link>
          </p>
        </footer>
      </div>
    </div>
  );
}
