/**
 * 魔幻星空鯨魚專屬原生 Web Audio 音效（獨立拆檔，避免 sound.ts 膨脹）
 * 1. 流星雨掠過空靈氣流＋星鈴（貫穿整段巡游）
 * 2. 尾拍深海重擊＋星辰爆裂光瀑（右轉加速瞬間）
 */

let sharedCtx: AudioContext | null = null;

function getWhaleAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) sharedCtx = new Ctor();
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

/** 貫穿巡游全程的「咻咻咻」流星掠過破空聲＋輕微星鈴（從開始到結束不間斷） */
export function playMeteorShowerAmbience(durationSec = 8.6, volume = 0.65): () => void {
  if (volume <= 0) return () => {};
  const ctx = getWhaleAudioCtx();
  if (!ctx) return () => {};

  const now = ctx.currentTime;
  const v = Math.min(1, Math.max(0, volume));
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(v, now + 0.3);
  master.gain.setValueAtTime(v, now + Math.max(0.6, durationSec - 0.8));
  master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec + 0.3);

  // 柔和空間回音，讓流星劃過更有遠近立體感
  const echo = ctx.createDelay(1.0);
  echo.delayTime.setValueAtTime(0.28, now);
  const echoFb = ctx.createGain();
  echoFb.gain.setValueAtTime(0.28, now);
  const echoWet = ctx.createGain();
  echoWet.gain.setValueAtTime(0.35, now);

  master.connect(ctx.destination);
  master.connect(echo);
  echo.connect(echoFb);
  echoFb.connect(echo);
  echo.connect(echoWet);
  echoWet.connect(ctx.destination);

  const noiseBuf = createNoiseBuffer(ctx, 1.1);
  const passTimes = [0.15, 0.95, 1.8, 2.65, 3.55, 4.45, 5.3, 6.15, 7.05, 7.85];
  const activeNodes: AudioScheduledSourceNode[] = [];

  passTimes.forEach((offset, idx) => {
    if (offset >= durationSec - 0.25) return;
    const t0 = now + offset;
    const isHero = idx % 3 === 0;

    // 明顯立體的「咻——」高速下墜破空掃頻
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(isHero ? 5.8 : 4.6, t0);
    bp.frequency.setValueAtTime(isHero ? 3600 : 2800 - (idx % 3) * 280, t0);
    bp.frequency.exponentialRampToValueAtTime(460, t0 + (isHero ? 0.78 : 0.62));

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(isHero ? 0.17 : 0.115, t0 + 0.11);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (isHero ? 0.85 : 0.68));

    noise.connect(bp);
    bp.connect(g);
    g.connect(master);
    noise.start(t0);
    noise.stop(t0 + 0.9);
    activeNodes.push(noise);

    // 輕微高頻星軌劃過音
    const whistle = ctx.createOscillator();
    const wGain = ctx.createGain();
    whistle.type = 'sine';
    const startHz = isHero ? 2450 : 1880 + (idx % 4) * 190;
    whistle.frequency.setValueAtTime(startHz, t0 + 0.03);
    whistle.frequency.exponentialRampToValueAtTime(startHz * 0.42, t0 + 0.52);
    wGain.gain.setValueAtTime(0.0001, t0 + 0.03);
    wGain.gain.linearRampToValueAtTime(isHero ? 0.032 : 0.018, t0 + 0.09);
    wGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.56);
    whistle.connect(wGain);
    wGain.connect(master);
    whistle.start(t0 + 0.03);
    whistle.stop(t0 + 0.6);
    activeNodes.push(whistle);
  });

  return () => {
    try {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
      for (const n of activeNodes) {
        try {
          n.stop();
        } catch {
          // 已停止可安全忽略
        }
      }
    } catch {
      // 安全忽略音訊清理例外
    }
  };
}

function createSoftClipCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(256 * 4));
  for (let i = 0; i < 256; i++) {
    const x = (i * 2) / 255 - 1;
    curve[i] = Math.tanh(x * 3.4);
  }
  return curve;
}

