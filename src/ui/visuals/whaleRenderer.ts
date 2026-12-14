import type {
  WhaleThemeMode,
  WhaleThemePalette,
  WhaleVisualConfig,
} from '../../logic/visuals/starry-whale/whaleConfig';
import {
  POINT_KIND_INNER_STAR,
  POINT_KIND_WAKE_DUST,
  type WhaleFrameBuffer,
  type WhaleGeometry,
} from '../../logic/visuals/starry-whale/whaleMath';
import type { WhaleSkyBuffer } from '../../logic/visuals/starry-whale/whaleSkyMath';
import {
  drawCompanionStarFish,
  drawForegroundHeroComets,
  drawFourColorMeteors,
  drawYourNameSky,
} from './whaleSkyRenderer';

function drawSeamlessWhaleSkin(
  ctx: CanvasRenderingContext2D,
  geo: WhaleGeometry,
  buf: WhaleFrameBuffer,
  palette: WhaleThemePalette,
  timeSec: number,
): void {
  const qCount = Math.min(geo.quadCount, buf.quadOrder.length);
  const [lr, lg, lb] = palette.skinLitRgb;
  const [mr, mg, mb] = palette.skinMidRgb;
  const [sr, sg, sb] = palette.skinShadowRgb;

  ctx.lineJoin = 'round';
  for (let i = 0; i < qCount; i++) {
    const q = buf.quadOrder[i] ?? 0;
    const a = geo.quadIndices[q * 4] ?? 0;
    const b = geo.quadIndices[q * 4 + 1] ?? 0;
    const c = geo.quadIndices[q * 4 + 2] ?? 0;
    const d = geo.quadIndices[q * 4 + 3] ?? 0;
    const s = buf.quadShade[q] ?? 0.5;
    const rim = buf.quadRim[q] ?? 0;
    const u = geo.quadU[q] ?? 0.5;
    const theta = geo.quadTheta[q] ?? 0;

    // 1. 真實鯨魚喉腹褶溝（下顎到腹部平行深淺條紋 + 珍珠亮腹）
    const sinT = Math.sin(theta);
    const isBellyPleat = u < 0.58 && sinT < -0.12;
    const pleatBoost = isBellyPleat ? 0.14 + 0.08 * Math.sin(theta * 14) : 0;

    // 2. 皮膚上緩緩向尾端流動的魔幻星雲流光（紫／金／靛藍極光感）
    const flowWave =
      0.5 +
      0.5 *
        Math.sin(u * 10.5 - timeSec * 1.25 + theta * 2.0) *
        Math.cos(u * 5.2 + timeSec * 0.65 - theta);
    const mottling = 0.06 * Math.sin(u * 23 + theta * 5);

    const lit = Math.max(0.05, Math.min(1, s + pleatBoost + mottling));
    const t = lit < 0.5 ? lit * 2 : (lit - 0.5) * 2;
    let r = lit < 0.5 ? sr + (mr - sr) * t : mr + (lr - mr) * t;
    let g = lit < 0.5 ? sg + (mg - sg) * t : mg + (lg - mg) * t;
    let bl = lit < 0.5 ? sb + (mb - sb) * t : mb + (lb - mb) * t;

    // 疊加流動星空極光（偏背側呈紫藍金星雲流轉，腹側呈珍珠銀藍）
    if (flowWave > 0.55) {
      const glowAmt = (flowWave - 0.55) * 0.52;
      r += (192 - r) * glowAmt;
      g += (148 - g) * glowAmt;
      bl += (252 - bl) * glowAmt;
    }
    const fill = `rgb(${Math.round(r)},${Math.round(g)},${Math.round(bl)})`;

    ctx.beginPath();
    ctx.moveTo(buf.screenX[a] ?? 0, buf.screenY[a] ?? 0);
    ctx.lineTo(buf.screenX[b] ?? 0, buf.screenY[b] ?? 0);
    ctx.lineTo(buf.screenX[c] ?? 0, buf.screenY[c] ?? 0);
    ctx.lineTo(buf.screenX[d] ?? 0, buf.screenY[d] ?? 0);
    ctx.closePath();

    ctx.globalAlpha = palette.skinAlpha;
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = fill;
    ctx.lineWidth = 0.95;
    ctx.stroke();

    if (rim > 0.42) {
      ctx.globalAlpha = (rim - 0.42) * 0.65;
      ctx.strokeStyle = palette.rimGlow;
      ctx.lineWidth = 1.05;
      ctx.stroke();
    }
  }
}

