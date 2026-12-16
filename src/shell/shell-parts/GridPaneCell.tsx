import { Suspense, type PointerEvent as ReactPointerEvent } from 'react';
import { TOOL_NAME_EN } from '../i18n';
import { PaneEmptyPicker } from '../PaneEmptyPicker';
import type { ToolDefinition } from '../types';
import {
  WorkspacePaneProvider,
  type SyncPlaybackSignal,
  type WorkspaceLayoutCount,
  type WorkspacePaneId,
} from '../workspacePane';

export function SplitDivider({
  orientation,
  ariaLabel,
  isResizing,
  onDown,
  onMove,
  onUp,
  onReset,
}: {
  readonly orientation: 'vertical' | 'horizontal';
  readonly ariaLabel?: string;
  readonly isResizing: boolean;
  readonly onDown: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onMove: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onUp: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onReset: () => void;
}) {
  const isVertical = orientation === 'vertical';
  return (
    <div
      role="separator"
      aria-orientation={orientation}
      aria-label={ariaLabel}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onDoubleClick={onReset}
      className={`group relative z-20 flex shrink-0 items-center justify-center bg-transparent transition-colors hover:bg-indigo-500/10 ${
        isVertical ? 'w-2 cursor-col-resize' : 'h-2 cursor-row-resize'
      }`}
    >
      <div
        className={`transition-colors ${isVertical ? 'h-full w-px' : 'h-px w-full'} ${
          isResizing
            ? 'bg-indigo-500/80'
            : 'bg-slate-200/80 group-hover:bg-indigo-400/70 dark:bg-slate-700/70'
        }`}
      />
      <div
        className={`pointer-events-none absolute rounded-full transition-opacity ${
          isVertical ? 'h-8 w-1' : 'h-1 w-8'
        } ${
          isResizing
            ? 'bg-indigo-500 opacity-100'
            : 'bg-indigo-400/80 opacity-0 group-hover:opacity-100'
        }`}
      />
    </div>
  );
}

interface GridPaneCellProps {
  readonly paneId: WorkspacePaneId;
  readonly idx: number;
  readonly showLegend: boolean;
  readonly isCurrent: boolean;
  readonly paneTool: ToolDefinition | undefined;
  readonly locale: 'zh-TW' | 'en';
  readonly layoutCount: WorkspaceLayoutCount;
  readonly cleanPreview: boolean;
  readonly sharedToolbarHost: HTMLDivElement | null;
  readonly activeSyncSignal: SyncPlaybackSignal | null;
  readonly initialPreset: string | null;
  readonly onActivate: (paneId: WorkspacePaneId) => void;
  readonly onSelectTool: (paneId: WorkspacePaneId, toolId: string, preset?: string) => void;
}

export function GridPaneCell({
  paneId,
  idx,
  showLegend,
  isCurrent,
  paneTool,
  locale,
  layoutCount,
  cleanPreview,
  sharedToolbarHost,
  activeSyncSignal,
  initialPreset,
  onActivate,
  onSelectTool,
}: GridPaneCellProps) {
  const PaneComponent = paneTool?.component;
  const localized = paneTool && locale === 'en' ? TOOL_NAME_EN[paneTool.id] : undefined;

  return (
    <section
      key={paneId}
      data-export-pane={paneId}
      onPointerDownCapture={() => onActivate(paneId)}
      className="cbs-pane-spring-enter relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50 dark:bg-slate-950"
    >
      {!cleanPreview ? (
        <div className="pointer-events-none absolute left-2.5 top-2 z-20 inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200">
          <span
            className={`h-2 w-2 rounded-full transition-colors ${
              isCurrent
                ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]'
                : 'bg-slate-300 dark:bg-slate-600'
            }`}
          />
          <span>{locale === 'en' ? `View ${idx + 1}` : `圖 ${idx + 1}`}</span>
          {paneTool ? (
            <>
              <span className="font-normal text-slate-400">·</span>
              <span className="font-medium text-slate-500 dark:text-slate-400">
                {localized?.name ?? paneTool.name}
              </span>
            </>
          ) : null}
        </div>
      ) : null}
      <WorkspacePaneProvider
        paneId={paneId}
        isActive={isCurrent}
        isSplitView
        layoutCount={layoutCount}
        cleanPreview={cleanPreview}
        showCornerLegend={showLegend}
        sharedToolbarHost={sharedToolbarHost}
        syncPlaybackSignal={activeSyncSignal}
        initialPreset={initialPreset}
      >
        {PaneComponent ? (
          <Suspense
            fallback={
              <div className="flex h-full min-h-0 flex-1 items-center justify-center bg-slate-50/60 text-xs font-medium text-slate-400 dark:bg-slate-950/60 dark:text-slate-500">
                {locale === 'en' ? 'Loading tool…' : '載入工具中…'}
              </div>
            }
          >
            <PaneComponent />
          </Suspense>
        ) : (
          <PaneEmptyPicker
            locale={locale}
            paneNumber={idx + 1}
            onSelect={(toolId, preset) => onSelectTool(paneId, toolId, preset)}
          />
        )}
      </WorkspacePaneProvider>
    </section>
  );
}
