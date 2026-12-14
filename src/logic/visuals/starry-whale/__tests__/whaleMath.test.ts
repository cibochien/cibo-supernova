import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WHALE_CONFIG,
  MAX_WHALE_POINTS,
  mergeWhaleConfig,
} from '../whaleConfig';
import {
  buildWhaleGeometry,
  createWhaleFrameBuffer,
  POINT_KIND_BODY,
  POINT_KIND_FLUKE,
  projectWhaleFrame,
} from '../whaleMath';
import {
  createWhaleSkyBuffer,
  updateWhaleSkyMeteors,
  WHALE_METEOR_COUNT,
} from '../whaleSkyMath';

describe('starry-whale pure 3D math engine', () => {
  it('enforces strict point budget <= MAX_WHALE_POINTS even with extreme overrides', () => {
    const defaultGeo = buildWhaleGeometry(DEFAULT_WHALE_CONFIG);
    expect(defaultGeo.pointCount).toBeGreaterThan(200);
    expect(defaultGeo.pointCount).toBeLessThanOrEqual(MAX_WHALE_POINTS);

    const overloaded = mergeWhaleConfig({
      geometry: { spineSegments: 999, ringPoints: 99, pectoralPointsPerSide: 99, flukePoints: 99 },
      starfield: { innerStarCount: 500, wakeDustCount: 500 },
    });
    const clampedGeo = buildWhaleGeometry(overloaded);
    expect(clampedGeo.pointCount).toBeLessThanOrEqual(MAX_WHALE_POINTS);
  });

  it('produces strictly finite projected coordinates without NaN or Infinity', () => {
    const geo = buildWhaleGeometry(DEFAULT_WHALE_CONFIG);
    const buf = createWhaleFrameBuffer(geo.pointCount);
    projectWhaleFrame(geo, DEFAULT_WHALE_CONFIG, buf, 1.25, 0.15, -0.1, 420, 240);

    for (let i = 0; i < geo.pointCount; i++) {
      expect(Number.isFinite(buf.screenX[i])).toBe(true);
      expect(Number.isFinite(buf.screenY[i])).toBe(true);
      expect(Number.isFinite(buf.depth[i])).toBe(true);
      expect(Number.isFinite(buf.scale[i])).toBe(true);
      expect(Number.isFinite(buf.alpha[i])).toBe(true);
    }
  });

  it('exhibits larger tail swimming amplitude than head amplitude across a wave cycle', () => {
    const geo = buildWhaleGeometry(DEFAULT_WHALE_CONFIG);
    const buf = createWhaleFrameBuffer(geo.pointCount);

    let headIdx = -1;
    let tailIdx = -1;
    for (let i = 0; i < geo.pointCount; i++) {
      if (geo.kind[i] !== POINT_KIND_BODY) continue;
      const u = geo.spineU[i] ?? 0;
      if (headIdx === -1 && u < 0.05) headIdx = i;
      if (u > 0.95) tailIdx = i;
    }
    expect(headIdx).toBeGreaterThanOrEqual(0);
    expect(tailIdx).toBeGreaterThanOrEqual(0);

    let headMin = Infinity;
    let headMax = -Infinity;
    let tailMin = Infinity;
    let tailMax = -Infinity;

    for (let step = 0; step < 24; step++) {
      const t = step * 0.25;
      projectWhaleFrame(geo, DEFAULT_WHALE_CONFIG, buf, t, 0, 0, 420, 240);
      const hy = buf.screenY[headIdx] ?? 0;
      const ty = buf.screenY[tailIdx] ?? 0;
      headMin = Math.min(headMin, hy);
      headMax = Math.max(headMax, hy);
      tailMin = Math.min(tailMin, ty);
      tailMax = Math.max(tailMax, ty);
    }

    const headSpan = headMax - headMin;
    const tailSpan = tailMax - tailMin;
    expect(tailSpan).toBeGreaterThan(headSpan * 2.5);
  });

  it('never divides by zero or crashes under extreme view angles and tiny viewports', () => {
    const geo = buildWhaleGeometry(DEFAULT_WHALE_CONFIG);
    const buf = createWhaleFrameBuffer(geo.pointCount);
    const extremeAngles = [-Math.PI * 10, -Math.PI, 0, Math.PI / 2, Math.PI * 10, Number.NaN];

    for (const angle of extremeAngles) {
      projectWhaleFrame(geo, DEFAULT_WHALE_CONFIG, buf, 42, angle, angle, 0, 0);
      for (let i = 0; i < geo.pointCount; i++) {
        expect(Number.isFinite(buf.screenX[i])).toBe(true);
        expect(Number.isFinite(buf.screenY[i])).toBe(true);
      }
    }
  });

  it('builds whale skin quads and finite four-color meteor trajectories within fixed budgets', () => {
    const geo = buildWhaleGeometry(DEFAULT_WHALE_CONFIG);
    expect(geo.quadCount).toBeGreaterThan(150);
    const buf = createWhaleFrameBuffer(geo.pointCount, geo.quadCount);
    const sky = createWhaleSkyBuffer();
    projectWhaleFrame(geo, DEFAULT_WHALE_CONFIG, buf, 2.4, 0.2, 0.1, 420, 240, {
      offsetX: 24,
      offsetY: -12,
      scaleMul: 0.9,
      rollRad: 0.15,
    });
    updateWhaleSkyMeteors(sky, 2.4, 420, 240);

    for (let q = 0; q < geo.quadCount; q++) {
      expect(Number.isFinite(buf.quadShade[q])).toBe(true);
      expect(Number.isFinite(buf.quadRim[q])).toBe(true);
      expect(Number.isFinite(buf.quadDepth[q])).toBe(true);
    }
    expect(sky.meteorAlpha.length).toBe(WHALE_METEOR_COUNT);
    for (let m = 0; m < WHALE_METEOR_COUNT; m++) {
      expect(Number.isFinite(sky.meteorHeadX[m])).toBe(true);
      expect(Number.isFinite(sky.meteorTailY[m])).toBe(true);
      expect(Number.isFinite(sky.meteorAlpha[m])).toBe(true);
    }
  });

  it('keeps fluke root seamlessly attached to tail peduncle across the entire swim cycle', () => {
    const geo = buildWhaleGeometry(DEFAULT_WHALE_CONFIG);
    const buf = createWhaleFrameBuffer(geo.pointCount, geo.quadCount);

    let peduncleIdx = -1;
    let flukeRootIdx = -1;
    for (let i = 0; i < geo.pointCount; i++) {
      if (geo.kind[i] === POINT_KIND_BODY && (geo.spineU[i] ?? 0) >= 0.99) peduncleIdx = i;
      if (geo.kind[i] === POINT_KIND_FLUKE && flukeRootIdx === -1) flukeRootIdx = i;
    }
    expect(peduncleIdx).toBeGreaterThanOrEqual(0);
    expect(flukeRootIdx).toBeGreaterThanOrEqual(0);

    for (let step = 0; step < 20; step++) {
      projectWhaleFrame(geo, DEFAULT_WHALE_CONFIG, buf, step * 0.2, 0, 0, 420, 240);
      const dx = (buf.worldX[flukeRootIdx] ?? 0) - (buf.worldX[peduncleIdx] ?? 0);
      const dy = (buf.worldY[flukeRootIdx] ?? 0) - (buf.worldY[peduncleIdx] ?? 0);
      expect(Math.hypot(dx, dy)).toBeLessThan(0.14);
    }
  });
});
