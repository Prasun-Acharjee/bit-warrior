import { describe, it, expect, beforeEach } from 'vitest';
import { loadSave, writeSave, SAVE_KEY } from '../../src/engine/save';
import type { SaveData } from '../../src/engine/types';

const validSave: SaveData = {
  schemaVersion: 1,
  run: {
    schemaVersion: 1, worldIndex: 0, battleIndex: 0,
    player: { hp: 70, maxHp: 70 },
    deck: ['BIT_FLIP'], unlockedCards: [],
  },
  meta: {
    bossesDefeated: [], audioEnabled: true, musicVolume: 0.3, sfxVolume: 0.5, tutorialSeen: false,
  },
};

beforeEach(() => {
  localStorage.clear();
});

describe('save', () => {
  it('writeSave then loadSave round-trips data', () => {
    writeSave(validSave);
    const loaded = loadSave();
    expect(loaded).toEqual(validSave);
  });

  it('loadSave returns null when no save exists', () => {
    expect(loadSave()).toBeNull();
  });

  it('loadSave archives malformed JSON and returns null', () => {
    localStorage.setItem(SAVE_KEY, '{not valid json');
    const loaded = loadSave();
    expect(loaded).toBeNull();
    // Archive key should exist
    const archiveKeys = Object.keys(localStorage).filter(k => k.startsWith(`${SAVE_KEY}:corrupt:`));
    expect(archiveKeys).toHaveLength(1);
  });

  it('loadSave archives wrong schemaVersion and returns null', () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ schemaVersion: 999, run: null, meta: {} }));
    const loaded = loadSave();
    expect(loaded).toBeNull();
    const archiveKeys = Object.keys(localStorage).filter(k => k.startsWith(`${SAVE_KEY}:corrupt:`));
    expect(archiveKeys).toHaveLength(1);
  });

  it('writeSave does not throw on quota errors (mocked)', () => {
    const original = localStorage.setItem;
    localStorage.setItem = () => { throw new DOMException('quota'); };
    try {
      expect(() => writeSave(validSave)).not.toThrow();
    } finally {
      localStorage.setItem = original;
    }
  });
});
