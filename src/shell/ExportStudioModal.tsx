import { useEffect, useState } from 'react';
import { exportSimpleSvg } from './exportSimpleSvg';
import { usePreferences } from './preferences';
import { playSoftSnap, playStepTone } from './sound';
import type { WorkspacePaneId } from './workspacePane';

export interface ExportPaneEntry {
  readonly paneId: WorkspacePaneId;
  readonly index: number;
  readonly toolId: string | null;
  readonly toolName: string | null;
  readonly isActive: boolean;
}

interface ExportStudioModalProps {
  readonly open: boolean;
  readonly panes: readonly ExportPaneEntry[];
  readonly onClose: () => void;
}

export function ExportStudioModal({ open, panes, onClose }: ExportStudioModalProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [format, setFormat] = useState<'png' | 'svg'>('png');
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<WorkspacePaneId>>(
    () => new Set(panes.filter((p) => p.toolId !== null).map((p) => p.paneId)),
  );
  const [exporting, setExporting] = useState<boolean>(false);
  const [resultLines, setResultLines] = useState<readonly string[]>([]);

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

  const exportablePanes = panes.filter((p) => p.toolId !== null);

  const togglePane = (paneId: WorkspacePaneId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(paneId)) {
        next.delete(paneId);
      } else {
        next.add(paneId);
      }
      return next;
    });
  };

  const handleExport = async () => {
    const targets = panes.filter((p) => selectedIds.has(p.paneId) && p.toolId !== null);
    if (targets.length === 0 || exporting) return;
    setExporting(true);
    setResultLines([]);
    const logs: string[] = [];

    for (const pane of targets) {
      const svgEl = document.querySelector<SVGSVGElement>(
        `[data-export-pane="${pane.paneId}"] svg[data-export-canvas="true"]`,
      );
      const baseName = `cibo-supernova-view${pane.index}-${pane.toolId ?? 'canvas'}`;
      const res = await exportSimpleSvg(svgEl, format, baseName, 800, 480, locale);
      logs.push(
        `${isEn ? `View ${pane.index}` : `圖 ${pane.index}`}：${res.ok ? '✓ ' : '✕ '}${res.message}`,
      );
    }

    setResultLines(logs);
    setExporting(false);
    playStepTone('found', 0, 0.55);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Export & Download' : '匯出與下載'}
      onClick={onClose}
      className="cbs-modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="cbs-modal-sheet-enter flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
      >
        {/* 最大標題：匯出與下載 */}
        <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Export Studio
            </p>
            <h2 className="mt-0.5 text-base font-extrabold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Export & Download' : '匯出與下載'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 font-mono text-xs font-semibold text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            ESC
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          {/* 第二大標題（一）：選擇要匯出的頁面 */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {isEn ? 'Select Views to Export' : '選擇要匯出的頁面'}
                </h3>
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  {selectedIds.size}/{exportablePanes.length}
                </span>
              </div>
              {exportablePanes.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    playSoftSnap(0.7);
                    if (selectedIds.size === exportablePanes.length) {
                      setSelectedIds(new Set());
                    } else {
                      setSelectedIds(new Set(exportablePanes.map((p) => p.paneId)));
                    }
                  }}
                  className="text-[11px] font-semibold text-zinc-500 underline-offset-2 hover:text-zinc-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  {selectedIds.size === exportablePanes.length
                    ? isEn
                      ? 'Clear All'
                      : '全部取消'
                    : isEn
                      ? 'Select All'
                      : '全選'}
                </button>
              ) : null}
            </div>

            <div className="space-y-1.5">
              {panes.map((pane) => {
                const disabled = pane.toolId === null;
                const checked = selectedIds.has(pane.paneId);
                return (
                  <label
                    key={pane.paneId}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-xs transition ${
                      disabled
                        ? 'cursor-not-allowed border-dashed border-zinc-200 bg-zinc-50/50 opacity-50 dark:border-zinc-800 dark:bg-zinc-900/30'
                        : checked
                          ? 'border-zinc-900 bg-zinc-50 dark:border-zinc-200 dark:bg-zinc-900'
                          : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        disabled={disabled}
                        checked={checked}
                        onChange={() => togglePane(pane.paneId)}
                        className="h-3.5 w-3.5 rounded accent-zinc-900 dark:accent-zinc-100"
                      />
                      <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                        {isEn ? `View ${pane.index}` : `圖 ${pane.index}`}
                      </span>
                      <span className="text-zinc-600 dark:text-zinc-300">
                        {pane.toolName ?? (isEn ? 'Empty pane' : '尚未選擇工具')}
                      </span>
                    </span>
                    {pane.isActive ? (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                        {isEn ? 'ACTIVE' : '目前焦點'}
                      </span>
                    ) : null}
                  </label>
                );
              })}
            </div>
          </section>

          {/* 選擇格式（滑動膠囊，位於選擇頁面下方） */}
          <div className="flex items-center justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/60 px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/40">
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {isEn ? 'Format' : '匯出格式'}
            </span>
            <div
              data-sound-layer="tab"
              className="relative inline-grid grid-cols-2 rounded-lg bg-zinc-200/80 p-0.5 dark:bg-zinc-800"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0.5 left-0.5 top-0.5 w-[calc((100%-4px)/2)] rounded-md bg-white shadow-xs dark:bg-zinc-700"
                style={{
                  transform: `translateX(${format === 'png' ? 0 : 100}%)`,
                  transition: 'transform 300ms var(--ease-spring)',
                }}
              />
              <button
                type="button"
                onClick={() => setFormat('png')}
                className={`relative z-10 px-3 py-1 font-mono text-xs font-bold transition-colors ${
                  format === 'png'
                    ? 'text-zinc-950 dark:text-white'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                PNG
              </button>
              <button
                type="button"
                onClick={() => setFormat('svg')}
                className={`relative z-10 px-3 py-1 font-mono text-xs font-bold transition-colors ${
                  format === 'svg'
                    ? 'text-zinc-950 dark:text-white'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                SVG
              </button>
            </div>
          </div>

          {/* 匯出結果回饋 */}
          {resultLines.length > 0 ? (
            <div className="space-y-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-[11px] text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
              {resultLines.map((line) => (
                <div key={line} className="truncate font-mono">
                  {line}
                </div>
              ))}
            </div>
          ) : null}

          {/* 匯出執行鍵 */}
          <button
            type="button"
            disabled={selectedIds.size === 0 || exporting}
            onClick={() => void handleExport()}
            className="btn-craft-sheen w-full rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-bold text-white shadow-md transition disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-950"
          >
            {exporting
              ? isEn
                ? 'Exporting…'
                : '正在匯出…'
              : isEn
                ? `Export ${selectedIds.size} ${format.toUpperCase()} File${selectedIds.size > 1 ? 's' : ''}`
                : `匯出所選 ${selectedIds.size} 張 ${format.toUpperCase()}`}
          </button>

          {/* 第二大標題（二）：下載中心 */}
          <section className="space-y-2 border-t border-zinc-200/80 pt-3.5 dark:border-zinc-800">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {isEn ? 'Download Center' : '下載中心'}
            </h3>
            <button
              type="button"
              onClick={() => {
                onClose();
                window.dispatchEvent(new CustomEvent('cbs:open-install-center'));
              }}
              className="btn-craft-sheen flex w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-900 shadow-xs transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M7 2v7.2M4.2 6.5 7 9.3l2.8-2.8M2.5 11.8h9" />
              </svg>
              <span>{isEn ? 'Install App (Desktop / Mobile & More)' : '下載安裝版（電腦 / 手機...等）'}</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
