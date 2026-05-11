// src/ui/MapScreen.tsx
import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { useRunStore } from '../store/runStore';
import { useBattleStore } from '../store/battleStore';
import { worlds } from '../content/placeholder';
import { screenVariants } from './transitions';

export function MapScreen() {
  const run = useRunStore(s => s.run);
  const enterBattle = useRunStore(s => s.enterBattle);
  const beginBattle = useBattleStore(s => s.beginBattle);

  const world = run ? worlds[run.worldIndex] : undefined;
  const battle = world && run ? world.battles[run.battleIndex] : undefined;

  // Side effects for invalid run states are run from useEffect, not during render.
  useEffect(() => {
    if (!run) return;
    if (!world) {
      useRunStore.setState({ phase: 'victory' });
      return;
    }
    if (!battle) {
      useRunStore.setState({
        run: { ...run, worldIndex: run.worldIndex + 1, battleIndex: 0 },
      });
    }
  }, [run, world, battle]);

  if (!run || !world || !battle) return null;

  const start = (): void => {
    beginBattle(battle.enemyId);
    enterBattle();
  };

  return (
    <motion.div
      className="screen"
      variants={screenVariants}
      initial="initial"
      animate="enter"
      exit="exit"
    >
      <h2>World {run.worldIndex + 1}: {world.name}</h2>
      <p>Battle {run.battleIndex + 1} of {world.battles.length}</p>
      <p>HP: {run.player.hp} / {run.player.maxHp}</p>
      <p>Deck size: {run.deck.length}</p>

      <div style={{ marginTop: '2rem' }}>
        <strong>Next encounter:</strong> {battle.enemyId} {battle.isBoss ? '(BOSS)' : ''}
      </div>

      <button
        className="btn"
        style={{ marginTop: '2rem' }}
        onClick={start}
      >
        Begin battle
      </button>
    </motion.div>
  );
}
