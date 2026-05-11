// src/ui/Card.tsx
import { motion } from 'framer-motion';
import type { Card as CardType } from '../engine/types';
import { cardVariants } from './transitions';

interface CardProps {
  card: CardType;
  canPlay: boolean;
  onClick: () => void;
}

export function Card({ card, canPlay, onClick }: CardProps) {
  return (
    <motion.div
      className="card"
      variants={cardVariants}
      initial="initial"
      animate="enter"
      exit="exit"
      {...(canPlay ? { whileHover: 'hover' as const } : {})}
      data-cant-play={!canPlay}
      onClick={() => canPlay && onClick()}
      layout
    >
      <div className="card-cost">{String(card.cost)}</div>
      <div className="card-name">{card.name}</div>
      <div className="card-type">{card.type}</div>
      <div className="card-desc">{card.description}</div>
    </motion.div>
  );
}
