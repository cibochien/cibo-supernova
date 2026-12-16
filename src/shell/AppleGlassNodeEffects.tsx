import type { CSSProperties, PointerEvent } from 'react';
import { usePreferences } from './preferences';

const magneticRafMap = new WeakMap<HTMLDivElement, number>();

function isLitePerfMode(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.perfMode === 'lite';
}

function handleMagneticMove(e: PointerEvent<HTMLDivElement>) {
  if (isLitePerfMode()) return;
  const target = e.currentTarget;
  const clientX = e.clientX;
  const clientY = e.clientY;
  const prevRaf = magneticRafMap.get(target);
  if (prevRaf !== undefined) {
    window.cancelAnimationFrame(prevRaf);
  }
  const rafId = window.requestAnimationFrame(() => {
    magneticRafMap.delete(target);
    if (isLitePerfMode() || !target.isConnected) return;
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const relX = clientX - rect.left;
    const relY = clientY - rect.top;
    const mx = (relX / rect.width - 0.5) * 9;
    const my = (relY / rect.height - 0.5) * 9;
    target.style.setProperty('--lg-x', `${(relX + mx * 0.65).toFixed(1)}px`);
    target.style.setProperty('--lg-y', `${(relY + my * 0.65).toFixed(1)}px`);
    target.style.transform = `translate3d(${mx.toFixed(1)}px, ${my.toFixed(1)}px, 0)`;
  });
  magneticRafMap.set(target, rafId);
}

function resetMagnetic(e: PointerEvent<HTMLDivElement>) {
  const target = e.currentTarget;
  const prevRaf = magneticRafMap.get(target);
  if (prevRaf !== undefined) {
    window.cancelAnimationFrame(prevRaf);
    magneticRafMap.delete(target);
  }
  target.style.transform = '';
  target.style.removeProperty('--lg-x');
  target.style.removeProperty('--lg-y');
}

export interface AppleGlassNodeOrbProps {
  readonly radius?: number;
  readonly x?: number;
  readonly y?: number;
  readonly width?: number;
  readonly height?: number;
  readonly roundedClass?: string;
  readonly accentColor?: string;
  readonly tintColor?: string;
}

/**
 * Apple 主題專屬液態玻璃節點球／盒（含磁吸連動追蹤光、狀態發光邊框／染色玻璃與 iPad 放開歸位）。
 * O(1) 時間／空間，不觸發 React state 重繪。
 */
export function AppleGlassNodeOrb({
  radius = 22,
  x,
  y,
  width,
  height,
  roundedClass = 'rounded-full',
  accentColor,
  tintColor,
}: AppleGlassNodeOrbProps) {
  const boxX = x ?? -radius;
  const boxY = y ?? -radius;
  const boxW = width ?? radius * 2;
  const boxH = height ?? radius * 2;
  const isRect = width !== undefined || height !== undefined;

  const accentStyle: CSSProperties | undefined =
    accentColor || tintColor
      ? {
          ...(accentColor
            ? {
                borderColor: accentColor,
                borderWidth: '2px',
                boxShadow: `0 0 0 1px ${accentColor}38, 0 8px 20px -6px ${accentColor}48`,
              }
            : {}),
          ...(tintColor
            ? {
                background: `linear-gradient(138deg, ${tintColor}42 0%, ${tintColor}20 52%, ${tintColor}34 100%)`,
              }
            : {}),
        }
      : undefined;

  return (
    <foreignObject
      x={boxX}
      y={boxY}
      width={boxW}
      height={boxH}
      className="overflow-visible"
    >
      <div
        onPointerMove={handleMagneticMove}
        onPointerLeave={resetMagnetic}
        onPointerUp={resetMagnetic}
        onPointerCancel={resetMagnetic}
        className={`apple-glass-node ${isRect ? 'apple-glass-node-rect' : 'apple-glass-orb-enhanced relative'} h-full w-full ${roundedClass} transition-transform duration-200 ease-[var(--ease-spring)]`}
        style={accentStyle}
      >
        {!isRect ? (
          <>
            <span aria-hidden="true" className="apple-glass-orb-specular" />
            <span aria-hidden="true" className="apple-glass-orb-fresnel" />
          </>
        ) : null}
      </div>
    </foreignObject>
  );
}

export interface AppleLiquidRippleProps {
  readonly size?: number;
  readonly cx?: number;
  readonly cy?: number;
  readonly shape?: 'circle' | 'rect';
  readonly boxWidth?: number;
  readonly boxHeight?: number;
}

/**
 * Apple 主題專屬暖橘色水波紋擴散（圓形節點用有機波紋，鏈結串列方盒用圓角矩形波紋，純 CSS O(1)）。
 */
