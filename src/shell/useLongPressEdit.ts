import { useCallback, useEffect, useRef, useState } from 'react';

const LONG_PRESS_DURATION_MS = 2000;
const CANCEL_MOVE_PX = 6;

export interface LongPressState {
  /** 目前正在長按蓄力的節點 ID */
  readonly pressingId: string | null;
  /** 剛觸發完成、正在播放彈性回彈動畫的節點 ID */
  readonly poppedId: string | null;
  readonly startPress: (id: string, clientX: number, clientY: number, onTrigger: () => void) => void;
  readonly movePress: (clientX: number, clientY: number) => void;
  readonly cancelPress: () => void;
}

/**
 * 2 秒長按蓄力＋彈性回彈編輯 Hook（O(1) 時間／空間，滑鼠移開或開始拖曳立即取消）。
 */
export function useLongPressEdit(): LongPressState {
  const [pressingId, setPressingId] = useState<string | null>(null);
  const [poppedId, setPoppedId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const popTimerRef = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);

  const cancelPress = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    originRef.current = null;
    setPressingId(null);
  }, []);

  const startPress = useCallback(
    (id: string, clientX: number, clientY: number, onTrigger: () => void) => {
      cancelPress();
      originRef.current = { x: clientX, y: clientY };
      setPressingId(id);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        originRef.current = null;
        setPressingId(null);
        setPoppedId(id);
        if (popTimerRef.current !== null) {
          window.clearTimeout(popTimerRef.current);
        }
        popTimerRef.current = window.setTimeout(() => {
          setPoppedId(null);
          popTimerRef.current = null;
        }, 420);
        onTrigger();
      }, LONG_PRESS_DURATION_MS);
    },
    [cancelPress],
  );

  const movePress = useCallback(
    (clientX: number, clientY: number) => {
      const orig = originRef.current;
      if (!orig) return;
      if (Math.hypot(clientX - orig.x, clientY - orig.y) >= CANCEL_MOVE_PX) {
        cancelPress();
      }
    },
    [cancelPress],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
    };
  }, []);

  return { pressingId, poppedId, startPress, movePress, cancelPress };
}