/** 尾巴大拍瞬間的硬核「次元空間破碎＋重力重低音衝擊＋雙段空間 Delay 殘響」音效 */
export function playStarburstTailSlap(volume = 0.88): void {
  if (volume <= 0) return;
  const ctx = getWhaleAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const v = Math.min(1, Math.max(0, volume));

  // 雙段交錯空間 Delay 回音匯流排（營造浩瀚空間震碎殘響）
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(1, now);
  bus.connect(ctx.destination);

  const d1 = ctx.createDelay(1.2);
  d1.delayTime.setValueAtTime(0.26, now);
  const d2 = ctx.createDelay(1.2);
  d2.delayTime.setValueAtTime(0.47, now);
  const echoTone = ctx.createBiquadFilter();
  echoTone.type = 'lowpass';
  echoTone.frequency.setValueAtTime(1900, now);
  const fb1 = ctx.createGain();
  fb1.gain.setValueAtTime(0.46, now);
  const wet = ctx.createGain();
  wet.gain.setValueAtTime(0.52, now);

  bus.connect(d1);
  d1.connect(echoTone);
  echoTone.connect(d2);
  d2.connect(fb1);
  fb1.connect(d1);
  d1.connect(wet);
  d2.connect(wet);
  wet.connect(ctx.destination);

  // 1. 過載飽和重力重低音衝擊（延長至 2.2s 餘震）
  const shaper = ctx.createWaveShaper();
  shaper.curve = createSoftClipCurve();
  const subLp = ctx.createBiquadFilter();
  subLp.type = 'lowpass';
  subLp.frequency.setValueAtTime(320, now);
  subLp.frequency.exponentialRampToValueAtTime(62, now + 1.9);

  const dropOsc = ctx.createOscillator();
  const dropGain = ctx.createGain();
  dropOsc.type = 'sawtooth';
  dropOsc.frequency.setValueAtTime(192, now);
  dropOsc.frequency.exponentialRampToValueAtTime(40, now + 0.18);
  dropOsc.frequency.exponentialRampToValueAtTime(24, now + 2.1);
  dropGain.gain.setValueAtTime(0.0001, now);
  dropGain.gain.linearRampToValueAtTime(0.42 * v, now + 0.012);
  dropGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.15);

  dropOsc.connect(shaper);
  shaper.connect(subLp);
  subLp.connect(dropGain);
  dropGain.connect(bus);
  dropOsc.start(now);
  dropOsc.stop(now + 2.2);

  // 2. 瞬間空間撕裂爆破白噪（延長氣浪餘波至 1.4s）
  const crackNoise = ctx.createBufferSource();
  crackNoise.buffer = createNoiseBuffer(ctx, 1.45);
  const crackHp = ctx.createBiquadFilter();
  crackHp.type = 'highpass';
  crackHp.frequency.setValueAtTime(1900, now);
  crackHp.frequency.exponentialRampToValueAtTime(380, now + 1.25);
  const crackGain = ctx.createGain();
  crackGain.gain.setValueAtTime(0.0001, now);
  crackGain.gain.linearRampToValueAtTime(0.32 * v, now + 0.006);
  crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.38);

  crackNoise.connect(crackHp);
  crackHp.connect(crackGain);
  crackGain.connect(bus);
  crackNoise.start(now);
  crackNoise.stop(now + 1.42);

  // 3. 硬核次元玻璃炸裂碎片聲（經空間 Delay 迴盪）
  const shardFreqs = [1940, 2790, 3620, 4890, 2315, 4120, 5680];
  shardFreqs.forEach((freq, idx) => {
    const t0 = now + idx * 0.018;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = idx % 2 === 0 ? 'square' : 'sawtooth';
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.68, t0 + 0.28);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(6.0, t0);
    bp.frequency.setValueAtTime(freq, t0);

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.088 * v, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34 + (idx % 3) * 0.09);

    osc.connect(bp);
    bp.connect(g);
    g.connect(bus);
    osc.start(t0);
    osc.stop(t0 + 0.55);
  });
}
