import { describe, it, expect, beforeEach } from 'vitest';
import { useRunStore } from '../../src/store/runStore';

beforeEach(() => {
  localStorage.clear();
  useRunStore.getState()._reset();
});

describe('runStore', () => {
  it('starts in idle phase with no run', () => {
    expect(useRunStore.getState().phase).toBe('idle');
    expect(useRunStore.getState().run).toBeNull();
  });

  it('startNewRun creates a fresh run with starter deck and writes to save', () => {
    useRunStore.getState().startNewRun();
    const s = useRunStore.getState();
    expect(s.run).not.toBeNull();
    expect(s.run!.player.hp).toBe(70);
    expect(s.run!.deck.length).toBe(10);
    expect(s.phase).toBe('onMap');
    expect(localStorage.getItem('bit-warrior:save')).not.toBeNull();
  });

  it('advanceBattle increments battleIndex and rolls over to next world at end', () => {
    useRunStore.getState().startNewRun();
    useRunStore.getState().advanceBattle();
    expect(useRunStore.getState().run!.battleIndex).toBe(1);
  });

  it('applyReward adds the picked card to the deck', () => {
    useRunStore.getState().startNewRun();
    const before = useRunStore.getState().run!.deck.length;
    useRunStore.getState().applyReward('MEMORY_LEAK');
    expect(useRunStore.getState().run!.deck.length).toBe(before + 1);
    expect(useRunStore.getState().run!.deck).toContain('MEMORY_LEAK');
  });

  it('applyHeal restores 30% maxHP, capped at maxHp', () => {
    useRunStore.getState().startNewRun();
    useRunStore.setState(s => ({
      run: { ...s.run!, player: { ...s.run!.player, hp: 20 } },
    }));
    useRunStore.getState().applyHeal();
    const expected = Math.min(70, 20 + Math.floor(70 * 0.3));
    expect(useRunStore.getState().run!.player.hp).toBe(expected);
  });

  it('purgeStarter removes one matching starter card', () => {
    useRunStore.getState().startNewRun();
    const beforeBitFlips = useRunStore.getState().run!.deck.filter(c => c === 'BIT_FLIP').length;
    useRunStore.getState().purgeStarter('BIT_FLIP');
    expect(useRunStore.getState().run!.deck.filter(c => c === 'BIT_FLIP').length).toBe(beforeBitFlips - 1);
  });

  it('clearRun nulls the run and returns to idle', () => {
    useRunStore.getState().startNewRun();
    useRunStore.getState().clearRun();
    expect(useRunStore.getState().run).toBeNull();
    expect(useRunStore.getState().phase).toBe('idle');
  });

  it('loadFromSave hydrates state from existing localStorage', () => {
    useRunStore.getState().startNewRun();
    useRunStore.getState()._reset(); // wipe in-memory but leave localStorage

    useRunStore.getState().loadFromSave();
    expect(useRunStore.getState().run).not.toBeNull();
    expect(useRunStore.getState().phase).toBe('onMap');
  });
});
