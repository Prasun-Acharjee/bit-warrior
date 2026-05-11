// src/audio/sfxPresets.ts

export type SfxKind =
  | 'cardHover'
  | 'cardPlayAttack'
  | 'cardPlaySkill'
  | 'cardPlayPower'
  | 'enemyHit'
  | 'playerHit'
  | 'block'
  | 'statusApply'
  | 'battleWon'
  | 'battleLost';

export interface SfxPreset {
  frequency: number;            // base frequency in Hz
  type: OscillatorType;         // 'sine' | 'square' | 'sawtooth' | 'triangle'
  durationMs: number;
  gain: number;                 // 0..1
  /** Optional pitch sweep: target frequency to reach by end of envelope. */
  sweep?: number;
}

export const sfxPresets: Record<SfxKind, SfxPreset> = {
  cardHover:       { frequency: 880,  type: 'sine',     durationMs: 60,  gain: 0.05 },
  cardPlayAttack:  { frequency: 220,  type: 'square',   durationMs: 120, gain: 0.18, sweep: 110 },
  cardPlaySkill:   { frequency: 440,  type: 'triangle', durationMs: 140, gain: 0.16, sweep: 660 },
  cardPlayPower:   { frequency: 330,  type: 'sawtooth', durationMs: 200, gain: 0.18, sweep: 110 },
  enemyHit:        { frequency: 660,  type: 'square',   durationMs: 90,  gain: 0.22, sweep: 440 },
  playerHit:       { frequency: 110,  type: 'sawtooth', durationMs: 180, gain: 0.30, sweep: 55  },
  block:           { frequency: 880,  type: 'triangle', durationMs: 100, gain: 0.18, sweep: 1320 },
  statusApply:     { frequency: 660,  type: 'sine',     durationMs: 220, gain: 0.15, sweep: 220 },
  battleWon:       { frequency: 523,  type: 'triangle', durationMs: 600, gain: 0.25, sweep: 1047 },
  battleLost:      { frequency: 220,  type: 'sawtooth', durationMs: 800, gain: 0.30, sweep: 55  },
};
