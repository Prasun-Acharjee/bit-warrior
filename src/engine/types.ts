// src/engine/types.ts

export type CardId = string;
export type EnemyId = string;
export type Rarity = 'common' | 'uncommon' | 'rare';
export type CardType = 'attack' | 'skill' | 'power';
export type StatusKind = 'block' | 'vulnerable' | 'weak';

export type Condition =
  | { kind: 'hasBlock' }
  | { kind: 'belowHpFraction'; fraction: number }
  | { kind: 'enemyHasStatus'; status: StatusKind };

export type Effect =
  | { kind: 'damage'; amount: number; target: 'enemy' | 'all' | 'self' }
  | { kind: 'block'; amount: number }
  | { kind: 'applyStatus'; status: StatusKind; stacks: number; target: 'enemy' | 'self' }
  | { kind: 'draw'; count: number }
  | { kind: 'gainEnergy'; amount: number }
  | { kind: 'exhaustHand' }
  | { kind: 'damageScalingWith'; source: 'block' | 'discardSize' | 'energySpent'; multiplier: number; target: 'enemy' | 'all' }
  | { kind: 'conditional'; condition: Condition; then: Effect[]; else?: Effect[] };

export interface Card {
  id: CardId;
  name: string;
  description: string;
  cost: number | 'X';
  type: CardType;
  rarity: Rarity;
  exhaust?: boolean;
  effects: Effect[];
}

export interface StatusInstance {
  kind: StatusKind;
  stacks: number;
}

export type IntentKind = 'attack' | 'block' | 'buff' | 'debuff';

export interface Intent {
  kind: IntentKind;
  damage?: number;
  block?: number;
  applyStatus?: { status: StatusKind; stacks: number };
  label: string;
}

export interface EnemyMove {
  intent: Intent;
  weight: number;
  maxConsecutive?: number;
}

export interface Enemy {
  id: EnemyId;
  name: string;
  spriteId: string;
  maxHp: number;
  moves: EnemyMove[];
  isBoss: boolean;
  /** STRENGTH-style ramp: extraDamage += ramp at the end of each enemy turn. */
  ramp?: number;
  /** When HP fraction drops to/below this, switch to `phaseTwoMoves`. */
  phaseTwoBelowHpFraction?: number;
  phaseTwoMoves?: EnemyMove[];
}

export interface CombatLogEntry {
  turn: number;
  actor: 'player' | 'enemy';
  text: string;
}

export interface CombatState {
  turn: number;
  phase: 'playerTurn' | 'enemyTurn' | 'won' | 'lost';
  player: {
    hp: number;
    maxHp: number;
    energy: number;
    energyMax: number;
    statuses: StatusInstance[];
  };
  enemy: {
    id: EnemyId;
    hp: number;
    maxHp: number;
    statuses: StatusInstance[];
    nextIntent: Intent | null;
    /** Flat bonus added to every attack-intent damage. Increased by enemy.ramp each turn end. */
    extraDamage: number;
  };
  drawPile: CardId[];
  hand: CardId[];
  discardPile: CardId[];
  exhaustPile: CardId[];
  // Last few enemy intents (capped at 8). Used by enemyAI's maxConsecutive logic.
  enemyIntentHistory: Intent[];
  log: CombatLogEntry[];
}

export interface RunState {
  schemaVersion: 1;
  worldIndex: number;
  battleIndex: number;
  player: { hp: number; maxHp: number };
  deck: CardId[];
  unlockedCards: CardId[];
}

export interface SaveMeta {
  bossesDefeated: EnemyId[];
  audioEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
  tutorialSeen: boolean;
}

export interface SaveData {
  schemaVersion: 1;
  run: RunState | null;
  meta: SaveMeta;
}
