"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarCheck, Files, Gauge, Layers, LineChart, ListChecks, ScanSearch, UserCheck } from "lucide-react";
import IconChip from "@/components/IconChip";
import EmptyArt from "@/components/EmptyArt";
import FillBar from "@/components/FillBar";

// 数字与数据条的同节奏契约(归一防漂移):页内 useCountUp 默认时长 = 数据条 .bar-fill 的
// CSS 过渡时长(globals.css:391 .bar-fill,0.6s/var(--ease-out)),同帧挂载——同一提交内
// 各自的 rAF effect 同帧起步。单边改时长须两处同步(本常量与 globals.css 该行)。
const RHYTHM_MS = 600;

const REC_LABEL: Record<string, string> = {
  accept: "Accept",
  minor_revision: "Minor",
  major_revision: "Major",
  reject: "Reject",
};
const REC_STYLE: Record<string, string> = {
  accept: "border border-emerald-200 bg-emerald-50 text-emerald-700",
  minor_revision: "border border-lime-200 bg-lime-50 text-lime-700",
  major_revision: "border border-amber-200 bg-amber-50 text-amber-700",
  reject: "border border-red-200 bg-red-50 text-red-700",
};
const SEV_STYLE: Record<string, string> = {
  major: "border border-red-200 bg-red-50 text-red-700",
  minor: "border border-amber-200 bg-amber-50 text-amber-700",
  suggestion: "border border-line bg-band text-ink-soft",
};

interface Insights {
  totalProjects: number;
  reviewedProjects: number;
  critiqueItems: number;
  recommendations: Array<{ persona: string; label: string; counts: Record<string, number> }>;
  categories: Array<{ key: string; label: string; count: number }>;
  severities: Array<{ key: string; label: string; count: number }>;
  topSections: Array<{ section: string; count: number }>;
  hitRates: Array<{ persona: string; label: string; valid: number; invalid: number; rate: number | null }>;
  promises: { total: number; fulfilled: number; partial: number; unmet: number };
  timeline: Array<{
    id: string;
    title: string;
    date: string;
    recs: Array<{ persona: string; recommendation: string }>;
    major: number;
    minor: number;
  }>;
}

