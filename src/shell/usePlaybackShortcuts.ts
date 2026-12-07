import { useEffect } from 'react';
import { useIsActivePane } from './workspacePane';

interface UsePlaybackShortcutsOptions {
  readonly enabled?: boolean;
  readonly onTogglePlay: () => void;
  readonly onNext: () => void;
  readonly onPrev: () => void;
  readonly onReset: () => void;
  readonly onSpeedFaster?: () => void;
  readonly onSpeedSlower?: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

/**
 * 共用播放全域快捷鍵 Hook（Space 播放/暫停、ArrowLeft/Right 單步、ArrowUp/Down 調速、R 重置）。
 * 自動過濾表單輸入、修飾鍵與開啟中的對話框，避免誤觸。
 */
export function usePlaybackShortcuts({
  enabled = true,
  onTogglePlay,
  onNext,
  onPrev,
  onReset,
  onSpeedFaster,
  onSpeedSlower,
}: UsePlaybackShortcutsOptions): void {
  const isActivePane = useIsActivePane();

  useEffect(() => {
    if (!enabled || !isActivePane) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (isEditableTarget(event.target)) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        onTogglePlay();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        onNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        onPrev();
      } else if (event.key === 'ArrowUp' && onSpeedFaster) {
        event.preventDefault();
        onSpeedFaster();
      } else if (event.key === 'ArrowDown' && onSpeedSlower) {
        event.preventDefault();
        onSpeedSlower();
      } else if (event.key === 'r' || event.key === 'R') {
        event.preventDefault();
        onReset();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, isActivePane, onTogglePlay, onNext, onPrev, onReset, onSpeedFaster, onSpeedSlower]);
}
