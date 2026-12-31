import { Suspense, type MutableRefObject, type PointerEvent as ReactPointerEvent } from 'react';
import type { ShellMessages } from '../i18n';
import { PaneEmptyPicker } from '../PaneEmptyPicker';
import type { ToolDefinition } from '../types';
import {
  WorkspacePaneProvider,
  type SyncPlaybackSignal,
  type WorkspaceLayoutCount,
  type WorkspacePaneId,
} from '../workspacePane';
import { GridPaneCell, SplitDivider } from './GridPaneCell';

interface WorkspacePaneGridProps {
  readonly layoutCount: WorkspaceLayoutCount;
  readonly cleanPreview: boolean;
  readonly locale: 'zh-TW' | 'en';
  readonly effectiveActivePane: WorkspacePaneId;
  readonly maximizedPane: WorkspacePaneId | null;
  readonly minimizedPanes: ReadonlySet<WorkspacePaneId>;
  readonly panePresets: Record<WorkspacePaneId, string | null>;
  readonly syncPlaybackEnabled: boolean;
  readonly syncPlaybackSignal: SyncPlaybackSignal | null;
  readonly sharedToolbarHost: HTMLDivElement | null;
  readonly setSharedToolbarHost: (el: HTMLDivElement | null) => void;
  readonly splitRatio: number;
  readonly setSplitRatio: (ratio: number) => void;
  readonly rowRatio: number;
  readonly setRowRatio: (ratio: number) => void;
  readonly isResizingSplit: boolean;
  readonly isResizingRow: boolean;
  readonly splitContainerRef: MutableRefObject<HTMLDivElement | null>;
  readonly gridContainerRef: MutableRefObject<HTMLDivElement | null>;
  readonly onSplitDown: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onSplitMove: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onSplitUp: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onRowDown: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onRowMove: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly onRowUp: (e: ReactPointerEvent<HTMLDivElement>) => void;
  readonly getToolByPane: (paneId: WorkspacePaneId) => ToolDefinition | undefined;
  readonly setActivePane: (paneId: WorkspacePaneId) => void;
  readonly setToolForPane: (paneId: WorkspacePaneId, toolId: string, preset?: string) => void;
  readonly t: ShellMessages;
}

