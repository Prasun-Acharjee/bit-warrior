// src/ui/RewardScreen.tsx
import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { useRunStore } from '../store/runStore';
import { Card as CardComponent } from './Card';
import { cards as PLACEHOLDER_CARDS, REWARD_POOL } from '../content/placeholder';
import { screenVariants } from './transitions';
import type { CardId } from '../engine/types';

export function RewardScreen() {
  const run = useRunStore(s => s.run);
  const applyReward = useRunStore(s => s.applyReward);
  const applyHeal = useRunStore(s => s.applyHeal);
  const purgeStarter = useRunStore(s => s.purgeStarter);
  const finishReward = useRunStore(s => s.finishReward);

  const [pickedCard, setPickedCard] = useState<CardId | null>(null);
  const [usedSecondary, setUsedSecondary] = useState(false);

  const offered = useMemo<CardId[]>(() => {
    // For Plan 3, just offer up to 3 distinct rewards (REWARD_POOL is small).
    // Plan 4 will weight by rarity per world.
    const pool = REWARD_POOL.slice();
    const out: CardId[] = [];
    while (out.length < 3 && pool.length > 0) {
      out.push(pool.shift()!);
    }
    return out;
  }, []);

  if (!run) return null;

  return (
    <motion.div
      className="screen"
      variants={screenVariants}
      initial="initial"
      animate="enter"
      exit="exit"
    >
      <h2>Victory! Pick a reward.</h2>

      <div className="hand" style={{ marginTop: '2rem' }}>
        {offered.map((id, i) => {
          const card = PLACEHOLDER_CARDS[id];
          if (!card) return null;
          const taken = pickedCard !== null;
          return (
            <CardComponent
              key={`${id}-${i}`}
              card={card}
              canPlay={!taken}
              onClick={() => {
                if (taken) return;
                applyReward(id);
                setPickedCard(id);
              }}
            />
          );
        })}
        <button
          className="btn"
          onClick={() => setPickedCard('__skip__')}
          disabled={pickedCard !== null}
        >
          Skip card
        </button>
      </div>

      {pickedCard !== null && !usedSecondary && (
        <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
          <button className="btn" onClick={() => { applyHeal(); setUsedSecondary(true); }}>
            Heal 30% maxHP
          </button>
          <button
            className="btn"
            onClick={() => { purgeStarter('BIT_FLIP'); setUsedSecondary(true); }}
          >
            Purge a BIT FLIP
          </button>
          <button
            className="btn"
            onClick={() => { purgeStarter('SHIELD_WALL'); setUsedSecondary(true); }}
          >
            Purge a SHIELD WALL
          </button>
        </div>
      )}

      {usedSecondary && (
        <button
          className="btn"
          style={{ marginTop: '2rem' }}
          onClick={finishReward}
        >
          Continue
        </button>
      )}
    </motion.div>
  );
}