function drawWhaleEyes(
  ctx: CanvasRenderingContext2D,
  geo: WhaleGeometry,
  buf: WhaleFrameBuffer,
): void {
  const leftDepth = buf.depth[geo.leftEyeIndex] ?? -9;
  const rightDepth = buf.depth[geo.rightEyeIndex] ?? -9;
  const eyes =
    Math.abs(leftDepth - rightDepth) < 0.18
      ? [geo.leftEyeIndex, geo.rightEyeIndex]
      : [leftDepth >= rightDepth ? geo.leftEyeIndex : geo.rightEyeIndex];

  for (const idx of eyes) {
    const x = buf.screenX[idx] ?? 0;
    const y = buf.screenY[idx] ?? 0;
    const sc = buf.scale[idx] ?? 100;
    const r = Math.max(2.1, Math.min(5.2, sc * 0.03));

    // 柔和眼眶微影
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#090b22';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.45, r * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();

    // 深邃黑曜石眼球＋星藍微光虹膜
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.72;
    ctx.stroke();

    // 靈動白色眼神高光點
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(x + r * 0.3, y - r * 0.28, Math.max(0.75, r * 0.34), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTailNebulaRipples(
  ctx: CanvasRenderingContext2D,
  geo: WhaleGeometry,
  buf: WhaleFrameBuffer,
  palette: WhaleThemePalette,
  timeSec: number,
): void {
  const tailIdx = Math.max(0, geo.innerStarStart - 3);
  const tx = buf.screenX[tailIdx] ?? 0;
  const ty = buf.screenY[tailIdx] ?? 0;
  const sc = buf.scale[tailIdx] ?? 100;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let r = 0; r < 3; r++) {
    const cycle = (timeSec * 0.45 + r / 3) % 1;
    const radius = sc * (0.04 + cycle * 0.16);
    const alpha = Math.sin(cycle * Math.PI) * 0.34;
    if (alpha < 0.02) continue;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = palette.meteorPalette[r % 4] ?? '#c084fc';
    ctx.lineWidth = Math.max(0.7, (1 - cycle) * 1.8);
    ctx.beginPath();
    ctx.ellipse(tx, ty, radius, radius * 0.45, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSkinStarfieldAndVeins(
  ctx: CanvasRenderingContext2D,
  geo: WhaleGeometry,
  buf: WhaleFrameBuffer,
  config: WhaleVisualConfig,
  palette: WhaleThemePalette,
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.strokeStyle = palette.rimGlow;
  ctx.lineWidth = config.emboss.lineWidth * 1.05;
  for (let e = 0; e < geo.edgeCount; e++) {
    const a = geo.edgePairs[e * 2] ?? 0;
    const b = geo.edgePairs[e * 2 + 1] ?? 0;
    const avgAlpha = ((buf.alpha[a] ?? 0) + (buf.alpha[b] ?? 0)) * 0.36;
    if (avgAlpha < 0.05) continue;
    ctx.globalAlpha = Math.min(0.62, avgAlpha);
    ctx.beginPath();
    ctx.moveTo(buf.screenX[a] ?? 0, buf.screenY[a] ?? 0);
    ctx.lineTo(buf.screenX[b] ?? 0, buf.screenY[b] ?? 0);
    ctx.stroke();
  }

  if (buf.constellationEdgeCount > 0) {
    ctx.strokeStyle = palette.constellationLine;
    ctx.lineWidth = 0.72;
    for (let e = 0; e < buf.constellationEdgeCount; e++) {
      const a = buf.constellationPairs[e * 2] ?? 0;
      const b = buf.constellationPairs[e * 2 + 1] ?? 0;
      ctx.globalAlpha = Math.min(0.68, ((buf.alpha[a] ?? 0) + (buf.alpha[b] ?? 0)) * 0.5);
      ctx.beginPath();
      ctx.moveTo(buf.screenX[a] ?? 0, buf.screenY[a] ?? 0);
      ctx.lineTo(buf.screenX[b] ?? 0, buf.screenY[b] ?? 0);
      ctx.stroke();
    }
  }

  for (let i = 0; i < geo.pointCount; i++) {
    const k = geo.kind[i] ?? 0;
    if (k !== POINT_KIND_INNER_STAR && k !== POINT_KIND_WAKE_DUST) continue;
    const x = buf.screenX[i] ?? 0;
    const y = buf.screenY[i] ?? 0;
    const a = buf.alpha[i] ?? 0;
    if (a < 0.04) continue;
    const tw = buf.twinkle[i] ?? 0;
    const color = palette.meteorPalette[i % 4] ?? palette.starCore;
    const r = k === POINT_KIND_INNER_STAR ? 1.05 + tw * 1.45 : 0.85 + tw * 1.25;

    ctx.fillStyle = color;
    ctx.globalAlpha = Math.min(1, a * (0.55 + tw * 0.45));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    if (tw > 0.78 && a > 0.34) {
      const arm = r * 3.1;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.7;
      ctx.globalAlpha = a * 0.72;
      ctx.beginPath();
      ctx.moveTo(x - arm, y);
      ctx.lineTo(x + arm, y);
      ctx.moveTo(x, y - arm);
      ctx.lineTo(x, y + arm);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export interface RenderWhaleOptions {
  readonly transparentBg?: boolean;
  readonly showSkin?: boolean;
  readonly showMeteors?: boolean;
  readonly foregroundComets?: boolean;
}

export function renderWhaleScene(
  ctx: CanvasRenderingContext2D,
  geo: WhaleGeometry,
  buf: WhaleFrameBuffer,
  sky: WhaleSkyBuffer,
  config: WhaleVisualConfig,
  theme: WhaleThemeMode,
  timeSec: number,
  width: number,
  height: number,
  options?: RenderWhaleOptions,
): void {
  const palette = config.themes[theme];
  const splitHeroComets = options?.foregroundComets === true;
  drawYourNameSky(ctx, sky, palette, timeSec, width, height, options?.transparentBg === true);
  if (options?.showMeteors !== false) {
    drawFourColorMeteors(ctx, sky, palette, splitHeroComets);
  }
  drawCompanionStarFish(ctx, sky, palette, timeSec);
  drawTailNebulaRipples(ctx, geo, buf, palette, timeSec);
  if (options?.showSkin !== false) {
    drawSeamlessWhaleSkin(ctx, geo, buf, palette, timeSec);
    drawWhaleEyes(ctx, geo, buf);
  }
  drawSkinStarfieldAndVeins(ctx, geo, buf, config, palette);
  if (splitHeroComets && options?.showMeteors !== false) {
    drawForegroundHeroComets(ctx, sky, palette);
  }
}
