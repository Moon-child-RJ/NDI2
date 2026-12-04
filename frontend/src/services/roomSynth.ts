import type { MusicPreset } from '../data/roomMusicData';

/* =====================================================================
   Synthetiseur des salles : joue un preset de data/roomMusicData.ts en
   boucle (nappe, basse, melodie, batterie, echo). Tout est genere en
   Web Audio, sans fichier son.
   ===================================================================== */

const LOOKAHEAD_MS = 25;
const AHEAD_S = 0.12;
const midiToHz = (note: number) => 440 * Math.pow(2, (note - 69) / 12);
const hit = (pattern: string | undefined, step: number) => !!pattern && pattern[step % pattern.length] === 'x';

export class RoomSynth {
  private timer: number | null = null;
  private next = 0;
  private step = 0;
  private bar = 0;
  private bus: GainNode;
  private dry: GainNode;
  private echo: DelayNode;
  private feedback: GainNode;

  constructor(
    private ctx: AudioContext,
    out: AudioNode,
    private noise: AudioBuffer,
    private preset: MusicPreset,
  ) {
    this.bus = ctx.createGain();
    this.bus.gain.value = 0;
    this.dry = ctx.createGain();
    this.echo = ctx.createDelay(1.5);
    this.echo.delayTime.value = (60 / preset.bpm) * 0.75;
    this.feedback = ctx.createGain();
    this.feedback.gain.value = preset.delay ?? 0;
    const wet = ctx.createGain();
    wet.gain.value = (preset.delay ?? 0) * 0.9;
    this.dry.connect(this.bus);
    this.dry.connect(this.echo);
    this.echo.connect(this.feedback).connect(this.echo);
    this.echo.connect(wet).connect(this.bus);
    this.bus.connect(out);
  }

  start() {
    const t = this.ctx.currentTime;
    this.bus.gain.setValueAtTime(0, t);
    this.bus.gain.linearRampToValueAtTime(1, t + 1.2);
    this.next = t + 0.08;
    this.timer = window.setInterval(() => this.schedule(), LOOKAHEAD_MS);
  }

  /** Fondu de sortie rapide puis deconnexion. */
  stop() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    const t = this.ctx.currentTime;
    this.bus.gain.cancelScheduledValues(t);
    this.bus.gain.setValueAtTime(this.bus.gain.value, t);
    this.bus.gain.linearRampToValueAtTime(0, t + 0.25);
    const bus = this.bus;
    window.setTimeout(() => bus.disconnect(), 2500);
  }

  private schedule() {
    const stepDur = 60 / this.preset.bpm / 4;
    while (this.next < this.ctx.currentTime + AHEAD_S) {
      const swing = this.step % 2 === 1 ? (this.preset.swing ?? 0) * stepDur * 2 : 0;
      this.play(this.step, this.next + swing, stepDur);
      this.next += stepDur;
      this.step = (this.step + 1) % 16;
      if (this.step === 0) this.bar++;
    }
  }

  private play(step: number, t: number, stepDur: number) {
    const p = this.preset;
    const chord = p.chords[this.bar % p.chords.length];
    if (step === 0 && p.pad) this.pad(chord, t, stepDur * 16);
    const b = p.bass?.steps[step];
    if (p.bass && b !== null && b !== undefined) this.tone(p.bass.wave, midiToHz(chord[0] - 12 + b), t, stepDur * 1.8, p.bass.gain ?? 0.2, 700);
    const l = p.lead?.steps[step];
    if (p.lead && l !== null && l !== undefined) {
      const note = chord[l % chord.length] + 12 * Math.floor(l / chord.length) + 12 * (p.lead.octave ?? 0);
      this.tone(p.lead.wave, midiToHz(note), t, p.lead.decay ?? 0.25, p.lead.gain ?? 0.08, 3200);
    }
    const d = p.drums;
    if (!d) return;
    if (hit(d.kick, step)) this.kick(t);
    if (hit(d.snare, step)) this.snare(t);
    if (hit(d.hat, step)) this.noiseHit(t, 'highpass', 8000, 0.05, step % 4 === 2 ? 0.09 : 0.05);
    if (hit(d.perc, step)) this.perc(t, step);
  }

  private tone(wave: OscillatorType, freq: number, t: number, length: number, peak: number, cutoff: number) {
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.value = freq;
    lp.type = 'lowpass';
    lp.frequency.value = cutoff;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(lp).connect(g).connect(this.dry);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }

  private pad(chord: number[], t: number, length: number) {
    const p = this.preset.pad!;
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    lp.type = 'lowpass';
    lp.frequency.value = p.cutoff ?? 1200;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(p.gain ?? 0.05, t + Math.min(0.8, length * 0.3));
    g.gain.setValueAtTime(p.gain ?? 0.05, t + length * 0.8);
    g.gain.linearRampToValueAtTime(0.0001, t + length);
    lp.connect(g).connect(this.dry);
    chord.forEach((n, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = p.wave;
      osc.frequency.value = midiToHz(n);
      osc.detune.value = i % 2 ? 5 : -5;
      osc.connect(lp);
      osc.start(t);
      osc.stop(t + length + 0.05);
    });
  }

  private kick(t: number) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.7, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(g).connect(this.bus);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  private snare(t: number) {
    this.noiseHit(t, 'bandpass', 1800, 0.14, 0.22);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(160, t + 0.08);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g).connect(this.dry);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  private perc(t: number, step: number) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = step % 8 < 4 ? 1320 : 990;
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(g).connect(this.dry);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  private noiseHit(t: number, type: BiquadFilterType, freq: number, decay: number, peak: number) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + decay);
    src.connect(f).connect(g).connect(this.dry);
    src.start(t, Math.random() * 0.5);
    src.stop(t + decay + 0.02);
  }
}
