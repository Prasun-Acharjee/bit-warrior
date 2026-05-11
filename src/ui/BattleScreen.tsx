// src/ui/BattleScreen.tsx
import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useBattleStore } from '../store/battleStore';
import { Hand } from './Hand';
import { HUD } from './HUD';
import { PreSprite } from '../render/PreSprite';
import { FXCanvas } from '../render/FXCanvas';
import { warrior } from '../content/sprites/warrior';
import { bug } from '../content/sprites/bug';
import { cards as PLACEHOLDER_CARDS } from '../content/placeholder';
import { screenVariants } from './transitions';
import type { SpriteState } from '../content/sprites/types';
import { fxBus } from '../render/fxBus';

export function BattleScreen() {
  const state = useBattleStore(s => s.state);
  const playCardAt = useBattleStore(s => s.playCardAt);
  const endTurn = useBattleStore(s => s.endTurn);

  const [warriorSpriteState, setWarriorSpriteState] = useState<SpriteState>('idle');
  const [bugSpriteState, setBugSpriteState] = useState<SpriteState>('idle');

  useEffect(() => {
    const unsub = fxBus.subscribe(e => {
      if (e.type !== 'spriteState') return;
      if (e.spriteId === 'warrior') setWarriorSpriteState(e.state);
      if (e.spriteId === 'bug') setBugSpriteState(e.state);
    });
    return () => { unsub(); };
  }, []);

  if (!state) return null;

  return (
    <motion.div
      className="screen"
      variants={screenVariants}
      initial="initial"
      animate="enter"
      exit="exit"
      style={{ padding: 0 }}
    >
      <HUD state={state} />

      <div className="battle-area" style={{ display: 'flex', gap: '8rem', justifyContent: 'center', padding: '4rem 0', flex: 1 }}>
        <PreSprite
          sprite={warrior}
          state={warriorSpriteState}
          onAnimationEnd={() => setWarriorSpriteState('idle')}
        />
        <PreSprite
          sprite={bug}
          state={bugSpriteState}
          onAnimationEnd={() => setBugSpriteState('idle')}
        />
      </div>

      <Hand
        hand={state.hand}
        cards={PLACEHOLDER_CARDS}
        energy={state.player.energy}
        onPlay={playCardAt}
      />

      <div style={{ display: 'flex', justifyContent: 'center', padding: '1rem' }}>
        <button
          className="btn"
          onClick={endTurn}
          disabled={state.phase !== 'playerTurn'}
        >
          End turn
        </button>
      </div>

      <FXCanvas />
    </motion.div>
  );
}