function useCountUp(target: number, duration = RHYTHM_MS) {
  const [value, setValue] = useState(target);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    // reduced-motion:不做滚动,一帧后直接显示终值
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      raf = requestAnimationFrame(() => setValue(target));
    } else {
      raf = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

const STAT_ICONS: Record<string, typeof Files> = {
  累计稿件: Files,
  已模拟审稿: UserCheck,
  "Critique 条数": ListChecks,
};

function StatCard({ label, value }: { label: string; value: number }) {
  const shown = useCountUp(value);
  const Icon = STAT_ICONS[label] ?? Files;
  return (
    <div className="panel rounded-xl border border-line bg-white p-5 text-center">
      <span aria-hidden className="mx-auto mb-2 grid h-8 w-8 place-items-center rounded-full bg-accent-soft text-accent">
        <Icon className="h-4 w-4" strokeWidth={1.75} />
      </span>
      <p className="text-accent text-3xl font-semibold">{shown}</p>
      <p className="mt-1 text-sm text-ink-soft">{label}</p>
    </div>
  );
}

export default function InsightsPage() {
  const [data, setData] = useState<Insights | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/insights")
      .then((r) => r.json())
      .then(setData)
      .catch(() => setError("加载失败"));
  }, []);

  useEffect(() => {
    document.title = "审稿洞察 · R&R Studio";
    return () => {
      document.title = "R&R Studio — 投稿加速流水线";
    };
  }, []);

  if (error) return <p className="py-20 text-center text-red-600">{error}</p>;
  if (!data) {
    return (
      <div className="space-y-5 pt-4">
        <div className="skeleton h-8 w-32 rounded-md bg-band" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="panel rounded-xl border border-line bg-white p-5">
              <div className="skeleton mx-auto h-9 w-14 rounded-md bg-band" />
              <div className="skeleton mx-auto mt-2 h-3.5 w-20 rounded-md bg-band" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="panel rounded-xl border border-line bg-white p-5">
              <div className="skeleton h-4 w-40 rounded-md bg-band" />
              <div className="skeleton mt-4 h-3 w-full rounded-md bg-band" />
              <div className="skeleton mt-2 h-3 w-5/6 rounded-md bg-band" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const maxCat = Math.max(1, ...data.categories.map((c) => c.count));
  const p = data.promises;
  const pct = (n: number) => (p.total > 0 ? (n / p.total) * 100 : 0);

  // 一篇稿件都还没有时,零值仪表没有信息量,直接给行动指引
  if (data.totalProjects === 0) {
    return (
      <div className="rise-in">
        <div className="panel rounded-2xl border border-dashed border-line py-14 text-center">
          <EmptyArt />
          <p className="text-sm text-ink-soft">还没有可分析的数据。</p>
          <p className="mt-1 text-xs text-ink-faint">
            上传第一篇稿件并跑一次 Critique 或模拟审稿,这里就会开始沉淀你的审稿画像。
          </p>
          <Link
            href="/"
            className="btn-primary press mt-4 inline-block rounded-full bg-accent px-5 py-2 text-sm font-medium text-white transition hover:bg-accent/90"
          >
            去上传稿件
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rise-in space-y-6">
      <div>
        <Link
          href="/"
          className="group inline-flex items-center gap-1 text-[13px] text-ink-faint transition hover:text-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-(--dur-2) group-hover:-translate-x-0.5" strokeWidth={1.75} />
          返回列表
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">审稿洞察</h1>
        <p className="mt-1 text-sm text-ink-soft">
          跨项目聚合你的模拟审稿与 Critique 数据,看清自己的薄弱环节与进步趋势。
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "累计稿件", value: data.totalProjects },
          { label: "已模拟审稿", value: data.reviewedProjects },
          { label: "Critique 条数", value: data.critiqueItems },
        ].map((s) => (
          <StatCard key={s.label} label={s.label} value={s.value} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="panel rounded-xl border border-line bg-white p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <IconChip icon={Gauge} size="sm" />
            三位审稿人的录用建议分布
          </h2>
          <div className="mt-3 space-y-3">
            {data.recommendations.map((r) => (
              <div key={r.persona} className="text-sm">
                <p className="font-medium text-ink">{r.label}</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {Object.entries(r.counts).map(([k, v]) => (
                    <span key={k} className={`rounded-full px-2 py-0.5 text-xs ${REC_STYLE[k]}`}>
                      {REC_LABEL[k]} × {v}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel rounded-xl border border-line bg-white p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <IconChip icon={Layers} size="sm" />
            Critique 问题类型分布
          </h2>
          {data.categories.length === 0 ? (
            <p className="mt-3 text-sm text-ink-faint">暂无数据,先在稿件里生成 Critique 报告。</p>
          ) : (
            <div className="mt-3 space-y-2">
              {data.categories.map((c) => (
                <div key={c.key} className="flex items-center gap-3 text-sm">
                  <span className="w-10 shrink-0 text-ink-soft">{c.label}</span>
                  {/* 与页顶 useCountUp 同节奏:与 globals.css:391 .bar-fill 0.6s/var(--ease-out) 同节奏、
                      同帧挂载(同一提交内各自的 rAF effect 同帧起步),单边改时长须两处同步(见 RHYTHM_MS) */}
                  <FillBar pct={(c.count / maxCat) * 100} className="h-3 flex-1" />
                  <span className="w-8 text-right text-xs text-ink-soft">{c.count}</span>
                </div>
              ))}
            </div>
          )}
          {data.severities.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
              {data.severities.map((s) => (
                <span key={s.key} className={`rounded-full px-2 py-0.5 text-xs ${SEV_STYLE[s.key]}`}>
                  {s.label} × {s.count}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="panel rounded-xl border border-line bg-white p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <IconChip icon={ScanSearch} size="sm" />
            审稿人命中率
          </h2>
          <p className="mt-1 text-xs text-ink-faint">你标记为「有道理」的意见占比——衡量每类审稿人的意见可信度。</p>
          <div className="mt-3 space-y-2">
            {data.hitRates.map((h) => (
              <div key={h.persona} className="flex items-center gap-3 text-sm">
                <span className="min-w-0 flex-1 truncate text-ink-soft">{h.label}</span>
                {/* 与页顶 useCountUp 同节奏:与 globals.css:391 .bar-fill 0.6s/var(--ease-out) 同节奏、
                    同帧挂载(同一提交内各自的 rAF effect 同帧起步),单边改时长须两处同步(见 RHYTHM_MS) */}
                <FillBar pct={h.rate ?? 0} className="h-3 w-32" innerClassName="bg-emerald-500" />
                <span className="w-20 text-right text-xs text-ink-soft">
                  {h.rate === null ? "未裁决" : `${h.rate}% (${h.valid}/${h.valid + h.invalid})`}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel rounded-xl border border-line bg-white p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <IconChip icon={CalendarCheck} tone="emerald" size="sm" />
            承诺兑现率
          </h2>
          <p className="mt-1 text-xs text-ink-faint">回复信里答应的修改,在修改稿中兑现的情况。</p>
          {data.promises.total === 0 ? (
            <p className="mt-3 text-sm text-ink-faint">暂无承诺核查记录。</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              <div className="flex h-2.5 overflow-hidden rounded-full bg-band" aria-hidden>
                {p.fulfilled > 0 && (
                  <div className="h-full bg-emerald-500" style={{ width: `${pct(p.fulfilled)}%` }} />
                )}
                {p.partial > 0 && (
                  <div className="h-full bg-amber-400" style={{ width: `${pct(p.partial)}%` }} />
                )}
                {p.unmet > 0 && (
                  <div className="h-full bg-red-400" style={{ width: `${pct(p.unmet)}%` }} />
                )}
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">已兑现 × {p.fulfilled}</span>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">部分兑现 × {p.partial}</span>
                <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">未兑现 × {p.unmet}</span>
                <span className="ml-auto self-center text-xs text-ink-faint">
                  兑现率 {Math.round((p.fulfilled / p.total) * 100)}%
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="panel rounded-xl border border-line bg-white p-5">
        <h2 className="flex items-center gap-2 font-semibold">
            <IconChip icon={LineChart} size="sm" />
            审稿时间线
          </h2>
        {data.timeline.length === 0 ? (
          <p className="mt-3 text-sm text-ink-faint">暂无已审稿的稿件。</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {data.timeline.map((t, i) => (
              <li
                key={t.id}
                style={{ animationDelay: `${Math.min(i * 40, 240)}ms` }}
                className="stagger group/tl relative py-3 pl-5"
              >
                <span aria-hidden className="absolute left-0 top-[1.4rem] h-2 w-2 rounded-full bg-accent/70 transition-transform duration-(--dur-2) group-hover/tl:scale-150" />
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/projects/${t.id}`} className="link-fx w-fit font-medium text-ink hover:text-accent">
                    {t.title}
                  </Link>
                  <span className="text-xs text-ink-faint">{new Date(t.date).toLocaleDateString("zh-CN")}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  {t.recs.map((r, i) => (
                    <span key={i} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${REC_STYLE[r.recommendation]}`}>
                      {r.persona.split("·")[0].trim()}
                      <ArrowRight className="h-3 w-3" strokeWidth={2} aria-hidden />
                      {REC_LABEL[r.recommendation]}
                    </span>
                  ))}
                  <span className="text-ink-faint">
                    Major {t.major} · Minor {t.minor}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
