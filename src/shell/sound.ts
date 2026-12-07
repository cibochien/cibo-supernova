let sharedAudioCtx: AudioContext | null = null;

/**
 * Multi-sampled 音高微調（±3.5%）：參考 Josh W. Comeau / SND.dev 觸覺設計，
 * 讓連續點擊與步進聽起來自然有機、消除機械重複感（O(1) 時間／空間，零外部音檔）。
 */
function jitterFreq(baseHz: number, range = 0.035): number {
  const factor = 1 + (Math.random() * 2 - 1) * range;
  return baseHz * factor;
}

export type ToneKind = 'step' | 'found' | 'not-found' | 'swap' | 'delete';
export type UiSoundLayer = 'shell' | 'tab' | 'action' | 'danger';

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const AudioCtx = window.AudioContext;
  if (!AudioCtx) {
    return null;
  }
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

function playNote(
  ctx: AudioContext,
  frequency: number,
  durationSec: number,
  startOffsetSec: number,
  type: OscillatorType,
  gainPeak: number,
): void {
  const safePeak = Math.min(0.38, Math.max(0.001, gainPeak));
  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(safePeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.025);
}

/**
 * 使用瀏覽器原生 Web Audio API 合成清脆明顯的提示音（零外部音檔依賴）。
 * @param kind 音效種類
 * @param stepIndex 目前步數（用於五聲音階音高變化）
 * @param volume 音量比例 0 ~ 1（預設 0.7）
 */
export function playStepTone(
  kind: ToneKind,
  stepIndex = 0,
  volume = 0.7,
): void {
  if (volume <= 0) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const v = Math.min(1, Math.max(0, volume));

  if (kind === 'found') {
    playNote(ctx, 587.33, 0.16, 0, 'triangle', 0.28 * v); // D5
    playNote(ctx, 880, 0.28, 0.11, 'triangle', 0.32 * v); // A5
    playNote(ctx, 1174.66, 0.3, 0.11, 'sine', 0.14 * v); // D6 泛音
    return;
  }

  if (kind === 'not-found') {
    playNote(ctx, 246.94, 0.18, 0, 'sawtooth', 0.16 * v);
    playNote(ctx, 196, 0.28, 0.16, 'sawtooth', 0.16 * v);
    return;
  }

  if (kind === 'swap') {
    playNote(ctx, 440, 0.11, 0, 'triangle', 0.24 * v);
    playNote(ctx, 659.25, 0.14, 0.07, 'triangle', 0.26 * v);
    return;
  }

  if (kind === 'delete') {
    playNote(ctx, 493.88, 0.12, 0, 'triangle', 0.24 * v);
    playNote(ctx, 329.63, 0.2, 0.09, 'triangle', 0.22 * v);
    return;
  }

  // 五聲音階循環 + 泛音 + 微幅音高抖動，讓走訪步進清脆自然
  const pentatonic = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const baseFreq = pentatonic[stepIndex % pentatonic.length] ?? 523.25;
  const freq = jitterFreq(baseFreq, 0.015);
  playNote(ctx, freq, 0.14, 0, 'triangle', 0.24 * v);
  playNote(ctx, freq * 2, 0.09, 0, 'sine', 0.08 * v);
}

/**
 * 輕脆短促的按鍵觸感音（約 25ms），與動畫五聲音階明顯區隔。
 */
export function playUiClick(volume = 0.7): void {
  if (volume <= 0) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const v = Math.min(1, Math.max(0, volume));
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(jitterFreq(1150, 0.035), now);
  osc.frequency.exponentialRampToValueAtTime(jitterFreq(420, 0.035), now + 0.024);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.12 * v, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.03);
}

/**
 * 參考 SND.dev / Soft Snap 的低頻「軟卡榫」觸覺音（約 18ms），適合機械鍵帽、切頁籤與連線對齊。
 */
export function playSoftSnap(volume = 0.7): void {
  if (volume <= 0) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  const v = Math.min(1, Math.max(0, volume));
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(jitterFreq(340, 0.035), now);
  osc.frequency.exponentialRampToValueAtTime(jitterFreq(130, 0.035), now + 0.018);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.16 * v, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.024);
}

/**
 * Layer 1（頂部殼層／全域開關）：清脆通透的水晶玻璃微滴答（約 16ms）。
 */
export function playShellTick(volume = 0.7): void {
  if (volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const v = Math.min(1, Math.max(0, volume));
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(jitterFreq(1480, 0.03), now);
  osc.frequency.exponentialRampToValueAtTime(jitterFreq(860, 0.03), now + 0.015);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.09 * v, now + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.017);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.02);
}

/**
 * Layer 4（刪除／清空等危險操作）：低沉收斂的觸覺鈍擊音（約 32ms）。
 */
export function playDangerThud(volume = 0.7): void {
  if (volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const v = Math.min(1, Math.max(0, volume));
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(jitterFreq(210, 0.03), now);
  osc.frequency.exponentialRampToValueAtTime(jitterFreq(92, 0.03), now + 0.03);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.18 * v, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.034);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.038);
}

/**
 * 依 UI 層級播放對應的觸覺音效（每層皆具獨特音色與 ±3.5% Multi-sampled 音高微調）。
 */
export function playLayeredUiSound(layer: UiSoundLayer, volume = 0.7): void {
  if (layer === 'shell') {
    playShellTick(volume);
  } else if (layer === 'tab') {
    playSoftSnap(volume);
  } else if (layer === 'danger') {
    playDangerThud(volume);
  } else {
    playUiClick(volume);
  }
}
