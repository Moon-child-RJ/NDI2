import { audioEngine } from './audioEngine';

/* =====================================================================
   Effets sonores retro du Labyrinthe des Archives Oubliees, synthetises
   en Web Audio (aucun fichier audio). Ils suivent la coupure du son du HUD.
   ===================================================================== */

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let noise: AudioBuffer | null = null;

function context(): AudioContext | null {
  if (audioEngine.isMuted) return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    out = ctx.createGain();
    out.gain.value = 0.35;
    out.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(type: OscillatorType, from: number, to: number, duration: number, volume = 0.3, delay = 0) {
  const c = context();
  if (!c || !out) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + duration);
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + duration + 0.02);
}

function burst(duration: number, freq: number, volume = 0.3) {
  const c = context();
  if (!c || !out || !noise) return;
  const t = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = noise;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  src.connect(f).connect(g).connect(out);
  src.start(t);
  src.stop(t + duration);
}

export const mazeSounds = {
  /** Debloque l'audio au premier geste */
  unlock: () => void context(),
  laser: () => tone('square', 1400, 180, 0.12, 0.18),
  wallHit: () => burst(0.08, 900, 0.25),
  wallBreak: () => {
    burst(0.35, 500, 0.4);
    tone('sawtooth', 220, 60, 0.3, 0.15);
  },
  armored: () => {
    tone('square', 220, 200, 0.18, 0.25);
    tone('square', 160, 150, 0.22, 0.2, 0.09);
  },
  cyan: () => {
    tone('triangle', 660, 990, 0.12, 0.25);
    tone('triangle', 990, 1320, 0.14, 0.22, 0.08);
  },
  gold: () => [784, 988, 1175].forEach((f, i) => tone('triangle', f, f, 0.16, 0.2, i * 0.07)),
  /** Alarme d'inversion des commandes */
  alarm: () => [0, 0.22, 0.44].forEach((d) => tone('sawtooth', 880, 440, 0.18, 0.22, d)),
  teleport: () => {
    tone('sine', 200, 1800, 0.35, 0.25);
    tone('sine', 1800, 300, 0.3, 0.15, 0.3);
  },
  reveal: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, 0.22, 0.22, i * 0.08)),
  fragment: () => tone('sine', 1200, 1800, 0.1, 0.2),
  hit: () => {
    tone('square', 300, 90, 0.25, 0.3);
    burst(0.15, 300, 0.25);
  },
  botFire: () => tone('sawtooth', 500, 300, 0.1, 0.06),
  botStun: () => tone('square', 900, 120, 0.25, 0.18),
  victory: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('square', f, f, 0.16, 0.18, i * 0.12)),
  timeout: () => [440, 370, 311, 262].forEach((f, i) => tone('triangle', f, f * 0.98, 0.3, 0.22, i * 0.22)),
};
