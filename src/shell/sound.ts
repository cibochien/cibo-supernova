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

/**
 * 零外部音檔合成「深空超新星鯨魚低鳴」：
 * 透過主頻滑音（148Hz → 188Hz → 90Hz → 116Hz → 72Hz）、次低頻共鳴與柔和泛音，
 * 搭配低通濾波器掃頻，營造空靈深邃的星際鯨吟（約 3.4 秒，O(1) 資源）。
 */
export function playWhaleSong(volume = 0.75): void {
  if (volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const v = Math.min(1, Math.max(0, volume));

  // 深海水下低通衰減 + 喉腔共振峰（Formant）
  const underwaterLp = ctx.createBiquadFilter();
  underwaterLp.type = 'lowpass';
  underwaterLp.Q.setValueAtTime(1.8, now);
  underwaterLp.frequency.setValueAtTime(340, now);
  underwaterLp.frequency.exponentialRampToValueAtTime(760, now + 0.95);
  underwaterLp.frequency.exponentialRampToValueAtTime(260, now + 2.8);
  underwaterLp.frequency.exponentialRampToValueAtTime(170, now + 4.4);

  const formant = ctx.createBiquadFilter();
  formant.type = 'bandpass';
  formant.Q.setValueAtTime(3.2, now);
  formant.frequency.setValueAtTime(240, now);
  formant.frequency.exponentialRampToValueAtTime(520, now + 0.95);
  formant.frequency.exponentialRampToValueAtTime(210, now + 2.7);
  formant.frequency.exponentialRampToValueAtTime(310, now + 3.4);
  formant.frequency.exponentialRampToValueAtTime(160, now + 4.4);

  // 深海多段回音延遲線
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.24 * v, now + 0.55);
  master.gain.setValueAtTime(0.2 * v, now + 1.8);
  master.gain.linearRampToValueAtTime(0.08 * v, now + 2.35);
  master.gain.linearRampToValueAtTime(0.17 * v, now + 2.85);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 4.55);

  const delay = ctx.createDelay(1.2);
  delay.delayTime.setValueAtTime(0.42, now);
  const delay2 = ctx.createDelay(1.2);
  delay2.delayTime.setValueAtTime(0.76, now);
  const feedback = ctx.createGain();
  feedback.gain.setValueAtTime(0.46, now);
  const wetGain = ctx.createGain();
  wetGain.gain.setValueAtTime(0.56, now);

  formant.connect(underwaterLp);
  underwaterLp.connect(master);
  master.connect(ctx.destination);
  master.connect(delay);
  delay.connect(delay2);
  delay2.connect(feedback);
  feedback.connect(delay);
  delay.connect(wetGain);
  delay2.connect(wetGain);
  wetGain.connect(ctx.destination);

  // 自然喉部顫音（Vibrato LFO 4.6 Hz）
  const vibrato = ctx.createOscillator();
  const vibratoDepth = ctx.createGain();
  vibrato.type = 'sine';
  vibrato.frequency.setValueAtTime(4.6, now);
  vibratoDepth.gain.setValueAtTime(3.8, now);
  vibrato.connect(vibratoDepth);

  // 1. 生物聲帶主音（Sawtooth 過共振峰形成真實座頭鯨「嗚—嗷—」質感）
  const vocal = ctx.createOscillator();
  vocal.type = 'sawtooth';
  vocal.frequency.setValueAtTime(118, now);
  vocal.frequency.exponentialRampToValueAtTime(212, now + 0.92);
  vocal.frequency.exponentialRampToValueAtTime(132, now + 2.15);
  vocal.frequency.exponentialRampToValueAtTime(168, now + 2.9);
  vocal.frequency.exponentialRampToValueAtTime(84, now + 4.4);
  vibratoDepth.connect(vocal.frequency);
  vocal.connect(formant);

  // 2. 溫潤胸腔副聲線（Triangle，與主音微差 0.4% 創造厚實合唱感）
  const bodyOsc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  bodyOsc.type = 'triangle';
  bodyGain.gain.setValueAtTime(0.55, now);
  bodyOsc.frequency.setValueAtTime(118.6, now);
  bodyOsc.frequency.exponentialRampToValueAtTime(213.2, now + 0.92);
  bodyOsc.frequency.exponentialRampToValueAtTime(132.5, now + 2.15);
  bodyOsc.frequency.exponentialRampToValueAtTime(168.8, now + 2.9);
  bodyOsc.frequency.exponentialRampToValueAtTime(84.4, now + 4.4);
  bodyOsc.connect(bodyGain);
  bodyGain.connect(underwaterLp);

  // 3. 深海次低頻共鳴（0.5x Sine）
  const subOsc = ctx.createOscillator();
  const subGain = ctx.createGain();
  subOsc.type = 'sine';
  subGain.gain.setValueAtTime(0.45, now);
  subOsc.frequency.setValueAtTime(59, now);
  subOsc.frequency.exponentialRampToValueAtTime(106, now + 0.92);
  subOsc.frequency.exponentialRampToValueAtTime(66, now + 2.15);
  subOsc.frequency.exponentialRampToValueAtTime(84, now + 2.9);
  subOsc.frequency.exponentialRampToValueAtTime(42, now + 4.4);
  subOsc.connect(subGain);
  subGain.connect(underwaterLp);

  vibrato.start(now);
  vocal.start(now);
  bodyOsc.start(now);
  subOsc.start(now);
  vibrato.stop(now + 4.65);
  vocal.stop(now + 4.65);
  bodyOsc.stop(now + 4.65);
  subOsc.stop(now + 4.65);
}

