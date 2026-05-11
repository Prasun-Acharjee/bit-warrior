import { describe, it, expect } from 'vitest';
import { sfxPresets, type SfxKind } from '../../src/audio/sfxPresets';

const REQUIRED: SfxKind[] = [
  'cardHover',
  'cardPlayAttack',
  'cardPlaySkill',
  'cardPlayPower',
  'enemyHit',
  'playerHit',
  'block',
  'statusApply',
  'battleWon',
  'battleLost',
];

describe('sfxPresets', () => {
  it('exports a preset for every required SfxKind', () => {
    for (const kind of REQUIRED) {
      expect(sfxPresets[kind], `missing preset: ${kind}`).toBeDefined();
    }
  });

  it('every preset has positive frequency, duration, and gain', () => {
    for (const kind of Object.keys(sfxPresets) as SfxKind[]) {
      const p = sfxPresets[kind];
      expect(p.frequency).toBeGreaterThan(0);
      expect(p.durationMs).toBeGreaterThan(0);
      expect(p.gain).toBeGreaterThan(0);
      expect(p.gain).toBeLessThanOrEqual(1);
    }
  });
});
