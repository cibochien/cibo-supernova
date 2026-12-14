import { useCallback, useEffect, useRef, useState } from 'react';
import { playDangerThud } from './sound';

export interface HoldToClearButtonProps {
  readonly onConfirm: () => void;
  readonly isEn: boolean;
  readonly disabled?: boolean;
  readonly label?: string;
  readonly holdingLabel?: string;
  readonly title?: string;
  readonly durationMs?: number;
  readonly variant?: 'default' | 'pill';
  readonly className?: string;
}

/**
 * 全工具箱共用的長按防誤觸清空按鈕（預設長按 780ms 觸發）。
 * 收斂於 src/shell/ 以確保樹狀圖、自由一般樹與圖論模擬器行為與手感 100% 同步。
 */
export function HoldToClearButton({
  onConfirm,
  isEn,
  disabled = false,
  label,
  holdingLabel,
  title,
  durationMs = 780,
  variant = 'default',
  className,
}: HoldToClearButtonProps) {
  const [isHolding, setIsHolding] = useState(false);
  const timerRef = useRef<number | null>(null);

  const cancelHold = useCallback(() => {
    setIsHolding(false);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => cancelHold, [cancelHold]);

  const defaultClass =
    variant === 'pill'
      ? 'relative overflow-hidden rounded-full border border-rose-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 shadow-sm select-none disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-800 dark:bg-zinc-900 dark:text-rose-300'
      : 'relative overflow-hidden rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 select-none disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-800 dark:bg-zinc-900 dark:text-rose-300';

  const resolvedLabel = label ?? (isEn ? 'Hold Clear' : '長按清空');
  const resolvedHoldingLabel =
    holdingLabel ??
    (variant === 'pill' ? (isEn ? 'Hold…' : '按住…') : isEn ? 'Hold…' : '按住確認…');
  const resolvedTitle =
    title ?? (isEn ? 'Hold 0.8s to clear canvas safely' : '長按 0.8 秒安全清空畫布（防止誤觸）');

  return (
    <button
      type="button"
      data-skip-ui-click="true"
      disabled={disabled}
      title={resolvedTitle}
      onPointerDown={() => {
        if (disabled) return;
        setIsHolding(true);
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          setIsHolding(false);
          timerRef.current = null;
          playDangerThud(0.8);
          onConfirm();
        }, durationMs);
      }}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      className={className ?? defaultClass}
    >
      <span
        aria-hidden="true"
        className="btn-hold-fill pointer-events-none absolute inset-0 bg-rose-600/90"
        style={{
          transform: isHolding ? 'scaleX(1)' : 'scaleX(0)',
          transitionDuration: isHolding ? `${durationMs}ms` : '160ms',
        }}
      />
      <span className={`relative z-10 transition-colors ${isHolding ? 'text-white' : ''}`}>
        {isHolding ? resolvedHoldingLabel : resolvedLabel}
      </span>
    </button>
  );
}