export function WorkspacePaneGrid(props: WorkspacePaneGridProps) {
  const {
    layoutCount,
    cleanPreview,
    locale,
    effectiveActivePane,
    maximizedPane,
    minimizedPanes,
    panePresets,
    syncPlaybackEnabled,
    syncPlaybackSignal,
    sharedToolbarHost,
    setSharedToolbarHost,
    splitRatio,
    setSplitRatio,
    rowRatio,
    setRowRatio,
    isResizingSplit,
    isResizingRow,
    splitContainerRef,
    gridContainerRef,
    onSplitDown,
    onSplitMove,
    onSplitUp,
    onRowDown,
    onRowMove,
    onRowUp,
    getToolByPane,
    setActivePane,
    setToolForPane,
    t,
  } = props;

  const LeftComponent = getToolByPane('pane-1')?.component;
  const RightComponent = getToolByPane('pane-2')?.component;
  const activeSyncSignal = syncPlaybackEnabled ? syncPlaybackSignal : null;

  const renderCell = (paneId: WorkspacePaneId, idx: number, showLegend: boolean) => (
    <GridPaneCell
      paneId={paneId}
      idx={idx}
      showLegend={showLegend}
      isCurrent={effectiveActivePane === paneId}
      paneTool={getToolByPane(paneId)}
      locale={locale}
      layoutCount={layoutCount}
      cleanPreview={cleanPreview}
      sharedToolbarHost={sharedToolbarHost}
      activeSyncSignal={activeSyncSignal}
      initialPreset={panePresets[paneId]}
      onActivate={setActivePane}
      onSelectTool={setToolForPane}
    />
  );

  const rightTopPaneId: WorkspacePaneId = 'pane-2';
  const rightBottomPaneId: WorkspacePaneId = layoutCount === 3 ? 'pane-3' : 'pane-4';
  const rightBottomIdx = layoutCount === 3 ? 2 : 3;

  return (
    <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
      {layoutCount >= 3 && !cleanPreview ? (
        <div ref={setSharedToolbarHost} className="shrink-0" />
      ) : null}

      {layoutCount === 2 ? (
        <div
          ref={splitContainerRef}
          className={`flex min-h-0 flex-1 flex-row overflow-hidden ${
            isResizingSplit ? 'select-none cursor-col-resize' : ''
          }`}
        >
          <section
            data-export-pane="pane-1"
            onPointerDownCapture={() => setActivePane('pane-1')}
            style={{
              flexBasis:
                maximizedPane === 'pane-1' || minimizedPanes.has('pane-2')
                  ? '100%'
                  : `${(splitRatio * 100).toFixed(2)}%`,
            }}
            className={`relative flex min-w-0 shrink-0 grow-0 flex-col overflow-hidden ${
              maximizedPane === 'pane-2' || minimizedPanes.has('pane-1') ? 'hidden' : ''
            }`}
          >
            <div
              className={`h-0.5 shrink-0 transition-colors ${
                effectiveActivePane === 'pane-1' ? 'bg-indigo-500/80' : 'bg-transparent'
              }`}
            />
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <WorkspacePaneProvider
                paneId="pane-1"
                isActive={effectiveActivePane === 'pane-1'}
                isSplitView
                layoutCount={2}
                cleanPreview={cleanPreview}
                syncPlaybackSignal={activeSyncSignal}
              >
                {LeftComponent ? (
                  <Suspense
                    fallback={
                      <div className="flex h-full min-h-0 flex-1 items-center justify-center bg-slate-50/60 text-xs font-medium text-slate-400 dark:bg-slate-950/60 dark:text-slate-500">
                        {locale === 'en' ? 'Loading tool…' : '載入工具中…'}
                      </div>
                    }
                  >
                    <LeftComponent />
                  </Suspense>
                ) : (
                  <div className="flex flex-1 items-center justify-center p-8 text-slate-500">
                    {t.emptyWorkspace}
                  </div>
                )}
              </WorkspacePaneProvider>
            </div>
          </section>

          {!maximizedPane && minimizedPanes.size === 0 ? (
            <SplitDivider
              orientation="vertical"
              ariaLabel={t.splitResizeAriaLabel}
              isResizing={isResizingSplit}
              onDown={onSplitDown}
              onMove={onSplitMove}
              onUp={onSplitUp}
              onReset={() => setSplitRatio(0.5)}
            />
          ) : null}

          <section
            data-export-pane="pane-2"
            onPointerDownCapture={() => setActivePane('pane-2')}
            style={{
              flexBasis:
                maximizedPane === 'pane-2' || minimizedPanes.has('pane-1')
                  ? '100%'
                  : `${((1 - splitRatio) * 100).toFixed(2)}%`,
            }}
            className={`relative flex min-w-0 shrink-0 grow-0 flex-col overflow-hidden ${
              maximizedPane === 'pane-1' || minimizedPanes.has('pane-2') ? 'hidden' : ''
            }`}
          >
            <div
              className={`h-0.5 shrink-0 transition-colors ${
                effectiveActivePane === 'pane-2' ? 'bg-indigo-500/80' : 'bg-transparent'
              }`}
            />
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <WorkspacePaneProvider
                paneId="pane-2"
                isActive={effectiveActivePane === 'pane-2'}
                isSplitView
                layoutCount={2}
                cleanPreview={cleanPreview}
                showCornerLegend={false}
                syncPlaybackSignal={activeSyncSignal}
                initialPreset={panePresets['pane-2']}
              >
                {RightComponent ? (
                  <Suspense
                    fallback={
                      <div className="flex h-full min-h-0 flex-1 items-center justify-center bg-slate-50/60 text-xs font-medium text-slate-400 dark:bg-slate-950/60 dark:text-slate-500">
                        {locale === 'en' ? 'Loading tool…' : '載入工具中…'}
                      </div>
                    }
                  >
                    <RightComponent />
                  </Suspense>
                ) : (
                  <PaneEmptyPicker
                    locale={locale}
                    paneNumber={2}
                    onSelect={(toolId, preset) => setToolForPane('pane-2', toolId, preset)}
                  />
                )}
              </WorkspacePaneProvider>
            </div>
          </section>
        </div>
      ) : layoutCount >= 3 ? (
        <div
          ref={(el) => {
            splitContainerRef.current = el;
            gridContainerRef.current = el;
          }}
          className={`flex min-h-0 flex-1 flex-row overflow-hidden ${
            isResizingSplit
              ? 'select-none cursor-col-resize'
              : isResizingRow
                ? 'select-none cursor-row-resize'
                : ''
          }`}
        >
          <div
            style={{
              flexBasis:
                maximizedPane === 'pane-1' ||
                maximizedPane === 'pane-3' ||
                (minimizedPanes.has('pane-2') &&
                  minimizedPanes.has(layoutCount === 3 ? 'pane-3' : 'pane-4'))
                  ? '100%'
                  : `${(splitRatio * 100).toFixed(2)}%`,
            }}
            className={`flex min-h-0 min-w-0 shrink-0 grow-0 flex-col overflow-hidden ${
              maximizedPane === 'pane-2' ||
              maximizedPane === 'pane-4' ||
              (layoutCount === 3 && (maximizedPane === 'pane-3' || minimizedPanes.has('pane-1'))) ||
              (layoutCount === 4 && minimizedPanes.has('pane-1') && minimizedPanes.has('pane-3'))
                ? 'hidden'
                : ''
            }`}
          >
            {layoutCount === 3 ? (
              renderCell('pane-1', 0, true)
            ) : (
              <>
                <div
                  style={{
                    flexBasis:
                      maximizedPane === 'pane-1' || minimizedPanes.has('pane-3')
                        ? '100%'
                        : `${(rowRatio * 100).toFixed(2)}%`,
                  }}
                  className={`flex min-h-0 shrink-0 grow-0 flex-col overflow-hidden ${
                    maximizedPane === 'pane-3' || minimizedPanes.has('pane-1') ? 'hidden' : ''
                  }`}
                >
                  {renderCell('pane-1', 0, false)}
                </div>
                <SplitDivider
                  orientation="horizontal"
                  isResizing={isResizingRow}
                  onDown={onRowDown}
                  onMove={onRowMove}
                  onUp={onRowUp}
                  onReset={() => setRowRatio(0.5)}
                />
                <div
                  style={{
                    flexBasis:
                      maximizedPane === 'pane-3' || minimizedPanes.has('pane-1')
                        ? '100%'
                        : `${((1 - rowRatio) * 100).toFixed(2)}%`,
                  }}
                  className={`flex min-h-0 shrink-0 grow-0 flex-col overflow-hidden ${
                    maximizedPane === 'pane-1' || minimizedPanes.has('pane-3') ? 'hidden' : ''
                  }`}
                >
                  {renderCell('pane-3', 2, true)}
                </div>
              </>
            )}
          </div>

          <SplitDivider
            orientation="vertical"
            ariaLabel={t.splitResizeAriaLabel}
            isResizing={isResizingSplit}
            onDown={onSplitDown}
            onMove={onSplitMove}
            onUp={onSplitUp}
            onReset={() => setSplitRatio(0.5)}
          />

          <div
            style={{
              flexBasis:
                maximizedPane === 'pane-2' ||
                maximizedPane === 'pane-4' ||
                (layoutCount === 3 && (maximizedPane === 'pane-3' || minimizedPanes.has('pane-1'))) ||
                (layoutCount === 4 && minimizedPanes.has('pane-1') && minimizedPanes.has('pane-3'))
                  ? '100%'
                  : `${((1 - splitRatio) * 100).toFixed(2)}%`,
            }}
            className={`flex min-h-0 min-w-0 shrink-0 grow-0 flex-col overflow-hidden ${
              maximizedPane === 'pane-1' ||
              (layoutCount === 4 && maximizedPane === 'pane-3') ||
              (minimizedPanes.has('pane-2') &&
                minimizedPanes.has(layoutCount === 3 ? 'pane-3' : 'pane-4'))
                ? 'hidden'
                : ''
            }`}
          >
            <div
              style={{
                flexBasis:
                  maximizedPane === rightTopPaneId || minimizedPanes.has(rightBottomPaneId)
                    ? '100%'
                    : `${(rowRatio * 100).toFixed(2)}%`,
              }}
              className={`flex min-h-0 shrink-0 grow-0 flex-col overflow-hidden ${
                maximizedPane === rightBottomPaneId || minimizedPanes.has(rightTopPaneId)
                  ? 'hidden'
                  : ''
              }`}
            >
              {renderCell(rightTopPaneId, 1, false)}
            </div>
            <SplitDivider
              orientation="horizontal"
              isResizing={isResizingRow}
              onDown={onRowDown}
              onMove={onRowMove}
              onUp={onRowUp}
              onReset={() => setRowRatio(0.5)}
            />
            <div
              style={{
                flexBasis:
                  maximizedPane === rightBottomPaneId || minimizedPanes.has(rightTopPaneId)
                    ? '100%'
                    : `${((1 - rowRatio) * 100).toFixed(2)}%`,
              }}
              className={`flex min-h-0 shrink-0 grow-0 flex-col overflow-hidden ${
                maximizedPane === rightTopPaneId || minimizedPanes.has(rightBottomPaneId)
                  ? 'hidden'
                  : ''
              }`}
            >
              {renderCell(rightBottomPaneId, rightBottomIdx, false)}
            </div>
          </div>
        </div>
      ) : (
        <div data-export-pane="pane-1" className="flex min-h-0 w-full min-w-0 max-w-full flex-1 flex-col overflow-hidden">
          <WorkspacePaneProvider
            paneId="pane-1"
            isActive
            isSplitView={false}
            layoutCount={1}
            cleanPreview={cleanPreview}
          >
            {LeftComponent ? (
              <Suspense
                fallback={
                  <div className="flex h-full min-h-0 flex-1 items-center justify-center bg-slate-50/60 text-xs font-medium text-slate-400 dark:bg-slate-950/60 dark:text-slate-500">
                    {locale === 'en' ? 'Loading tool…' : '載入工具中…'}
                  </div>
                }
              >
                <LeftComponent />
              </Suspense>
            ) : (
              <div className="flex flex-1 items-center justify-center p-8 text-slate-500">
                {t.emptyWorkspace}
              </div>
            )}
          </WorkspacePaneProvider>
        </div>
      )}
    </main>
  );
}
