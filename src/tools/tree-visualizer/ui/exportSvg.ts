import {
  buildExportFilename,
  computeExportViewBox,
  computePngDimensions,
  type ExportImageFormat,
  type ExportViewKey,
} from '../logic/svgExport';

export interface ExportCanvasResult {
  readonly ok: boolean;
  readonly filename?: string;
  readonly message: string;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

function buildStandaloneSvg(
  svgEl: SVGSVGElement,
): { readonly markup: string; readonly width: number; readonly height: number } | null {
  const contentGroup = svgEl.querySelector<SVGGElement>('[data-export-content="true"]');
  if (!contentGroup) {
    return null;
  }

  const bbox = contentGroup.getBBox();
  const vb = computeExportViewBox(bbox);
  if (!vb) {
    return null;
  }

  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.removeAttribute('class');
  clone.setAttribute('xmlns', SVG_NS);
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('viewBox', vb.viewBox);
  clone.setAttribute('width', String(vb.width));
  clone.setAttribute('height', String(vb.height));
  clone.style.fontFamily =
    'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  const clonedContent = clone.querySelector<SVGGElement>('[data-export-content="true"]');
  if (clonedContent) {
    clonedContent.removeAttribute('transform');
  }

  const bgRect = document.createElementNS(SVG_NS, 'rect');
  bgRect.setAttribute('x', String(vb.x));
  bgRect.setAttribute('y', String(vb.y));
  bgRect.setAttribute('width', String(vb.width));
  bgRect.setAttribute('height', String(vb.height));
  bgRect.setAttribute('fill', '#ffffff');

  const defs = clone.querySelector('defs');
  if (defs && defs.parentNode === clone) {
    defs.after(bgRect);
  } else {
    clone.insertBefore(bgRect, clone.firstChild);
  }

  const serializer = new XMLSerializer();
  const raw = serializer.serializeToString(clone);
  const markup = raw.startsWith('<?xml')
    ? raw
    : `<?xml version="1.0" encoding="UTF-8"?>\n${raw}`;

  return {
    markup,
    width: vb.width,
    height: vb.height,
  };
}

function renderSvgToPngBlob(
  svgMarkup: string,
  width: number,
  height: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('無法建立 Canvas 2D 繪圖環境'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (pngBlob) => {
            if (pngBlob) {
              resolve(pngBlob);
            } else {
              reject(new Error('瀏覽器無法產生 PNG 影像資料'));
            }
          },
          'image/png',
        );
      } finally {
        URL.revokeObjectURL(url);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('載入 SVG 影像至畫布時發生錯誤'));
    };

    img.src = url;
  });
}

export async function exportCanvasFromContainer(
  container: HTMLElement | null,
  viewKey: ExportViewKey,
  format: ExportImageFormat,
): Promise<ExportCanvasResult> {
  if (!container) {
    return { ok: false, message: '找不到可匯出的畫布容器。' };
  }

  const svgEl = container.querySelector<SVGSVGElement>('svg[data-export-canvas="true"]');
  if (!svgEl) {
    return { ok: false, message: '目前畫布沒有可匯出的圖形內容。' };
  }

  const standalone = buildStandaloneSvg(svgEl);
  if (!standalone) {
    return { ok: false, message: '目前畫布為空，無法匯出圖片。' };
  }

  const filename = buildExportFilename(viewKey, format);

  if (format === 'svg') {
    const blob = new Blob([standalone.markup], { type: 'image/svg+xml;charset=utf-8' });
    triggerBlobDownload(blob, filename);
    return {
      ok: true,
      filename,
      message: `已匯出 SVG（${standalone.width} × ${standalone.height}）：${filename}`,
    };
  }

  const dims = computePngDimensions(standalone.width, standalone.height);
  if (!dims) {
    return { ok: false, message: '畫布尺寸異常，無法匯出 PNG。' };
  }

  try {
    const pngBlob = await renderSvgToPngBlob(standalone.markup, dims.width, dims.height);
    triggerBlobDownload(pngBlob, filename);
    const clampNote = dims.clamped ? '（已套用大圖解析度防呆縮放）' : '';
    return {
      ok: true,
      filename,
      message: `已匯出 PNG（${dims.width} × ${dims.height}）${clampNote}：${filename}`,
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : '未知錯誤';
    return {
      ok: false,
      message: `PNG 匯出失敗：${reason}`,
    };
  }
}
