// src/audio/AudioManager.ts
import { sfxPresets, type SfxKind } from './sfxPresets';

export type MusicTrack = 'battle' | 'boss';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private currentMusicStop: (() => void) | null = null;
  private currentTrack: MusicTrack | null = null;

  private muted = false;
  private sfxVolumeMul = 0.5;
  private musicVolumeMul = 0.3;

  /** Must be called from within a user gesture (browsers block AudioContext otherwise). */
  start(): void {
    if (this.ctx) return;
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.muted ? 0 : this.sfxVolumeMul;
      this.musicGain.gain.value = this.muted ? 0 : this.musicVolumeMul;
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
    } catch {
      // Audio unavailable — game still plays in silence.
      this.ctx = null;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.sfxGain) this.sfxGain.gain.value = muted ? 0 : this.sfxVolumeMul;
    if (this.musicGain) this.musicGain.gain.value = muted ? 0 : this.musicVolumeMul;
  }

  setSfxVolume(v: number): void {
    this.sfxVolumeMul = Math.max(0, Math.min(1, v));
    if (this.sfxGain && !this.muted) this.sfxGain.gain.value = this.sfxVolumeMul;
  }

  setMusicVolume(v: number): void {
    this.musicVolumeMul = Math.max(0, Math.min(1, v));
    if (this.musicGain && !this.muted) this.musicGain.gain.value = this.musicVolumeMul;
  }

  playSfx(kind: SfxKind): void {
    if (!this.ctx || !this.sfxGain) return;
    const preset = sfxPresets[kind];
    if (!preset) return;

    const now = this.ctx.currentTime;
    const dur = preset.durationMs / 1000;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = preset.type;
    osc.frequency.setValueAtTime(preset.frequency, now);
    if (preset.sweep !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, preset.sweep), now + dur);
    }

    env.gain.setValueAtTime(0, now);
    env.gain.linearRampToValueAtTime(preset.gain, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playMusic(track: MusicTrack): void {
    if (!this.ctx || !this.musicGain) return;
    if (this.currentTrack === track) return;
    this.stopMusic();

    // Simple ambient drone: a few detuned oscillators feeding into a slow LFO-modulated gain.
    const ctx = this.ctx;
    const root = track === 'battle' ? 110 : 73.42; // A2 vs D2
    const intervals = track === 'battle' ? [1, 1.5, 2.0] : [1, 1.5, 1.78, 2.5];
    const oscs: OscillatorNode[] = [];
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const mix = ctx.createGain();

    mix.gain.value = 0.25;
    mix.connect(this.musicGain);

    lfo.frequency.value = track === 'battle' ? 0.13 : 0.21;
    lfoGain.gain.value = 0.06;
    lfo.connect(lfoGain).connect(mix.gain);

    for (const ratio of intervals) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = root * ratio;
      osc.connect(mix);
      osc.start();
      oscs.push(osc);
    }
    lfo.start();

    this.currentTrack = track;
    this.currentMusicStop = (): void => {
      const stopAt = ctx.currentTime + 0.2;
      mix.gain.exponentialRampToValueAtTime(0.0001, stopAt);
      for (const o of oscs) o.stop(stopAt);
      lfo.stop(stopAt);
    };
  }

  stopMusic(): void {
    if (this.currentMusicStop) {
      this.currentMusicStop();
      this.currentMusicStop = null;
      this.currentTrack = null;
    }
  }
}
