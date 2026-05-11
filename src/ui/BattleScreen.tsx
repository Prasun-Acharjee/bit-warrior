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
import { bosses } from '../content/sprites/bosses';
import { useRunStore } from '../store/runStore';
import { worlds } from '../content/worlds';
import { enemies } from '../content/enemies';
import { cards as CARDS } from '../content/cards';
import { screenVariants } from './transitions';
import type { Sprite, SpriteState } from '../content/sprites/types';
import { fxBus } from '../render/fxBus';
import { TutorialOverlay } from './TutorialOverlay';
import { audio } from '../audio/audio';

export function BattleScreen() {
  const state = useBattleStore(s => s.state);
  const playCardAt = useBattleStore(s => s.playCardAt);
  const endTurn = useBattleStore(s => s.endTurn);

  const run = useRunStore(s => s.run);
  const meta = useRunStore(s => s.meta);
  const showTutorial =
    run !== null &&
    !meta.tutorialSeen &&
    run.worldIndex === 0 &&
    run.battleIndex === 0;
  const enemySprite: Sprite = (() => {
    if (!run) return bug;
    const world = worlds[run.worldIndex];
    const battle = world?.battles[run.battleIndex];
    if (!battle) return bug;
    const enemy = enemies[battle.enemyId];
    if (!enemy) return bug;
    return bosses[enemy.spriteId] ?? bug;
  })();

  const [warriorSpriteState, setWarriorSpriteState] = useState<SpriteState>('idle');
  const [bugSpriteState, setBugSpriteState] = useState<SpriteState>('idle');

  useEffect(() => {
    const unsub = fxBus.subscribe(e => {
      if (e.type !== 'spriteState') return;
      if (e.spriteId === 'warrior') setWarriorSpriteState(e.state);
      if (e.spriteId === enemySprite.id) setBugSpriteState(e.state);
    });
    return () => { unsub(); };
  }, [enemySprite.id]);

  const isBoss = (() => {
    if (!run) return false;
    const w = worlds[run.worldIndex];
    return w?.battles[run.battleIndex]?.isBoss ?? false;
  })();

  useEffect(() => {
    audio.playMusic(isBoss ? 'boss' : 'battle');
    return () => audio.stopMusic();
  }, [isBoss]);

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
          sprite={enemySprite}
          state={bugSpriteState}
          onAnimationEnd={() => setBugSpriteState('idle')}
        />
      </div>

      <Hand
        hand={state.hand}
        cards={CARDS}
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

      {showTutorial && <TutorialOverlay />}

      <FXCanvas />
    </motion.div>
  );
}
