import { useEffect } from 'react';

export const STARLIGHT_EGG_EVENT = 'cbs:starlight-egg';
export const STARRY_WHALE_3D_EVENT = 'cbs:starry-whale-3d';
export const SUPERNOVA_FIT_ALL_EVENT = 'cbs:supernova-fit-all';
export const GLOBAL_SPEED_EVENT = 'cbs:global-speed';

export function triggerStarlightEasterEgg(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STARLIGHT_EGG_EVENT));
  }
}

export function triggerStarryWhale3D(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STARRY_WHALE_3D_EVENT));
  }
}

export function dispatchSupernovaFitAll(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SUPERNOVA_FIT_ALL_EVENT));
  }
}

export function dispatchGlobalPlaybackSpeed(speedMs: number): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<number>(GLOBAL_SPEED_EVENT, { detail: speedMs }));
  }
}

/**
 * 讓各畫布訂閱 Supernova 鯨魚飛越時的全場歸位整理事件。
 */
export function useSupernovaFitListener(onFit: () => void): void {
  useEffect(() => {
    const handler = () => onFit();
    window.addEventListener(SUPERNOVA_FIT_ALL_EVENT, handler);
    return () => window.removeEventListener(SUPERNOVA_FIT_ALL_EVENT, handler);
  }, [onFit]);
}

/**
 * 讓樹狀圖與圖論模擬器同步 Swiss 機械倍速旋鈕的播放速度。
 */
export function useGlobalSpeedSync(onSpeedChange: (speedMs: number) => void): void {
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<number>).detail;
      if (typeof detail === 'number' && Number.isFinite(detail)) {
        onSpeedChange(detail);
      }
    };
    window.addEventListener(GLOBAL_SPEED_EVENT, handler);
    return () => window.removeEventListener(GLOBAL_SPEED_EVENT, handler);
  }, [onSpeedChange]);
}
