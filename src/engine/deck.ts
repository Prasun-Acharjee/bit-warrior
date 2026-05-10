// src/engine/deck.ts
import type { CardId } from './types';
import type { Random } from './random';

export interface Piles {
  drawPile: CardId[];
  hand: CardId[];
  discardPile: CardId[];
  exhaustPile: CardId[];
}

export function drawCards(piles: Piles, count: number, rng: Random): Piles {
  let drawPile = piles.drawPile.slice();
  let discardPile = piles.discardPile.slice();
  const hand = piles.hand.slice();

  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0) {
      if (discardPile.length === 0) break;
      drawPile = rng.shuffle(discardPile);
      discardPile = [];
    }
    const card = drawPile.shift();
    if (card !== undefined) hand.push(card);
  }

  return { drawPile, hand, discardPile, exhaustPile: piles.exhaustPile.slice() };
}

export function discardHand(piles: Piles): Piles {
  return {
    drawPile: piles.drawPile.slice(),
    hand: [],
    discardPile: [...piles.discardPile, ...piles.hand],
    exhaustPile: piles.exhaustPile.slice(),
  };
}

export function discardCard(piles: Piles, handIndex: number): Piles {
  const card = piles.hand[handIndex];
  if (card === undefined) return piles;
  const hand = piles.hand.slice();
  hand.splice(handIndex, 1);
  return {
    drawPile: piles.drawPile.slice(),
    hand,
    discardPile: [...piles.discardPile, card],
    exhaustPile: piles.exhaustPile.slice(),
  };
}

export function moveToExhaust(piles: Piles, handIndex: number): Piles {
  const card = piles.hand[handIndex];
  if (card === undefined) return piles;
  const hand = piles.hand.slice();
  hand.splice(handIndex, 1);
  return {
    drawPile: piles.drawPile.slice(),
    hand,
    discardPile: piles.discardPile.slice(),
    exhaustPile: [...piles.exhaustPile, card],
  };
}
