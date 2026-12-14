import type { WhaleThemePalette } from '../../logic/visuals/starry-whale/whaleConfig';
import {
  WHALE_BG_STAR_COUNT,
  WHALE_FISH_COUNT,
  WHALE_METEOR_COUNT,
  type WhaleSkyBuffer,
} from '../../logic/visuals/starry-whale/whaleSkyMath';

export function drawYourNameSky(
  ctx: CanvasRenderingContext2D,
  sky: WhaleSkyBuffer,
  palette: WhaleThemePalette,
  timeSec: number,
  width: number,
  height: number,
  transparentBg: boolean,
): void {
  if (transparentBg) {
    ctx.clearRect(0, 0, width, height);
    const veil = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.1,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.78,
    );
    veil.addColorStop(0, 'rgba(30, 22, 80, 0.22)');
    veil.addColorStop(0.55, 'rgba(15, 18, 56, 0.34)');
    veil.addColorStop(1, 'rgba(7, 10, 32, 0.46)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, width, height);
  } else {
    const bg = ctx.createLinearGradient(0, 0, width * 0.35, height);
    bg.addColorStop(0, palette.backgroundTop);
    bg.addColorStop(0.58, palette.backgroundBottom);
    bg.addColorStop(1, '#3b2060');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const nebulaA = ctx.createRadialGradient(
      width * 0.28, height * 0.26, 6, width * 0.32, height * 0.3, width * 0.58,
    );
    nebulaA.addColorStop(0, 'rgba(168, 85, 247, 0.28)');
    nebulaA.addColorStop(0.5, 'rgba(99, 102, 241, 0.14)');
    nebulaA.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = nebulaA;
    ctx.fillRect(0, 0, width, height);

    const nebulaB = ctx.createRadialGradient(
      width * 0.78, height * 0.82, 4, width * 0.75, height * 0.8, width * 0.52,
    );
    nebulaB.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
    nebulaB.addColorStop(0.45, 'rgba(192, 132, 252, 0.15)');
    nebulaB.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = nebulaB;
    ctx.fillRect(0, 0, width, height);
  }

  for (let i = 0; i < WHALE_BG_STAR_COUNT; i++) {
    const x = (sky.bgStarX[i] ?? 0) * width;
    const y = (sky.bgStarY[i] ?? 0) * height;
    const sz = sky.bgStarSize[i] ?? 1;
    const tw = 0.4 + 0.6 * Math.sin(timeSec * 2.1 + (sky.bgStarPhase[i] ?? 0));
    const color = palette.meteorPalette[(sky.bgStarColorIdx[i] ?? 0) % 4] ?? '#fffbeb';
    ctx.fillStyle = color;
    ctx.globalAlpha = (transparentBg ? 0.55 : 0.88) * tw;
    ctx.beginPath();
    ctx.arc(x, y, sz, 0, Math.PI * 2);
    ctx.fill();

    if (sz > 1.75 && tw > 0.75) {
      const arm = sz * 2.8;
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.65;
      ctx.globalAlpha = tw * 0.55;
      ctx.beginPath();
      ctx.moveTo(x - arm, y);
      ctx.lineTo(x + arm, y);
      ctx.moveTo(x, y - arm);
      ctx.lineTo(x, y + arm);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawSingleMeteor(
  ctx: CanvasRenderingContext2D,
  sky: WhaleSkyBuffer,
  palette: WhaleThemePalette,
  m: number,
): void {
  const a = sky.meteorAlpha[m] ?? 0;
  if (a < 0.03) return;
  const hx = sky.meteorHeadX[m] ?? 0;
  const hy = sky.meteorHeadY[m] ?? 0;
  const tx = sky.meteorTailX[m] ?? 0;
  const ty = sky.meteorTailY[m] ?? 0;
  const w = sky.meteorWidth[m] ?? 1.4;
  const color = palette.meteorPalette[(sky.meteorColorIdx[m] ?? 0) % 4] ?? '#c084fc';

  const outerGrad = ctx.createLinearGradient(hx, hy, tx, ty);
  outerGrad.addColorStop(0, color);
  outerGrad.addColorStop(0.55, color);
  outerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = a * 0.48;
  ctx.strokeStyle = outerGrad;
  ctx.lineWidth = w * 3.2;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(tx, ty);
  ctx.stroke();

  const coreGrad = ctx.createLinearGradient(hx, hy, tx, ty);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.32, color);
  coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = a;
  ctx.strokeStyle = coreGrad;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(tx, ty);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(hx, hy, w * 1.25, 0, Math.PI * 2);
  ctx.fill();
  if (w > 2.0) {
    const arm = w * 4.4;
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 0.95;
    ctx.globalAlpha = a * 0.9;
    ctx.beginPath();
    ctx.moveTo(hx - arm, hy);
    ctx.lineTo(hx + arm, hy);
    ctx.moveTo(hx, hy - arm);
    ctx.lineTo(hx, hy + arm);
    ctx.stroke();
  }
}

export function drawFourColorMeteors(
  ctx: CanvasRenderingContext2D,
  sky: WhaleSkyBuffer,
  palette: WhaleThemePalette,
  skipHeroComets = false,
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let m = 0; m < WHALE_METEOR_COUNT; m++) {
    if (skipHeroComets && (m === 0 || m === 7)) continue;
    drawSingleMeteor(ctx, sky, palette, m);
  }
  ctx.restore();
}

/** 繪製前景 2 顆主彗星，於巨鯨之後疊加營造破空景深張力 */
export function drawForegroundHeroComets(
  ctx: CanvasRenderingContext2D,
  sky: WhaleSkyBuffer,
  palette: WhaleThemePalette,
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  drawSingleMeteor(ctx, sky, palette, 0);
  drawSingleMeteor(ctx, sky, palette, 7);
  ctx.restore();
}

export function drawCompanionStarFish(
  ctx: CanvasRenderingContext2D,
  sky: WhaleSkyBuffer,
  palette: WhaleThemePalette,
  timeSec: number,
): void {
  for (let f = 0; f < WHALE_FISH_COUNT; f++) {
    const a = sky.fishAlpha[f] ?? 0;
    if (a < 0.04) continue;
    const x = sky.fishX[f] ?? 0;
    const y = sky.fishY[f] ?? 0;
    const ang = sky.fishAngle[f] ?? 0;
    const sz = sky.fishSize[f] ?? 5;
    const ph = sky.fishPhase[f] ?? 0;
    const color = palette.meteorPalette[(sky.fishColorIdx[f] ?? 0) % 4] ?? '#c084fc';
    const tailWag = Math.sin(timeSec * 7.5 + ph) * sz * 0.42;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);

    ctx.globalAlpha = a * 0.3;
    ctx.strokeStyle = color;
    ctx.lineWidth = sz * 0.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-sz * 1.1, tailWag * 0.4);
    ctx.lineTo(-sz * 2.5, tailWag * 0.9);
    ctx.stroke();

    ctx.globalAlpha = a * 0.82;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(sz, 0);
    ctx.quadraticCurveTo(sz * 0.15, -sz * 0.52, -sz * 0.95, tailWag * 0.25);
    ctx.quadraticCurveTo(sz * 0.15, sz * 0.52, sz, 0);
    ctx.fill();

    ctx.globalAlpha = a * 0.72;
    ctx.beginPath();
    ctx.moveTo(-sz * 0.85, tailWag * 0.22);
    ctx.lineTo(-sz * 1.65, -sz * 0.48 + tailWag);
    ctx.lineTo(-sz * 1.35, tailWag * 0.65);
    ctx.lineTo(-sz * 1.65, sz * 0.48 + tailWag);
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = a * 0.9;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sz * 0.32, -sz * 0.08, Math.max(0.7, sz * 0.16), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
