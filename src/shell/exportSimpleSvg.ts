import type { Locale } from './i18n';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_PNG_EDGE = 4096;
const MAX_PNG_PIXELS = 16_000_000;
const EXPORT_PADDING = 32;

export interface SimpleExportResult {
  readonly ok: boolean;
  readonly filename?: string;
  readonly message: string;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

function resolveExportBounds(
  svgEl: SVGSVGElement,
  fallbackWidth: number,
  fallbackHeight: number,
): { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null {
  const contentGroup = svgEl.querySelector<SVGGElement>('[data-export-content="true"]');
  if (contentGroup) {
    const bbox = contentGroup.getBBox();
    if (!Number.isFinite(bbox.width) || !Number.isFinite(bbox.height) || bbox.width <= 0 || bbox.height <= 0) {
      return null;
    }
    return {
      x: Math.floor(bbox.x - EXPORT_PADDING),
      y: Math.floor(bbox.y - EXPORT_PADDING),
      width: Math.max(120, Math.ceil(bbox.width + EXPORT_PADDING * 2)),
      height: Math.max(80, Math.ceil(bbox.height + EXPORT_PADDING * 2)),
    };
  }
  return { x: 0, y: 0, width: fallbackWidth, height: fallbackHeight };
}

function buildStandaloneSvg(
  svgEl: SVGSVGElement,
  fallbackWidth: number,
  fallbackHeight: number,
): { readonly markup: string; readonly width: number; readonly height: number } | null {
  const bounds = resolveExportBounds(svgEl, fallbackWidth, fallbackHeight);
  if (!bounds) {
    return null;
  }

  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.removeAttribute('class');
  clone.setAttribute('xmlns', SVG_NS);
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('viewBox', `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`);
  clone.setAttribute('width', String(bounds.width));
  clone.setAttribute('height', String(bounds.height));
  clone.style.fontFamily =
    'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  const clonedContent = clone.querySelector<SVGGElement>('[data-export-content="true"]');
  if (clonedContent) {
    clonedContent.removeAttribute('transform');
  }

  const bgRect = document.createElementNS(SVG_NS, 'rect');
  bgRect.setAttribute('x', String(bounds.x));
  bgRect.setAttribute('y', String(bounds.y));
  bgRect.setAttribute('width', String(bounds.width));
  bgRect.setAttribute('height', String(bounds.height));
  bgRect.setAttribute('fill', '#ffffff');

  const defs = clone.querySelector('defs');
  if (defs && defs.parentNode === clone) {
    defs.after(bgRect);
  } else {
    clone.insertBefore(bgRect, clone.firstChild);
  }

  const raw = new XMLSerializer().serializeToString(clone);
  const markup = raw.startsWith('<?xml')
    ? raw
    : `<?xml version="1.0" encoding="UTF-8"?>\n${raw}`;

  return {
    markup,
    width: bounds.width,
    height: bounds.height,
  };
}

/**
 * 匯出 SVG 畫布為全視圖無裁切 SVG 或 PNG 檔案（自動解除 Pan/Zoom 變形，PNG 內建 4096px / 16M px 防呆降倍率）。
 */
export async function exportSimpleSvg(
  svgEl: SVGSVGElement | null,
  format: 'svg' | 'png',
  baseName: string,
  fallbackWidth = 800,
  fallbackHeight = 480,
  locale: Locale = 'zh-TW',
): Promise<SimpleExportResult> {
  const isEn = locale === 'en';
  if (!svgEl) {
    return {
      ok: false,
      message: isEn ? 'No canvas available to export.' : '找不到可匯出的畫布內容。',
    };
  }

  const standalone = buildStandaloneSvg(svgEl, fallbackWidth, fallbackHeight);
  if (!standalone) {
    return {
      ok: false,
      message: isEn ? 'Canvas is empty; nothing to export.' : '目前畫布為空，無法匯出圖片。',
    };
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = `${baseName}-${stamp}.${format}`;

  if (format === 'svg') {
    const blob = new Blob([standalone.markup], { type: 'image/svg+xml;charset=utf-8' });
    triggerBlobDownload(blob, filename);
    return {
      ok: true,
      filename,
      message: isEn
        ? `Exported SVG (${standalone.width} × ${standalone.height}): ${filename}`
        : `已匯出 SVG（${standalone.width} × ${standalone.height}）：${filename}`,
    };
  }

  let scale = 2;
  let clamped = false;
  while (
    scale > 0.5 &&
    (standalone.width * scale > MAX_PNG_EDGE ||
      standalone.height * scale > MAX_PNG_EDGE ||
      standalone.width * scale * standalone.height * scale > MAX_PNG_PIXELS)
  ) {
    scale = Math.max(0.5, Number((scale - 0.25).toFixed(2)));
    clamped = true;
  }

  const outW = Math.max(1, Math.round(standalone.width * scale));
  const outH = Math.max(1, Math.round(standalone.height * scale));

  const svgBlob = new Blob([standalone.markup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load SVG image'));
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        ok: false,
        message: isEn ? 'Failed to create 2D canvas context.' : '無法建立 Canvas 2D 繪圖環境。',
      };
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(img, 0, 0, outW, outH);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png'),
    );
    if (!pngBlob) {
      return {
        ok: false,
        message: isEn ? 'Browser failed to generate PNG data.' : '瀏覽器無法產生 PNG 影像資料。',
      };
    }
    triggerBlobDownload(pngBlob, filename);
    const clampNote = clamped
      ? isEn
        ? ' (auto-scaled for safety)'
        : '（已套用大圖解析度防呆縮放）'
      : '';
    return {
      ok: true,
      filename,
      message: isEn
        ? `Exported PNG (${outW} × ${outH})${clampNote}: ${filename}`
        : `已匯出 PNG（${outW} × ${outH}）${clampNote}：${filename}`,
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Unknown error';
    return {
      ok: false,
      message: isEn ? `PNG export failed: ${reason}` : `PNG 匯出失敗：${reason}`,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
