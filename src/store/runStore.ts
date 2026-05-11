// src/store/runStore.ts
import { create } from 'zustand';
import type { CardId, RunState, SaveData, SaveMeta } from '../engine/types';
import { loadSave, writeSave } from '../engine/save';
import { STARTER_DECK, STARTER_HP } from '../content/placeholder';

export type RunPhase = 'idle' | 'onMap' | 'inBattle' | 'inReward' | 'gameOver' | 'victory';

interface RunStoreState {
  phase: RunPhase;
  run: RunState | null;
  meta: SaveMeta;

  // actions
  loadFromSave: () => void;
  startNewRun: () => void;
  enterBattle: () => void;
  exitBattleWin: () => void;
  exitBattleLoss: () => void;
  applyReward: (cardId: CardId) => void;
  applyHeal: () => void;
  purgeStarter: (cardId: CardId) => void;
  finishReward: () => void;
  advanceBattle: () => void;
  clearRun: () => void;
  setMeta: (patch: Partial<SaveMeta>) => void;

  /** @internal — for tests */
  _reset: () => void;
}

const DEFAULT_META: SaveMeta = {
  bossesDefeated: [],
  audioEnabled: true,
  musicVolume: 0.3,
  sfxVolume: 0.5,
  tutorialSeen: false,
};

function makeFreshRun(): RunState {
  return {
    schemaVersion: 1,
    worldIndex: 0,
    battleIndex: 0,
    player: { hp: STARTER_HP, maxHp: STARTER_HP },
    deck: [...STARTER_DECK],
    unlockedCards: [],
  };
}

function persist(state: RunStoreState): void {
  const data: SaveData = {
    schemaVersion: 1,
    run: state.run,
    meta: state.meta,
  };
  writeSave(data);
}

export const useRunStore = create<RunStoreState>((set, get) => ({
  phase: 'idle',
  run: null,
  meta: DEFAULT_META,

  loadFromSave: () => {
    const saved = loadSave();
    if (!saved) return;
    set({
      run: saved.run,
      meta: saved.meta,
      phase: saved.run ? 'onMap' : 'idle',
    });
  },

  startNewRun: () => {
    set({ run: makeFreshRun(), phase: 'onMap' });
    persist(get());
  },

  enterBattle: () => {
    if (!get().run) return;
    set({ phase: 'inBattle' });
  },

  exitBattleWin: () => {
    set({ phase: 'inReward' });
  },

  exitBattleLoss: () => {
    set({ phase: 'gameOver' });
    persist(get());
  },

  applyReward: (cardId) => {
    const run = get().run;
    if (!run) return;
    const updated: RunState = {
      ...run,
      deck: [...run.deck, cardId],
      unlockedCards: run.unlockedCards.includes(cardId)
        ? run.unlockedCards
        : [...run.unlockedCards, cardId],
    };
    set({ run: updated });
    persist(get());
  },

  applyHeal: () => {
    const run = get().run;
    if (!run) return;
    const heal = Math.floor(run.player.maxHp * 0.3);
    const newHp = Math.min(run.player.maxHp, run.player.hp + heal);
    set({ run: { ...run, player: { ...run.player, hp: newHp } } });
    persist(get());
  },

  purgeStarter: (cardId) => {
    const run = get().run;
    if (!run) return;
    const idx = run.deck.indexOf(cardId);
    if (idx === -1) return;
    const newDeck = run.deck.slice();
    newDeck.splice(idx, 1);
    set({ run: { ...run, deck: newDeck } });
    persist(get());
  },

  finishReward: () => {
    get().advanceBattle();
    set({ phase: 'onMap' });
  },

  advanceBattle: () => {
    const run = get().run;
    if (!run) return;
    set({ run: { ...run, battleIndex: run.battleIndex + 1 } });
    persist(get());
  },

  clearRun: () => {
    set({ run: null, phase: 'idle' });
    persist(get());
  },

  setMeta: (patch) => {
    set({ meta: { ...get().meta, ...patch } });
    persist(get());
  },

  _reset: () => {
    set({ phase: 'idle', run: null, meta: DEFAULT_META });
  },
}));
