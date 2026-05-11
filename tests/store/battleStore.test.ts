import { describe, it, expect, beforeEach } from 'vitest';
import { useBattleStore } from '../../src/store/battleStore';
import { useRunStore } from '../../src/store/runStore';
import { fxBus } from '../../src/render/fxBus';

beforeEach(() => {
  localStorage.clear();
  useRunStore.getState()._reset();
  useBattleStore.getState()._reset();
  fxBus._reset();
});

describe('battleStore', () => {
  it('beginBattle initializes combat state from run', () => {
    useRunStore.getState().startNewRun();
    useBattleStore.getState().beginBattle('NULL_PTR');
    const s = useBattleStore.getState();
    expect(s.state).not.toBeNull();
    expect(s.state!.phase).toBe('playerTurn');
    expect(s.state!.player.hp).toBe(70);
    expect(s.state!.enemy.id).toBe('NULL_PTR');
    expect(s.state!.hand.length).toBe(5);
  });

  it('playCardAt deducts energy and damages enemy via reducer', () => {
    useRunStore.getState().startNewRun();
    useBattleStore.getState().beginBattle('NULL_PTR');
    // Find a BIT_FLIP in the opening hand
    const handState = useBattleStore.getState().state!;
    const idx = handState.hand.findIndex(c => c === 'BIT_FLIP');
    if (idx >= 0) {
      useBattleStore.getState().playCardAt(idx);
      const after = useBattleStore.getState().state!;
      expect(after.enemy.hp).toBeLessThan(handState.enemy.hp);
      expect(after.player.energy).toBeLessThan(handState.player.energy);
    }
  });

  it('playCardAt emits fxBus events for damage', () => {
    useRunStore.getState().startNewRun();
    useBattleStore.getState().beginBattle('NULL_PTR');
    const events: string[] = [];
    const unsub = fxBus.subscribe(e => events.push(e.type));
    const idx = useBattleStore.getState().state!.hand.findIndex(c => c === 'BIT_FLIP');
    if (idx >= 0) {
      useBattleStore.getState().playCardAt(idx);
      expect(events).toContain('damage');
    }
    unsub();
  });

  it('endTurn advances through enemy turn back to player turn', () => {
    useRunStore.getState().startNewRun();
    useBattleStore.getState().beginBattle('NULL_PTR');
    const before = useBattleStore.getState().state!;
    useBattleStore.getState().endTurn();
    const after = useBattleStore.getState().state!;
    expect(after.turn).toBe(before.turn + 1);
    // After full enemy turn cycle, phase should be back to playerTurn (or 'lost' if dead)
    expect(['playerTurn', 'lost']).toContain(after.phase);
  });

  it('on enemy.hp <= 0 after a card play, transitions runStore to inReward', () => {
    useRunStore.getState().startNewRun();
    // Use a 1-HP enemy so first BIT_FLIP wins
    useBattleStore.setState({
      state: null,
    });
    useBattleStore.getState().beginBattle('NULL_PTR');
    // Manually patch enemy HP very low
    useBattleStore.setState(s => ({
      state: { ...s.state!, enemy: { ...s.state!.enemy, hp: 1 } },
    }));
    const idx = useBattleStore.getState().state!.hand.findIndex(c => c === 'BIT_FLIP');
    if (idx >= 0) {
      useBattleStore.getState().playCardAt(idx);
      // Battle should transition out
      expect(useRunStore.getState().phase).toBe('inReward');
    }
  });
});
