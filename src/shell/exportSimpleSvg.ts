const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_PNG_EDGE = 4096;
const MAX_PNG_PIXELS = 16_000_000;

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

function buildStandaloneSvg(
  svgEl: SVGSVGElement,
  width: number,
  height: number,
): string {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.removeAttribute('class');
  clone.setAttribute('xmlns', SVG_NS);
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  clone.setAttribute('viewBox', `0 0 ${width} ${height}`);
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.style.fontFamily =
    'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  const bgRect = document.createElementNS(SVG_NS, 'rect');
  bgRect.setAttribute('x', '0');
  bgRect.setAttribute('y', '0');
  bgRect.setAttribute('width', String(width));
  bgRect.setAttribute('height', String(height));
  bgRect.setAttribute('fill', '#ffffff');

  const defs = clone.querySelector('defs');
  if (defs && defs.parentNode === clone) {
    defs.after(bgRect);
  } else {
    clone.insertBefore(bgRect, clone.firstChild);
  }

  const raw = new XMLSerializer().serializeToString(clone);
  return raw.startsWith('<?xml')
    ? raw
    : `<?xml version="1.0" encoding="UTF-8"?>\n${raw}`;
}

/**
 * 匯出 SVG 畫布為 SVG 或 PNG 檔案（PNG 內建單邊 4096px 與總像素 16M px 防呆降倍率）。
 */
export async function exportSimpleSvg(
  svgEl: SVGSVGElement | null,
  format: 'svg' | 'png',
  baseName: string,
  width: number,
  height: number,
): Promise<boolean> {
  if (!svgEl) return false;
  const markup = buildStandaloneSvg(svgEl, width, height);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

  if (format === 'svg') {
    const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
    triggerBlobDownload(blob, `${baseName}-${stamp}.svg`);
    return true;
  }

  let scale = 2;
  while (
    scale > 0.5 &&
    (width * scale > MAX_PNG_EDGE ||
      height * scale > MAX_PNG_EDGE ||
      width * scale * height * scale > MAX_PNG_PIXELS)
  ) {
    scale = Math.max(0.5, Number((scale - 0.25).toFixed(2)));
  }

  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));

  const svgBlob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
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
    if (!ctx) return false;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(img, 0, 0, outW, outH);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png'),
    );
    if (!pngBlob) return false;
    triggerBlobDownload(pngBlob, `${baseName}-${stamp}.png`);
    return true;
  } finally {
    URL.revokeObjectURL(url);
  }
}
