export type ExportViewKey =
  | 'tree'
  | 'binary-pointers'
  | 'singly-flattened'
  | 'lcrs';

export type ExportImageFormat = 'svg' | 'png';

export interface BoundingBoxLike {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ExportViewBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly viewBox: string;
}

export interface PngDimensionOptions {
  readonly desiredScale?: number;
  readonly maxEdge?: number;
  readonly maxPixels?: number;
}

export interface PngDimensionResult {
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly clamped: boolean;
}

export const DEFAULT_EXPORT_PADDING = 32;
export const DEFAULT_PNG_SCALE = 2;
export const DEFAULT_PNG_MAX_EDGE = 4096;
export const DEFAULT_PNG_MAX_PIXELS = 16_777_216; // 4096 * 4096

/**
 * 依據內容邊界框計算裁切後的 SVG viewBox（含四周留白）。
 * 時間複雜度：O(1)，空間複雜度：O(1)。
 */
export function computeExportViewBox(
  bbox: BoundingBoxLike,
  padding: number = DEFAULT_EXPORT_PADDING,
): ExportViewBox | null {
  if (
    !Number.isFinite(bbox.x) ||
    !Number.isFinite(bbox.y) ||
    !Number.isFinite(bbox.width) ||
    !Number.isFinite(bbox.height) ||
    bbox.width <= 0 ||
    bbox.height <= 0
  ) {
    return null;
  }

  const safePadding = Number.isFinite(padding) && padding >= 0 ? padding : 0;
  const x = Math.floor(bbox.x - safePadding);
  const y = Math.floor(bbox.y - safePadding);
  const width = Math.max(1, Math.ceil(bbox.width + safePadding * 2));
  const height = Math.max(1, Math.ceil(bbox.height + safePadding * 2));

  return {
    x,
    y,
    width,
    height,
    viewBox: `${x} ${y} ${width} ${height}`,
  };
}

/**
 * 計算 PNG 離屏畫布的輸出像素尺寸，對超深斜樹或超寬圖形進行單邊與總像素雙重防呆。
 * 時間複雜度：O(1)，空間複雜度：O(1)。
 */
export function computePngDimensions(
  contentWidth: number,
  contentHeight: number,
  options: PngDimensionOptions = {},
): PngDimensionResult | null {
  if (
    !Number.isFinite(contentWidth) ||
    !Number.isFinite(contentHeight) ||
    contentWidth <= 0 ||
    contentHeight <= 0
  ) {
    return null;
  }

  const desiredScale =
    options.desiredScale && options.desiredScale > 0
      ? options.desiredScale
      : DEFAULT_PNG_SCALE;
  const maxEdge =
    options.maxEdge && options.maxEdge > 0 ? options.maxEdge : DEFAULT_PNG_MAX_EDGE;
  const maxPixels =
    options.maxPixels && options.maxPixels > 0
      ? options.maxPixels
      : DEFAULT_PNG_MAX_PIXELS;

  const edgeLimitScale = maxEdge / Math.max(contentWidth, contentHeight);
  const pixelLimitScale = Math.sqrt(maxPixels / (contentWidth * contentHeight));
  const effectiveScale = Math.min(desiredScale, edgeLimitScale, pixelLimitScale);

  const clamped = effectiveScale < desiredScale - 1e-6;
  const width = Math.max(1, Math.floor(contentWidth * effectiveScale));
  const height = Math.max(1, Math.floor(contentHeight * effectiveScale));

  return {
    width,
    height,
    scale: effectiveScale,
    clamped,
  };
}

function pad2(num: number): string {
  return String(num).padStart(2, '0');
}

/**
 * 產生乾淨的匯出檔名（依視圖與時間戳區分）。
 * 時間複雜度：O(1)，空間複雜度：O(1)。
 */
export function buildExportFilename(
  viewKey: ExportViewKey,
  format: ExportImageFormat,
  now: Date = new Date(),
): string {
  const yyyy = now.getFullYear();
  const mm = pad2(now.getMonth() + 1);
  const dd = pad2(now.getDate());
  const hh = pad2(now.getHours());
  const min = pad2(now.getMinutes());
  const ss = pad2(now.getSeconds());
  return `ai-kitchen-${viewKey}-${yyyy}${mm}${dd}-${hh}${min}${ss}.${format}`;
}
