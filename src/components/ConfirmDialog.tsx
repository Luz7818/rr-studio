"use client";

import { useEffect, useId, useRef, useState } from "react";

const EXIT_MS = 130;

/**
 * 受控确认弹窗:替代原生 window.confirm。Escape / 点遮罩取消,Enter 确认
 * (确认按钮持有焦点)。入场/退场走 globals 的 .enter-fade 过渡(可中断,重开不重播起点);
 * 入场 duration-(--dur-2)=180ms、退场 duration-(--dur-1)=120ms,退场快于入场,
 * 120ms 过渡在 EXIT_MS=130 的卸载窗口内完成、不硬切。Tab 在弹窗内循环;
 * 开启期间锁定背景滚动。reduced-motion 时跳过退场等待直接关。
 */
export default function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = "确认",
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body?: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const titleId = useId();

  // 重开时清除上一次的退场态(渲染期调整状态,避免 effect 里 setState)
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setClosing(false);
  }

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        requestClose(onCancel);
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onCancel, closing]);

  if (!open) return null;

  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function requestClose(action: () => void) {
    if (closing) return;
    if (reducedMotion) {
      action();
      return;
    }
    setClosing(true);
    setTimeout(action, EXIT_MS);
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <button
        aria-label="取消"
        onClick={() => requestClose(onCancel)}
        className={`enter-fade-overlay absolute inset-0 cursor-default bg-ink/25 backdrop-blur-[2px] duration-(--dur-1) ${
          closing ? "opacity-0" : "opacity-100"
        }`}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`enter-fade relative w-full max-w-sm rounded-xl border border-line bg-white p-6 shadow-xl shadow-ink/10 ${
          closing
            ? // 退场:120ms 淡出 + 微缩(scale 写成 transform 才落在 .enter-fade 的
              // transition-property: opacity, transform 里;scale-[0.98] 是独立 scale 属性,不会动)
              "opacity-0 [transform:scale(0.98)] duration-(--dur-1)"
            : "duration-(--dur-2)"
        }`}
      >
        <h3 id={titleId} className="text-base font-semibold tracking-tight">
          {title}
        </h3>
        {body && <p className="mt-2 text-sm leading-relaxed text-ink-soft">{body}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={() => requestClose(onCancel)}
            className="press rounded-full border border-line px-5 py-2 text-sm font-medium text-ink transition hover:border-accent/40"
          >
            取消
          </button>
          <button
            autoFocus
            onClick={() => requestClose(onConfirm)}
            className={`press rounded-full px-5 py-2 text-sm font-medium text-white transition ${
              danger ? "bg-red-600 hover:bg-red-700" : "btn-primary bg-accent hover:bg-accent/90"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
