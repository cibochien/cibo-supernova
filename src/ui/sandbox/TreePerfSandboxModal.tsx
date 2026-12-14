import { useEffect, useState } from 'react';
import { getSandboxEntry, SANDBOX_REGISTRY } from '../../logic/sandbox/registry';
import type { SandboxModuleId } from '../../logic/sandbox/types';
import { usePreferences } from '../../shell/preferences';
import { AutocompleteSimView } from './AutocompleteSimView';
import { BinaryTreeBridgeBanner } from './BinaryTreeBridgeBanner';
import { CompareStorageView } from './CompareStorageView';
import { CompareStructuresView } from './CompareStructuresView';
import { HuffmanSimView } from './HuffmanSimView';
import { LeaderboardSimView } from './LeaderboardSimView';

interface TreePerfSandboxModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onBackToSettings?: () => void;
}

/**
 * 開發人員選項隔離沙盒：樹狀結構效能對比與模擬沙盒（Phase 1）。
 * 嚴格隔離於主畫布狀態之外，不讀寫主樹或圖論資料。
 */
export function TreePerfSandboxModal({
  open,
  onClose,
  onBackToSettings,
}: TreePerfSandboxModalProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [activeId, setActiveId] = useState<SandboxModuleId>('compare-structures');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const activeEntry = getSandboxEntry(activeId) ?? SANDBOX_REGISTRY[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Tree Performance & Simulation Sandbox' : '樹狀結構效能對比與模擬沙盒'}
      onClick={onClose}
      className="cbs-modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="cbs-modal-sheet-enter liquid-glass flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-200/80 shadow-2xl dark:border-zinc-800/80"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-600 dark:text-amber-400">
              Developer Sandbox · Phase 1 &amp; 2 · Isolated
            </p>
            <h2 className="mt-0.5 text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Tree Performance & Storage Sandbox' : '樹狀結構效能對比與模擬沙盒'}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {onBackToSettings ? (
              <button
                type="button"
                onClick={onBackToSettings}
                className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {isEn ? '← Settings' : '← 返回設定'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              {isEn ? 'Close' : '關閉'}
            </button>
          </div>
        </div>

        {/* 模組註冊表分頁列（Phase 1 啟用 + Phase 2 預留插槽） */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-200/80 bg-zinc-50/70 px-5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/50">
          {SANDBOX_REGISTRY.map((entry) => {
            const isCurrent = entry.id === activeId;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setActiveId(entry.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  isCurrent
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                    : entry.ready
                      ? 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200'
                      : 'border-dashed border-zinc-300 bg-transparent text-zinc-400 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-500'
                }`}
              >
                <span>{isEn ? entry.titleEn : entry.titleZh}</span>
                {!entry.ready ? (
                  <span className="rounded bg-zinc-200/80 px-1 py-0.5 font-mono text-[9px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                    P2
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* 二元樹概念橋接橫幅（緊湊單行＋可摺疊結構對應規則） */}
        {activeEntry ? (
          <BinaryTreeBridgeBanner
            key={activeEntry.id}
            bridge={activeEntry.binaryTreeBridge}
            isEn={isEn}
          />
        ) : null}

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {activeId === 'compare-structures' ? (
            <CompareStructuresView isEn={isEn} />
          ) : activeId === 'compare-storage' ? (
            <CompareStorageView isEn={isEn} />
          ) : activeId === 'sim-autocomplete' ? (
            <AutocompleteSimView isEn={isEn} />
          ) : activeId === 'sim-huffman' ? (
            <HuffmanSimView isEn={isEn} />
          ) : (
            <LeaderboardSimView isEn={isEn} />
          )}
        </div>
      </div>
    </div>
  );
}
