// src/audio/audio.ts
import { AudioManager } from './AudioManager';
import { fxBus, type FXEvent } from '../render/fxBus';
import { useRunStore } from '../store/runStore';
import { cards } from '../content/cards';
import type { SfxKind } from './sfxPresets';

export const audio = new AudioManager();

let subscribed = false;
let storeUnsub: (() => void) | null = null;
let busUnsub: (() => void) | null = null;

function applyMetaToAudio(): void {
  const meta = useRunStore.getState().meta;
  audio.setMuted(!meta.audioEnabled);
  audio.setSfxVolume(meta.sfxVolume);
  audio.setMusicVolume(meta.musicVolume);
}

function eventToSfx(e: FXEvent): SfxKind | null {
  switch (e.type) {
    case 'damage':
      return e.spriteId === 'warrior' ? 'playerHit' : 'enemyHit';
    case 'bitStream':
      return null; // visual-only
    case 'xorBlast':
      return 'battleWon'; // fires when enemy dies
    case 'screenShake':
      return null; // already covered by damage events
    case 'spriteState':
      if (e.state === 'die' && e.spriteId === 'warrior') return 'battleLost';
      return null;
  }
}

export function attachAudio(): () => void {
  if (subscribed) return () => { /* noop */ };
  subscribed = true;

  applyMetaToAudio();
  storeUnsub = useRunStore.subscribe(applyMetaToAudio);

  busUnsub = fxBus.subscribe(e => {
    const kind = eventToSfx(e);
    if (kind) audio.playSfx(kind);
  });

  return () => {
    storeUnsub?.();
    busUnsub?.();
    storeUnsub = null;
    busUnsub = null;
    subscribed = false;
  };
}

/** Convenience for UI: play SFX when a card is clicked. */
export function playCardSfx(cardId: string): void {
  const c = cards[cardId];
  if (!c) return;
  switch (c.type) {
    case 'attack': audio.playSfx('cardPlayAttack'); break;
    case 'skill':  audio.playSfx('cardPlaySkill');  break;
    case 'power':  audio.playSfx('cardPlayPower');  break;
  }
}
