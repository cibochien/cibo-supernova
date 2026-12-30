import { useState } from 'react';
import type { BinaryTreeBridge, BinaryTreeRelationType } from '../../logic/sandbox/types';

interface BinaryTreeBridgeBannerProps {
  readonly bridge: BinaryTreeBridge;
  readonly isEn: boolean;
}

const BADGE_STYLE: Readonly<Record<BinaryTreeRelationType, string>> = {
  'core-binary-tree':
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200',
  'storage-representation':
    'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-200',
  'multiway-extension':
    'border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-800/70 dark:bg-violet-950/60 dark:text-violet-200',
};

/**
 * 緊湊單行／可摺疊「二元樹概念橋接橫幅」。
 * 預設僅佔單行高度，避免壓縮非 4K 螢幕下的沙盒視圖空間。
 */
export function BinaryTreeBridgeBanner({ bridge, isEn }: BinaryTreeBridgeBannerProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="cbs-skin-toolbar border-b border-zinc-200/80 bg-zinc-50/90 px-5 py-2 dark:border-zinc-800 dark:bg-zinc-900/70">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${BADGE_STYLE[bridge.relationType]}`}
          >
            {isEn ? bridge.badgeLabelEn : bridge.badgeLabel}
          </span>
          <p className="truncate text-xs font-medium text-zinc-700 dark:text-zinc-200">
            {isEn ? bridge.oneLineHookEn : bridge.oneLineHook}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="shrink-0 rounded-md border border-zinc-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
        >
          {expanded
            ? isEn
              ? 'Hide mapping ▲'
              : '收合對應規則 ▲'
            : isEn
              ? 'Mapping rule ▼'
              : '結構對應 ▼'}
        </button>
      </div>
      {expanded ? (
        <p className="mt-1.5 rounded-lg border border-zinc-200/80 bg-white/90 px-3 py-1.5 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
          {isEn ? bridge.mappingRuleEn : bridge.mappingRule}
        </p>
      ) : null}
    </div>
  );
}
