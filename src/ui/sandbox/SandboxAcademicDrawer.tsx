import { useState, type ReactNode } from 'react';

interface SandboxAcademicDrawerProps {
  readonly isEn: boolean;
  readonly children: ReactNode;
}

/**
 * 預設收合的「演算法原理（O / Ω / Θ 進階）」抽屜，
 * 讓沙盒主畫面聚焦在生活化互動與直覺結論，需要深究原理時再展開。
 */
export function SandboxAcademicDrawer({ isEn, children }: SandboxAcademicDrawerProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/60 dark:border-zinc-800 dark:bg-zinc-900/50">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-3 py-2 text-left text-[11px] font-semibold text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      >
        <span>
          {isEn
            ? '📊 Show Algorithm Complexity (O / Ω / Θ — Advanced)'
            : '📊 查看演算法複雜度原理（O / Ω / Θ 進階）'}
        </span>
        <span className="font-mono text-[10px]">{open ? '▲' : '▼'}</span>
      </button>
      {open ? <div className="border-t border-zinc-200/80 p-3 dark:border-zinc-800">{children}</div> : null}
    </div>
  );
}
