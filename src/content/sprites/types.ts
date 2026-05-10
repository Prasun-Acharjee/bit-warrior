// src/content/sprites/types.ts

export type SpriteState = 'idle' | 'attack' | 'hurt' | 'die';

/** Each frame is `string[]` — one row of `0`/`1`/' ' characters per line. */
export type Frame = readonly string[];

export interface Sprite {
  id: string;
  size: { cols: number; rows: number };
  /** fps per state; sprites read this when running their RAF loop. */
  fps: Record<SpriteState, number>;
  frames: Record<SpriteState, readonly Frame[]>;
}
