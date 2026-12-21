// Procedural WebAudio: no audio files, every sound is synthesised.
// A soft night-garden bed (crickets + low pad) under tactile UI sounds.
let ctx = null;
let master = null;
let ambienceOn = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startAmbience();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

function startAmbience() {
  if (!ctx || ambienceOn) return;
  ambienceOn = true;
  // Low pad: two detuned triangles a fifth apart, very quiet.
  for (const freq of [110, 164.8]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.value = 0.012;
    osc.connect(gain).connect(master);
    osc.start();
  }
  // Crickets: short high chirps on an irregular timer.
  const chirp = () => {
    if (!ctx) return;
    const base = 4200 + Math.random() * 600;
    for (let i = 0; i < 3; i++) tone(base, 0.05, 'sine', 0.015, null, i * 0.09);
    setTimeout(chirp, 1400 + Math.random() * 2600);
  };
  setTimeout(chirp, 800);
}

export const sfx = {
  hover() { tone(880, 0.04, 'sine', 0.03); },
  click() { tone(660, 0.06, 'square', 0.05, 440); noiseBurst(0.03, 0.04, 2400); },
  dialTick() { tone(1200, 0.03, 'square', 0.06); noiseBurst(0.02, 0.05, 3200); },
  keyBeep() { tone(1046, 0.09, 'sine', 0.12); },
  denied() { tone(196, 0.22, 'sawtooth', 0.1, 147); tone(147, 0.3, 'sawtooth', 0.08, 110, 0.08); },
  pickup() { tone(784, 0.1, 'triangle', 0.16); tone(1175, 0.16, 'triangle', 0.16, null, 0.07); },
  unlock() {
    noiseBurst(0.08, 0.16, 900);
    tone(523, 0.14, 'triangle', 0.2, null, 0.02);
    tone(659, 0.14, 'triangle', 0.2, null, 0.1);
    tone(784, 0.24, 'triangle', 0.22, null, 0.18);
    tone(1046, 0.34, 'sine', 0.18, null, 0.27);
  },
  crank() {
    for (let i = 0; i < 5; i++) noiseBurst(0.05, 0.1, 700 + i * 160, i * 0.13);
    tone(330, 0.7, 'triangle', 0.08, 494, 0.1);
  },
  shimmer() {
    for (let i = 0; i < 6; i++) tone(1568 + i * 262, 0.22, 'sine', 0.07, null, i * 0.09);
  },
  escape() {
    for (const [i, f] of [523, 659, 784, 1046, 1318].entries()) {
      tone(f, 0.4, 'triangle', 0.2, null, i * 0.13);
    }
    noiseBurst(0.5, 0.05, 5200, 0.2);
  },
};
