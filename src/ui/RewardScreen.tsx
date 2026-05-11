// src/ui/RewardScreen.tsx
import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { useRunStore } from '../store/runStore';
import { Card as CardComponent } from './Card';
import { cards as CARDS } from '../content/cards';
import { worlds } from '../content/worlds';
import { pickRewards } from '../content/rewards';
import { mathRandom } from '../engine/random';
import { screenVariants } from './transitions';
import type { CardId } from '../engine/types';

export function RewardScreen() {
  const run = useRunStore(s => s.run);
  const applyReward = useRunStore(s => s.applyReward);
  const applyHeal = useRunStore(s => s.applyHeal);
  const purgeAnyCard = useRunStore(s => s.purgeAnyCard);
  const finishReward = useRunStore(s => s.finishReward);

  const [pickedCard, setPickedCard] = useState<CardId | null>(null);
  const [usedSecondary, setUsedSecondary] = useState(false);

  const offered = useMemo<CardId[]>(() => {
    if (!run) return [];
    const world = worlds[run.worldIndex];
    const battle = world?.battles[run.battleIndex];
    const isBoss = battle?.isBoss ?? false;
    return pickRewards(run.worldIndex, isBoss, mathRandom(), 3);
  }, [run]);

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
          const card = CARDS[id];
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
        <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'center' }}>
          <button className="btn" onClick={() => { applyHeal(); setUsedSecondary(true); }}>
            Heal 30% maxHP
          </button>
          <span>or purge a card:</span>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {run!.deck
              .filter((id, idx, arr) => arr.indexOf(id) === idx) // unique
              .map(id => (
                <button
                  key={id}
                  className="btn"
                  onClick={() => { purgeAnyCard(id); setUsedSecondary(true); }}
                >
                  Purge {CARDS[id]?.name ?? id}
                </button>
              ))}
          </div>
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
