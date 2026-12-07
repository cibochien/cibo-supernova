import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';
import { createPortal } from 'react-dom';

export type WorkspacePaneId = 'pane-1' | 'pane-2' | 'pane-3' | 'pane-4';
export type WorkspaceLayoutCount = 1 | 2 | 3 | 4;

export interface SyncPlaybackSignal {
  readonly seq: number;
  readonly action: 'play' | 'pause' | 'reset';
}

export interface WorkspacePaneContextValue {
  readonly paneId: WorkspacePaneId;
  readonly isActive: boolean;
  readonly isSplitView: boolean;
  readonly layoutCount: WorkspaceLayoutCount;
  readonly cleanPreview: boolean;
  /** 多圖模式時只在畫面左下角那一格顯示圖例提示，避免重複擁擠 */
  readonly showCornerLegend: boolean;
  /** 3/4 圖模式時由外層提供的單一共用控制列 DOM 槽位；1/2 圖為 null */
  readonly sharedToolbarHost: HTMLDivElement | null;
  /** 多圖勾選「同步播放」時的廣播訊號 */
  readonly syncPlaybackSignal: SyncPlaybackSignal | null;
  /** 由新視窗大卡片選擇器帶入的初始細項模式 */
  readonly initialPreset: string | null;
}

const DEFAULT_PANE_CONTEXT: WorkspacePaneContextValue = {
  paneId: 'pane-1',
  isActive: true,
  isSplitView: false,
  layoutCount: 1,
  cleanPreview: false,
  showCornerLegend: true,
  sharedToolbarHost: null,
  syncPlaybackSignal: null,
  initialPreset: null,
};

const WorkspacePaneContext = createContext<WorkspacePaneContextValue>(DEFAULT_PANE_CONTEXT);

interface WorkspacePaneProviderProps {
  readonly paneId: WorkspacePaneId;
  readonly isActive: boolean;
  readonly isSplitView: boolean;
  readonly layoutCount?: WorkspaceLayoutCount;
  readonly cleanPreview?: boolean;
  readonly showCornerLegend?: boolean;
  readonly sharedToolbarHost?: HTMLDivElement | null;
  readonly syncPlaybackSignal?: SyncPlaybackSignal | null;
  readonly initialPreset?: string | null;
  readonly children: ReactNode;
}

export function WorkspacePaneProvider({
  paneId,
  isActive,
  isSplitView,
  layoutCount = isSplitView ? 2 : 1,
  cleanPreview = false,
  showCornerLegend = true,
  sharedToolbarHost = null,
  syncPlaybackSignal = null,
  initialPreset = null,
  children,
}: WorkspacePaneProviderProps) {
  return (
    <WorkspacePaneContext.Provider
      value={{
        paneId,
        isActive,
        isSplitView,
        layoutCount,
        cleanPreview,
        showCornerLegend,
        sharedToolbarHost,
        syncPlaybackSignal,
        initialPreset,
      }}
    >
      {children}
    </WorkspacePaneContext.Provider>
  );
}

export function useWorkspacePane(): WorkspacePaneContextValue {
  return useContext(WorkspacePaneContext);
}

export function useIsActivePane(): boolean {
  return useContext(WorkspacePaneContext).isActive;
}

/**
 * 1/2 圖模式時原地渲染工具控制列；3/4 圖模式時僅由焦點視窗透過 Portal 投射到最上方單一共用 Bar 槽位。
 */
export function PaneToolbarSlot({ children }: { readonly children: ReactNode }) {
  const { isActive, layoutCount, cleanPreview, sharedToolbarHost } = useWorkspacePane();
  if (cleanPreview) {
    return null;
  }
  if (layoutCount >= 3) {
    if (!isActive || !sharedToolbarHost) {
      return null;
    }
    return createPortal(children, sharedToolbarHost);
  }
  return <>{children}</>;
}
