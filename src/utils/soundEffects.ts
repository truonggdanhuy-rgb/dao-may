// Lightweight Web Audio API sound synthesizer for Đảo Mây (zero external audio files)

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/** Crisp woody axe chop ("bổ gỗ") */
export function playWoodChopSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // 1) Hollow trunk thump
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(180, now);
  osc.frequency.exponentialRampToValueAtTime(68, now + 0.11);
  gain.gain.setValueAtTime(0.18, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.13);

  // 2) Short bark snap
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.065);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1100, now);
  filter.Q.value = 1.5;
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.12, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.065);
}

/** Realistic pickaxe-on-stone clash + dry stone crack ("va vào nhau") */
export function playRockMineSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  // 1) Hard stone-impact transient (two tight inharmonic partials, very brief & balanced)
  const partials = [
    { startFreq: 1920, endFreq: 1180, vol: 0.055, dur: 0.055 },
    { startFreq: 2860, endFreq: 1740, vol: 0.038, dur: 0.045 },
  ];
  for (const p of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(p.startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(p.endFreq, now + p.dur);
    g.gain.setValueAtTime(p.vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + p.dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + p.dur + 0.01);
  }

  // 2) Low rock thud (solid boulder mass)
  const thud = ctx.createOscillator();
  const tGain = ctx.createGain();
  thud.type = 'sine';
  thud.frequency.setValueAtTime(145, now);
  thud.frequency.exponentialRampToValueAtTime(58, now + 0.075);
  tGain.gain.setValueAtTime(0.14, now);
  tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  thud.connect(tGain);
  tGain.connect(ctx.destination);
  thud.start(now);
  thud.stop(now + 0.085);

  // 3) Dry stone crack & tiny pebble scatter
  const crack = ctx.createBufferSource();
  crack.buffer = createNoiseBuffer(ctx, 0.075);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2200, now);
  bp.Q.value = 1.6;
  const cGain = ctx.createGain();
  cGain.gain.setValueAtTime(0.11, now);
  cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
  crack.connect(bp);
  bp.connect(cGain);
  cGain.connect(ctx.destination);
  crack.start(now);
  crack.stop(now + 0.075);
}

/** Cheerful ascending pop chime when an item flies into the backpack */
export function playPickupSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const notes = [587.33, 880]; // D5 -> A5
  notes.forEach((freq, idx) => {
    const start = now + idx * 0.055;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.11, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.14);
  });
}

/** Wooden snap when a tool's durability reaches 0 */
export function playToolBreakSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(90, now + 0.16);
  gain.gain.setValueAtTime(0.1, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.18);

  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.12);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.13, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  noise.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.12);
}

/** Warm anvil hammer + chime when forging a tool at Bruno's */
export function playCraftSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  [0, 0.14].forEach((offset) => {
    const t = now + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(480, t + 0.1);
    gain.gain.setValueAtTime(0.13, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  });

  const chime = ctx.createOscillator();
  const cGain = ctx.createGain();
  chime.type = 'sine';
  chime.frequency.setValueAtTime(1046.5, now + 0.27);
  cGain.gain.setValueAtTime(0.1, now + 0.27);
  cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
  chime.connect(cGain);
  cGain.connect(ctx.destination);
  chime.start(now + 0.27);
  chime.stop(now + 0.46);
}
