// src/store/battleStore.ts
import { create } from 'zustand';
import type { CombatState } from '../engine/types';
import { initBattle, playCard, endPlayerTurn, resolveEnemyIntent, endEnemyTurn } from '../engine/combat';
import { mathRandom, type Random } from '../engine/random';
import { cards as CARDS } from '../content/cards';
import { enemies as ENEMIES } from '../content/enemies';
import { fxBus } from '../render/fxBus';
import { useRunStore } from './runStore';

function enemySpriteId(enemyId: string): string {
  return ENEMIES[enemyId]?.spriteId ?? 'bug';
}

interface BattleStoreState {
  state: CombatState | null;
  beginBattle: (enemyId: string) => void;
  playCardAt: (handIndex: number) => void;
  endTurn: () => void;
  exit: () => void;
  _reset: () => void;
}

const rng: Random = mathRandom();

function emitFxAfterPlayerCard(before: CombatState, after: CombatState): void {
  const enemySprite = enemySpriteId(before.enemy.id);
  // Damage to enemy
  if (after.enemy.hp < before.enemy.hp) {
    fxBus.emit({
      type: 'damage',
      spriteId: enemySprite,
      amount: before.enemy.hp - after.enemy.hp,
    });
    fxBus.emit({ type: 'bitStream', from: 'warrior', to: enemySprite, chars: 'mixed' });
    fxBus.emit({ type: 'spriteState', spriteId: 'warrior', state: 'attack' });
  }
  // Enemy died → XOR blast
  if (after.phase === 'won') {
    fxBus.emit({ type: 'xorBlast', spriteId: enemySprite });
    fxBus.emit({ type: 'spriteState', spriteId: enemySprite, state: 'die' });
    fxBus.emit({ type: 'screenShake', intensity: 1, durationMs: 400 });
  }
}

function emitFxAfterEnemyTurn(before: CombatState, after: CombatState): void {
  if (after.player.hp < before.player.hp) {
    fxBus.emit({
      type: 'damage',
      spriteId: 'warrior',
      amount: before.player.hp - after.player.hp,
    });
    fxBus.emit({ type: 'spriteState', spriteId: 'warrior', state: 'hurt' });
    fxBus.emit({ type: 'screenShake', intensity: 0.6, durationMs: 250 });
  }
  if (after.phase === 'lost') {
    fxBus.emit({ type: 'spriteState', spriteId: 'warrior', state: 'die' });
  }
}

export const useBattleStore = create<BattleStoreState>((set, get) => ({
  state: null,

  beginBattle: (enemyId) => {
    const run = useRunStore.getState().run;
    if (!run) return;
    const enemy = ENEMIES[enemyId];
    if (!enemy) return;
    const state = initBattle({ enemy, runState: run, cards: CARDS, rng });
    set({ state });
  },

  playCardAt: (handIndex) => {
    const before = get().state;
    if (!before || before.phase !== 'playerTurn') return;
    const after = playCard(before, handIndex, CARDS, rng);
    if (after === before) return; // no-op (insufficient energy, etc.)
    set({ state: after });
    emitFxAfterPlayerCard(before, after);

    if (after.phase === 'won') {
      // Carry HP back to runState
      const run = useRunStore.getState().run!;
      useRunStore.setState({
        run: { ...run, player: { ...run.player, hp: after.player.hp } },
      });
      useRunStore.getState().exitBattleWin();
    }
  },

  endTurn: () => {
    const before = get().state;
    if (!before || before.phase !== 'playerTurn') return;
    const enemy = ENEMIES[before.enemy.id];
    if (!enemy) return;

    const afterPlayerEnd = endPlayerTurn(before);
    const afterIntent = resolveEnemyIntent(afterPlayerEnd);
    emitFxAfterEnemyTurn(afterPlayerEnd, afterIntent);

    if (afterIntent.phase === 'lost') {
      set({ state: afterIntent });
      const run = useRunStore.getState().run!;
      useRunStore.setState({
        run: { ...run, player: { ...run.player, hp: 0 } },
      });
      useRunStore.getState().exitBattleLoss();
      return;
    }

    const afterEnemyEnd = endEnemyTurn(afterIntent, enemy, rng);
    set({ state: afterEnemyEnd });

    // Sync HP back to run state continuously, so a save mid-battle keeps recent HP.
    const run = useRunStore.getState().run!;
    useRunStore.setState({
      run: { ...run, player: { ...run.player, hp: afterEnemyEnd.player.hp } },
    });
  },

  exit: () => {
    set({ state: null });
  },

  _reset: () => {
    set({ state: null });
  },
}));
