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

/** Soft line cast whoosh when throwing the fishing bobber */
export function playCastWhooshSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.18);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(520, now);
  filter.frequency.exponentialRampToValueAtTime(1650, now + 0.15);
  filter.Q.value = 1.4;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.11, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.18);
}

/** Plump water plop when the bobber lands on the river */
export function playBobberSplashSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);

  const splash = ctx.createBufferSource();
  splash.buffer = createNoiseBuffer(ctx, 0.14);
  const lp = ctx.createBiquadFilter();
  lp.type = 'bandpass';
  lp.frequency.setValueAtTime(1400, now);
  lp.Q.value = 1.1;
  const sGain = ctx.createGain();
  sGain.gain.setValueAtTime(0.09, now);
  sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  splash.connect(lp);
  lp.connect(sGain);
  sGain.connect(ctx.destination);
  splash.start(now);
  splash.stop(now + 0.14);
}

/** Gentle water bloop on each fish nibble */
export function playFishNibbleSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(640, now + 0.065);
  gain.gain.setValueAtTime(0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.09);
}

/** Alert bite splash chime when a fish pulls the bobber under */
export function playFishBiteSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(980, now + 0.12);
  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.19);

  const splash = ctx.createBufferSource();
  splash.buffer = createNoiseBuffer(ctx, 0.16);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1700, now);
  const sGain = ctx.createGain();
  sGain.gain.setValueAtTime(0.12, now);
  sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  splash.connect(bp);
  bp.connect(sGain);
  sGain.connect(ctx.destination);
  splash.start(now);
  splash.stop(now + 0.16);
}

/** Rhythmic splash pulse while reeling in a struggling fish */
export function playReelSplashSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.11);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1500 + Math.random() * 500, now);
  bp.Q.value = 1.2;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.075, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  noise.connect(bp);
  bp.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.11);
}

/** Happy Animal Crossing-style arpeggio when landing a fish */
export function playCatchFanfareSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    const start = now + idx * 0.07;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.12, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.24);
  });
}

/** Soft airy swish + light ground tap when slamming the bug net */
export function playNetSwingSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.16);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1350, now);
  filter.frequency.exponentialRampToValueAtTime(650, now + 0.14);
  filter.Q.value = 1.3;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.13, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.16);

  const thump = ctx.createOscillator();
  const tGain = ctx.createGain();
  thump.type = 'sine';
  thump.frequency.setValueAtTime(160, now + 0.11);
  thump.frequency.exponentialRampToValueAtTime(75, now + 0.18);
  tGain.gain.setValueAtTime(0.11, now + 0.11);
  tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
  thump.connect(tGain);
  tGain.connect(ctx.destination);
  thump.start(now + 0.11);
  thump.stop(now + 0.2);
}

/** Crisp earthy thud when tilling soil with the hoe */
export function playHoeDigSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.exponentialRampToValueAtTime(58, now + 0.12);
  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.14);

  const grit = ctx.createBufferSource();
  grit.buffer = createNoiseBuffer(ctx, 0.08);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, now);
  filter.Q.value = 1.2;
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.1, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
  grit.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  grit.start(now);
  grit.stop(now + 0.08);
}

/** Gentle sprinkling water sound for the watering can */
export function playWaterPourSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.32);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1950, now);
  bp.frequency.exponentialRampToValueAtTime(1250, now + 0.3);
  bp.Q.value = 0.9;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.09, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.31);
  noise.connect(bp);
  bp.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.32);
}

/** Soft cheerful plop when planting a seed */
export function playPlantSeedSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(660, now + 0.09);
  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

/** Cozy kitchen sizzle + happy chime when cooking a 3D dish */
export function playCookSizzleSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const t = now + i * 0.065;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.19);
  });
}

/** Warm chime when collecting fresh milk or eggs */
export function playLivestockCollectSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const notes = [440, 659.25];
  notes.forEach((freq, i) => {
    const t = now + i * 0.07;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.17);
  });
}

/** Soft airy breeze chime when travelling by Hot Air Balloon */
export function playBalloonWhooshSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const notes = [392.0, 493.88, 587.33, 783.99];
  notes.forEach((freq, i) => {
    const t = now + i * 0.09;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.3);
  });
}

/** Smooth observatory elevator cable hum + ascending/descending sky chimes */
export function playElevatorMoveSound(
  direction: 'up' | 'down',
  durationSec = 3.6,
) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = Math.max(1.2, durationSec);

  // Soft electric winch/wind glide
  const hum = ctx.createOscillator();
  const humGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  hum.type = 'triangle';
  const startFreq = direction === 'up' ? 118 : 196;
  const endFreq = direction === 'up' ? 210 : 112;
  hum.frequency.setValueAtTime(startFreq, now);
  hum.frequency.exponentialRampToValueAtTime(endFreq, now + dur * 0.9);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(420, now);
  humGain.gain.setValueAtTime(0.001, now);
  humGain.gain.linearRampToValueAtTime(0.045, now + 0.25);
  humGain.gain.setValueAtTime(0.04, now + dur * 0.72);
  humGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  hum.connect(filter);
  filter.connect(humGain);
  humGain.connect(ctx.destination);
  hum.start(now);
  hum.stop(now + dur + 0.05);

  // Ascending or descending ethereal crystal steps
  const notes =
    direction === 'up'
      ? [329.63, 392.0, 493.88, 587.33, 659.25]
      : [659.25, 587.33, 493.88, 392.0, 329.63];
  const stepGap = (dur * 0.78) / notes.length;
  notes.forEach((freq, i) => {
    const t = now + 0.14 + i * stepGap;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.055, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.44);
  });
}

/** Crisp double-bell chime when observatory elevator arrives at deck or ground */
export function playElevatorArriveSound(direction: 'up' | 'down') {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = direction === 'up' ? [659.25, 987.77] : [587.33, 440.0];
  notes.forEach((freq, i) => {
    const t = now + i * 0.11;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.095, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.38);
  });
}

export const soundFX = {
  tap: playPickupSound,
  sparkle: playCraftSound,
  enterDoor: playBalloonWhooshSound,
  splash: playWaterPourSound,
  nap: playLivestockCollectSound,
  openBag: playPickupSound,
  equip: playLivestockCollectSound,
  elevatorMove: playElevatorMoveSound,
  elevatorArrive: playElevatorArriveSound,
};