export function AppleLiquidRipple({
  size = 128,
  cx = 0,
  cy = 0,
  shape = 'circle',
  boxWidth = 96,
  boxHeight = 38,
}: AppleLiquidRippleProps) {
  if (shape === 'rect') {
    const pad = 44;
    const w = boxWidth + pad * 2;
    const h = boxHeight + pad * 2;
    return (
      <foreignObject
        x={cx - w / 2}
        y={cy - h / 2}
        width={w}
        height={h}
        className="pointer-events-none overflow-visible"
      >
        <div className="relative h-full w-full">
          <span
            aria-hidden="true"
            style={{ width: `${boxWidth}px`, height: `${boxHeight}px` }}
            className="node-liquid-ripple-rect border-2 border-amber-500/70 dark:border-amber-400/60"
          />
          <span
            aria-hidden="true"
            style={{ width: `${boxWidth}px`, height: `${boxHeight}px` }}
            className="node-liquid-ripple-rect node-liquid-ripple-rect-delay border-[1.5px] border-orange-500/55 dark:border-orange-300/45"
          />
        </div>
      </foreignObject>
    );
  }

  return (
    <foreignObject
      x={cx - size / 2}
      y={cy - size / 2}
      width={size}
      height={size}
      className="pointer-events-none overflow-visible"
    >
      <div className="relative h-full w-full">
        <span
          aria-hidden="true"
          className="node-liquid-ripple apple-liquid-ripple-vivid border-[2.6px] border-orange-600/95 dark:border-amber-400/95"
        />
        <span
          aria-hidden="true"
          className="node-liquid-ripple node-liquid-ripple-delay apple-liquid-ripple-vivid-sub border-2 border-amber-600/85 dark:border-orange-300/85"
        />
      </div>
    </foreignObject>
  );
}

export type NodeLongPressRingProps =
  | {
      readonly shape?: 'circle';
      readonly radius: number;
      readonly isAppleSkin: boolean;
      readonly isDark: boolean;
    }
  | {
      readonly shape: 'rect';
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly rx?: number;
      readonly isAppleSkin: boolean;
      readonly isDark: boolean;
    };

/**
 * 長按編輯讀秒圈：Apple 主題使用亮綠蓄力軌＋亮綠進度圈，其餘主題維持靛藍。
 */
export function NodeLongPressRing(props: NodeLongPressRingProps) {
  const { uiSkin } = usePreferences();
  const { isAppleSkin, isDark } = props;

  if (props.shape !== 'rect') {
    if (uiSkin === 'swiss') {
      return <SwissHoverGearRing radius={props.radius} reverse />;
    }
    if (uiSkin === 'geist') {
      return <GeistHoverDodecagonRing radius={props.radius} reverse />;
    }
  }

  const stroke = isAppleSkin ? (isDark ? '#4ade80' : '#16a34a') : '#6366f1';
  const trackStroke = isDark ? 'rgba(74, 222, 128, 0.24)' : 'rgba(22, 163, 74, 0.2)';

  if (props.shape === 'rect') {
    const rx = props.rx ?? 9;
    return (
      <>
        {isAppleSkin ? (
          <rect
            x={props.x}
            y={props.y}
            width={props.width}
            height={props.height}
            rx={rx}
            fill="none"
            stroke={trackStroke}
            strokeWidth={3.5}
          />
        ) : null}
        <rect
          x={props.x}
          y={props.y}
          width={props.width}
          height={props.height}
          rx={rx}
          fill="none"
          stroke={stroke}
          strokeWidth={isAppleSkin ? 3.5 : 2.5}
          className="node-longpress-ring"
        />
      </>
    );
  }

  return (
    <>
      {isAppleSkin ? (
        <circle
          r={props.radius + 6}
          fill="none"
          stroke={trackStroke}
          strokeWidth={4}
        />
      ) : null}
      <circle
        r={props.radius + 6}
        fill="none"
        stroke={stroke}
        strokeWidth={isAppleSkin ? 4 : 3}
        strokeLinecap="round"
        transform="rotate(-90)"
        className="node-longpress-ring"
      />
    </>
  );
}

/**
 * 節點懸停時顯示於下方的輕量提示膠囊（告知長按 2 秒可編輯節點資料）。
 */
export function NodeHoldHintPill({
  y,
  cx = 0,
  isEn,
}: {
  readonly y: number;
  readonly cx?: number;
  readonly isEn: boolean;
}) {
  const text = isEn ? 'Hold 2s to edit' : '長按 2 秒可改資料';
  const width = isEn ? 88 : 96;
  return (
    <g transform={`translate(${cx}, ${y})`} pointerEvents="none">
      <g className="node-hold-hint-fade">
        <rect
          x={-width / 2}
          y={-10}
          width={width}
          height={19}
          rx={9.5}
          fill="rgba(15, 23, 42, 0.84)"
          stroke="rgba(255, 255, 255, 0.18)"
          strokeWidth={0.8}
        />
        <text
          x={0}
          y={0.5}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={9.5}
          fontWeight={600}
          fill="#f8fafc"
        >
          {text}
        </text>
      </g>
    </g>
  );
}

