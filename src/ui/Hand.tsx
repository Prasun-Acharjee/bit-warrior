// src/ui/Hand.tsx
import { AnimatePresence } from 'framer-motion';
import type { Card as CardType, CardId } from '../engine/types';
import { Card } from './Card';

interface HandProps {
  hand: CardId[];
  cards: Record<CardId, CardType>;
  energy: number;
  onPlay: (handIndex: number) => void;
}

export function Hand({ hand, cards, energy, onPlay }: HandProps) {
  return (
    <div className="hand">
      <AnimatePresence mode="popLayout">
        {hand.map((cardId, idx) => {
          const card = cards[cardId];
          if (!card) return null;
          const cost = card.cost === 'X' ? 0 : card.cost;
          const canPlay = energy >= cost;
          // Key includes idx to ensure uniqueness when same card appears twice in hand.
          return (
            <Card
              key={`${cardId}-${idx}`}
              card={card}
              canPlay={canPlay}
              onClick={() => onPlay(idx)}
            />
          );
        })}
      </AnimatePresence>
    </div>
  );
}