/**
 * 走訪完成／搜尋命中專用「星耀大九和弦完成音效」：
 * 暖厚基音（C4 三角波）疊加清脆上升琶音（C5 → E5 → G5 → B5 → D6），
 * 提供極強且清澈的「任務完成回饋感」（零外部音檔、O(1) 資源）。
 */
export function playCompletionChime(volume = 0.8): void {
  if (volume <= 0) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  const now = ctx.currentTime;
  const v = Math.min(1, Math.max(0, volume));

  // 溫潤底層共鳴基音（C4）
  const padOsc = ctx.createOscillator();
  const padGain = ctx.createGain();
  padOsc.type = 'triangle';
  padOsc.frequency.setValueAtTime(261.63, now);
  padGain.gain.setValueAtTime(0.0001, now);
  padGain.gain.linearRampToValueAtTime(0.14 * v, now + 0.03);
  padGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
  padOsc.connect(padGain);
  padGain.connect(ctx.destination);
  padOsc.start(now);
  padOsc.stop(now + 0.8);

  // 清亮上升星光琶音（C5 → E5 → G5 → B5 → D6）
  const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
  notes.forEach((freq, idx) => {
    const start = now + idx * 0.052;
    const isPeak = idx === notes.length - 1;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isPeak ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    const peakGain = (isPeak ? 0.16 : 0.12) * v;
    const dur = isPeak ? 0.62 : 0.34;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  });
}


/**
 * 中／英文切換「魔法書飛字」原生合成音效：
 * 結合柔和氣流掃頻（翻頁感）與五聲音階豎琴閃爍琶音（O(1) 資源）。
 */
export function playMagicBookLocaleSound(toLocale: 'zh-TW' | 'en', volume = 0.72): void {
  if (volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const v = Math.min(1, Math.max(0, volume));

  // 1. 魔法書翻頁氣流（柔和低頻滑音）
  const whoosh = ctx.createOscillator();
  const whooshGain = ctx.createGain();
  whoosh.type = 'sine';
  whoosh.frequency.setValueAtTime(toLocale === 'en' ? 190 : 260, now);
  whoosh.frequency.exponentialRampToValueAtTime(toLocale === 'en' ? 420 : 170, now + 0.28);
  whooshGain.gain.setValueAtTime(0.0001, now);
  whooshGain.gain.linearRampToValueAtTime(0.12 * v, now + 0.06);
  whooshGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
  whoosh.connect(whooshGain);
  whooshGain.connect(ctx.destination);
  whoosh.start(now);
  whoosh.stop(now + 0.35);

  // 2. 魔法星光豎琴琶音（上行切英文／回旋切中文）
  const notes =
    toLocale === 'en'
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
      : [1046.5, 880.0, 783.99, 659.25, 783.99, 1046.5];

  notes.forEach((freq, idx) => {
    const start = now + 0.04 + idx * 0.065;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(jitterFreq(freq, 0.012), start);

    const dur = idx === notes.length - 1 ? 0.52 : 0.28;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.11 * v, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  });
}