/**
 * 將圓心至圓心的連線端點沿單位向量內縮至圓周外緣（O(1)），
 * 避免 Apple 半透明液態玻璃節點內部透出底層連線；兩節點重疊時安全回傳 null。
 */
export function clipLineToCircleBoundary(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  radius: number,
): { readonly x1: number; readonly y1: number; readonly x2: number; readonly y2: number } | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist <= radius * 2) {
    return null;
  }
  const ux = dx / dist;
  const uy = dy / dist;
  return {
    x1: x1 + ux * radius,
    y1: y1 + uy * radius,
    x2: x2 - ux * radius,
    y2: y2 - uy * radius,
  };
}

/**
 * Swiss 工業主題專屬：懸停節點外圈的 12 齒旋轉機械齒輪（純 SVG + GPU rotate，O(1) 零重算）。
 */
export function SwissHoverGearRing({
  radius = 24,
  reverse = false,
}: {
  readonly radius?: number;
  readonly reverse?: boolean;
}) {
  const outer = radius + 8;
  const inner = radius + 4.5;
  const teeth = 12;
  const step = (Math.PI * 2) / teeth;
  let d = '';
  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.5;
    const a3 = a0 + step * 0.72;
    const p0x = (Math.cos(a0) * inner).toFixed(2);
    const p0y = (Math.sin(a0) * inner).toFixed(2);
    const p1x = (Math.cos(a1) * outer).toFixed(2);
    const p1y = (Math.sin(a1) * outer).toFixed(2);
    const p2x = (Math.cos(a2) * outer).toFixed(2);
    const p2y = (Math.sin(a2) * outer).toFixed(2);
    const p3x = (Math.cos(a3) * inner).toFixed(2);
    const p3y = (Math.sin(a3) * inner).toFixed(2);
    d += `${i === 0 ? 'M' : 'L'}${p0x} ${p0y} L${p1x} ${p1y} L${p2x} ${p2y} L${p3x} ${p3y} `;
  }
  d += 'Z';

  return (
    <g className={`${reverse ? 'cbs-gear-reverse-spin' : 'cbs-swiss-gear-spin'} pointer-events-none`}>
      <path
        d={d}
        fill="none"
        stroke="#ea580c"
        strokeWidth={1.75}
        strokeLinejoin="round"
        strokeOpacity={0.85}
      />
      <circle
        r={radius + 2}
        fill="none"
        stroke="#ea580c"
        strokeWidth={0.9}
        strokeDasharray="3 3"
        strokeOpacity={0.55}
      />
    </g>
  );
}

/**
 * Linear 極客主題專屬：將 3 個旋轉正方形（0° / 30° / 60°）的聯集外輪廓合併為單一 12 尖角星形 <path>，
 * 複用既有純 GPU 旋轉 class（零卡頓、不修改 src/index.css、O(1) 資源）。
 */
export function GeistHoverDodecagonRing({
  radius = 24,
  reverse = false,
}: {
  readonly radius?: number;
  readonly reverse?: boolean;
}) {
  const outer = radius + 8.5;
  const inner = outer * Math.SQRT2 / Math.sqrt(3);
  const points = 12;
  const step = (Math.PI * 2) / points;
  let d = '';
  for (let i = 0; i < points; i += 1) {
    const aOut = i * step;
    const aIn = aOut + step * 0.5;
    const ox = (Math.cos(aOut) * outer).toFixed(2);
    const oy = (Math.sin(aOut) * outer).toFixed(2);
    const ix = (Math.cos(aIn) * inner).toFixed(2);
    const iy = (Math.sin(aIn) * inner).toFixed(2);
    d += `${i === 0 ? 'M' : 'L'}${ox} ${oy} L${ix} ${iy} `;
  }
  d += 'Z';

  return (
    <g className={`${reverse ? 'cbs-gear-reverse-spin' : 'cbs-swiss-gear-spin'} pointer-events-none`}>
      <path
        d={d}
        fill="none"
        stroke="#818cf8"
        strokeWidth={3.2}
        strokeLinejoin="round"
        strokeOpacity={0.28}
      />
      <path
        d={d}
        fill="none"
        stroke="#38bdf8"
        strokeWidth={2.15}
        strokeLinejoin="round"
        strokeOpacity={0.95}
      />
    </g>
  );
}
