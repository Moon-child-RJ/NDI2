/* =====================================================================
   Moteur audio du Chrono-Musee (Web Audio API, aucune dependance).
   - Ambiance musee : nappe douce + carillons aleatoires.
   - Salle Rave : boucle Hard-Tech / Acid Techno synthetisee en direct
     (kick sature, charleston, clap, ligne de basse acide 303).
   ===================================================================== */

type Track = 'none' | 'ambient' | 'hardtech';

const BPM = 152;
const STEPS_PER_BEAT = 4;
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_S = 0.12;

// Ligne acide : demi-tons relatifs a La1 (55 Hz). null = silence.
const ACID_PATTERN: (number | null)[] = [0, 0, 12, 0, 3, null, 0, 15, 0, 7, 0, 12, null, 10, 0, 3];
const ACID_ACCENTS = new Set([2, 7, 11, 13]);
const ACID_SLIDES = new Set([3, 9, 14]);

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private distortion: WaveShaperNode | null = null;

  private track: Track = 'none';
  private volume = 0.7;
  private muted = false;

  private schedulerId: number | null = null;
  private nextStepTime = 0;
  private step = 0;
  private bar = 0;
  private acidOsc: OscillatorNode | null = null;
  private acidFilter: BiquadFilterNode | null = null;
  private acidGain: GainNode | null = null;

  private ambientNodes: AudioNode[] = [];
  private chimeTimer: number | null = null;

  private subscribers = new Set<() => void>();

  /* ---------------- Etat public ---------------- */

  get currentTrack(): Track {
    return this.track;
  }
  get isMuted(): boolean {
    return this.muted;
  }
  get currentVolume(): number {
    return this.volume;
  }

  subscribe(fn: () => void): () => void {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }
  private notify() {
    this.subscribers.forEach((fn) => fn());
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  /* ---------------- Initialisation ---------------- */

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.ratio.value = 4;

      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;

      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 256;

      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0;
      this.ambientBus = ctx.createGain();
      this.ambientBus.gain.value = 0;

      this.musicBus.connect(this.master);
      this.ambientBus.connect(this.master);
      this.master.connect(compressor);
      compressor.connect(this.analyser);
      this.analyser.connect(ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(ctx);
      this.distortion = ctx.createWaveShaper();
      this.distortion.curve = this.makeDistortionCurve(38);
      this.distortion.oversample = '2x';
      this.distortion.connect(this.musicBus);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private makeDistortionCurve(amount: number): Float32Array<ArrayBuffer> {
    const n = 1024;
    const curve = new Float32Array(new ArrayBuffer(n * 4));
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  /* ---------------- Controles ---------------- */

  setVolume(value: number) {
    this.volume = Math.min(1, Math.max(0, value));
    if (this.master && this.ctx && !this.muted) {
      this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
    this.notify();
  }

  setMuted(value: boolean) {
    this.muted = value;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(value ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
    this.notify();
  }

  toggleMute() {
    this.setMuted(!this.muted);
  }

  /** Coupe tout instantanement (sortie de la salle Rave). */
  stopAll() {
    this.stopHardTech();
    this.stopAmbient();
    this.track = 'none';
    this.notify();
  }

  /* ---------------- Ambiance musee ---------------- */

  playAmbient() {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientBus) return;
    this.stopHardTech();
    if (this.track === 'ambient') return;
    this.track = 'ambient';

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    filter.connect(this.ambientBus);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 400;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();

    const pad = [110, 164.81, 220.5, 277.18].map((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (i - 1.5) * 6;
      const g = ctx.createGain();
      g.gain.value = 0.05;
      osc.connect(g).connect(filter);
      osc.start();
      return [osc, g] as const;
    });

    this.ambientNodes = [filter, lfo, lfoGain, ...pad.flat()];
    this.ambientBus.gain.cancelScheduledValues(ctx.currentTime);
    this.ambientBus.gain.setValueAtTime(0, ctx.currentTime);
    this.ambientBus.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 2.5);

    const chime = () => {
      if (!this.ctx || !this.ambientBus || this.track !== 'ambient') return;
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = notes[Math.floor(Math.random() * notes.length)];
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
      osc.connect(g).connect(this.ambientBus);
      osc.start(t);
      osc.stop(t + 3.6);
    };
    this.chimeTimer = window.setInterval(chime, 4200);
    this.notify();
  }

  private stopAmbient() {
    if (this.chimeTimer !== null) {
      clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
    this.ambientNodes.forEach((node) => {
      if (node instanceof OscillatorNode) {
        try {
          node.stop();
        } catch {
          /* deja arrete */
        }
      }
      node.disconnect();
    });
    this.ambientNodes = [];
    if (this.ambientBus && this.ctx) {
      this.ambientBus.gain.cancelScheduledValues(this.ctx.currentTime);
      this.ambientBus.gain.setValueAtTime(0, this.ctx.currentTime);
    }
    if (this.track === 'ambient') this.track = 'none';
  }

  /* ---------------- Hard-Tech / Acid ---------------- */

  playHardTech() {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicBus || !this.distortion) return;
    this.stopAmbient();
    if (this.track === 'hardtech') return;
    this.track = 'hardtech';

    this.musicBus.gain.cancelScheduledValues(ctx.currentTime);
    this.musicBus.gain.setValueAtTime(0.9, ctx.currentTime);

    // Voix acide persistante (permet les glissandos)
    this.acidOsc = ctx.createOscillator();
    this.acidOsc.type = 'sawtooth';
    this.acidOsc.frequency.value = 55;
    this.acidFilter = ctx.createBiquadFilter();
    this.acidFilter.type = 'lowpass';
    this.acidFilter.Q.value = 17;
    this.acidFilter.frequency.value = 300;
    this.acidGain = ctx.createGain();
    this.acidGain.gain.value = 0;
    this.acidOsc.connect(this.acidFilter).connect(this.acidGain).connect(this.distortion);
    this.acidOsc.start();

    this.step = 0;
    this.bar = 0;
    this.nextStepTime = ctx.currentTime + 0.05;
    this.schedulerId = window.setInterval(() => this.scheduler(), LOOKAHEAD_MS);
    this.notify();
  }

  private stopHardTech() {
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.acidOsc) {
      try {
        this.acidOsc.stop();
      } catch {
        /* deja arrete */
      }
      this.acidOsc.disconnect();
      this.acidOsc = null;
    }
    this.acidFilter?.disconnect();
    this.acidGain?.disconnect();
    this.acidFilter = null;
    this.acidGain = null;
    if (this.musicBus && this.ctx) {
      // Coupure instantanee demandee par le cahier des charges
      this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicBus.gain.setValueAtTime(0, this.ctx.currentTime);
    }
    if (this.track === 'hardtech') this.track = 'none';
  }

  private scheduler() {
    if (!this.ctx) return;
    const stepDuration = 60 / BPM / STEPS_PER_BEAT;
    while (this.nextStepTime < this.ctx.currentTime + SCHEDULE_AHEAD_S) {
      this.scheduleStep(this.step, this.nextStepTime, stepDuration);
      this.nextStepTime += stepDuration;
      this.step = (this.step + 1) % 16;
      if (this.step === 0) this.bar++;
    }
  }

  private scheduleStep(step: number, t: number, stepDuration: number) {
    if (step % 4 === 0) this.kick(t);
    if (step % 4 === 2) this.hat(t, 0.16, 0.05);
    if (step % 2 === 1) this.hat(t, 0.05, 0.02);
    if (step === 4 || step === 12) this.clap(t);
    // Rafale de toms en fin de phrase de 4 mesures
    if (this.bar % 4 === 3 && step >= 12) this.kick(t, 0.5);
    this.acid(step, t, stepDuration);
  }

  private kick(t: number, level = 1) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(170, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(1.1 * level, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(g).connect(this.distortion!);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  private hat(t: number, level: number, decay: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + decay);
    src.connect(hp).connect(g).connect(this.musicBus!);
    src.start(t);
    src.stop(t + decay + 0.02);
  }

  private clap(t: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1600;
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    [0, 0.012, 0.024].forEach((offset) => {
      g.gain.setValueAtTime(0.45, t + offset);
      g.gain.exponentialRampToValueAtTime(0.05, t + offset + 0.01);
    });
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    src.connect(bp).connect(g).connect(this.musicBus!);
    src.start(t);
    src.stop(t + 0.22);
  }

  private acid(step: number, t: number, stepDuration: number) {
    if (!this.acidOsc || !this.acidFilter || !this.acidGain) return;
    const note = ACID_PATTERN[step];
    const gain = this.acidGain.gain;
    if (note === null) {
      gain.setTargetAtTime(0, t, 0.01);
      return;
    }
    const freq = 55 * Math.pow(2, note / 12);
    const slide = ACID_SLIDES.has(step);
    if (slide) this.acidOsc.frequency.linearRampToValueAtTime(freq, t + stepDuration * 0.8);
    else this.acidOsc.frequency.setValueAtTime(freq, t);

    const accent = ACID_ACCENTS.has(step);
    // Le filtre s'ouvre progressivement sur 8 mesures, comme un knob tourne a la main
    const sweep = 0.5 + 0.5 * Math.sin((this.bar * 16 + step) / 40);
    const peak = 500 + sweep * 2600 + (accent ? 900 : 0);
    const f = this.acidFilter.frequency;
    f.cancelScheduledValues(t);
    f.setValueAtTime(peak, t);
    f.exponentialRampToValueAtTime(220, t + stepDuration * 0.9);

    gain.cancelScheduledValues(t);
    gain.setValueAtTime(accent ? 0.34 : 0.22, t);
    if (!slide) gain.setTargetAtTime(0.02, t + stepDuration * 0.6, 0.02);
  }
}

export const audioEngine = new AudioEngine();
