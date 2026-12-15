/**
 * Procedural Web Audio API spacecraft sound synthesizer.
 * Zero external audio assets; reacts dynamically to velocity, boost, black-hole gravity,
 * and wormhole transit.
 */

export type AudioBiome = 'deep_space' | 'atmosphere' | 'pulsar' | 'black_hole';

export interface AudioStateInput {
  readonly speedMs: number;
  readonly boost: boolean;
  readonly timeDilationFactor: number;
  readonly wormholeProgress: number;
  readonly biome?: AudioBiome;
  readonly pulsarHz?: number;
}

export class SpaceAudioSynthesizer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private gravOsc: OscillatorNode | null = null;
  private gravGain: GainNode | null = null;
  private padOsc: OscillatorNode | null = null;
  private padGain: GainNode | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.25, this.ctx.currentTime, 0.05);
    }
  }

  public init(): void {
    if (this.ctx || typeof window === 'undefined') return;
    const win = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioCtx = win.AudioContext ?? win.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.value = this.muted ? 0 : 0.25;
    masterGain.connect(ctx.destination);

    // Subtle fusion engine drone
    const engineOsc = ctx.createOscillator();
    engineOsc.type = 'triangle';
    engineOsc.frequency.value = 52;
    const engineGain = ctx.createGain();
    engineGain.gain.value = 0.03;
    engineOsc.connect(engineGain);
    engineGain.connect(masterGain);
    engineOsc.start();

    // Relativistic gravitational / wormhole resonance
    const gravOsc = ctx.createOscillator();
    gravOsc.type = 'sine';
    gravOsc.frequency.value = 38;
    const gravGain = ctx.createGain();
    gravGain.gain.value = 0;
    gravOsc.connect(gravGain);
    gravGain.connect(masterGain);
    gravOsc.start();

    // Slow Roads-inspired biome-reactive warm harmonic pad
    const padOsc = ctx.createOscillator();
    padOsc.type = 'sine';
    padOsc.frequency.value = 196;
    const padGain = ctx.createGain();
    padGain.gain.value = 0;
    padOsc.connect(padGain);
    padGain.connect(masterGain);
    padOsc.start();

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.engineOsc = engineOsc;
    this.engineGain = engineGain;
    this.gravOsc = gravOsc;
    this.gravGain = gravGain;
    this.padOsc = padOsc;
    this.padGain = padGain;
  }

  public update(input: AudioStateInput): void {
    if (!this.ctx || !this.engineOsc || !this.engineGain || !this.gravOsc || !this.gravGain) {
      return;
    }
    if (this.ctx.state === 'suspended' && !this.muted) {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const logSpeed = input.speedMs > 1 ? Math.min(Math.log10(input.speedMs) / 16, 1) : 0;
    const targetFreq = 48 + logSpeed * 85 + (input.boost ? 28 : 0);
    const targetEngineGain = 0.02 + logSpeed * 0.14 + (input.boost ? 0.06 : 0);

    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.08);
    this.engineGain.gain.setTargetAtTime(targetEngineGain, now, 0.08);

    // Increase deep harmonic drone when time dilation drops < 0.95 or inside wormhole
    const dilationIntensity = Math.max(0, 1 - input.timeDilationFactor);
    const wormholeIntensity = Math.sin(input.wormholeProgress * Math.PI);
    const gravIntensity = Math.min(dilationIntensity * 1.4 + wormholeIntensity * 0.8, 1);

    this.gravOsc.frequency.setTargetAtTime(34 + gravIntensity * 62, now, 0.1);
    this.gravGain.gain.setTargetAtTime(gravIntensity * 0.22, now, 0.1);

    if (this.padOsc && this.padGain) {
      const biome = input.biome ?? 'deep_space';
      if (biome === 'atmosphere') {
        this.padOsc.frequency.setTargetAtTime(220, now, 0.25);
        this.padGain.gain.setTargetAtTime(0.06, now, 0.25);
      } else if (biome === 'pulsar') {
        const pulseRate = Math.min(input.pulsarHz ?? 10, 24);
        const pulseMod = 0.5 + 0.5 * Math.sin(now * pulseRate * Math.PI * 2);
        this.padOsc.frequency.setTargetAtTime(330, now, 0.04);
        this.padGain.gain.setTargetAtTime(0.015 + pulseMod * 0.06, now, 0.02);
      } else if (biome === 'black_hole') {
        this.padOsc.frequency.setTargetAtTime(110, now, 0.2);
        this.padGain.gain.setTargetAtTime(0.05, now, 0.2);
      } else {
        this.padOsc.frequency.setTargetAtTime(164.8, now, 0.35);
        this.padGain.gain.setTargetAtTime(0.018, now, 0.35);
      }
    }
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.engineOsc = null;
      this.engineGain = null;
      this.gravOsc = null;
      this.gravGain = null;
      this.padOsc = null;
      this.padGain = null;
    }
  }
}
