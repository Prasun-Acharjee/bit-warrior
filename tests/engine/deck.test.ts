import { describe, it, expect } from 'vitest';
import { drawCards, discardHand, moveToExhaust } from '../../src/engine/deck';
import { mulberry32 } from '../../src/engine/random';

describe('drawCards', () => {
  it('moves N cards from drawPile to hand', () => {
    const rng = mulberry32(1);
    const out = drawCards(
      { drawPile: ['a', 'b', 'c', 'd'], hand: [], discardPile: [], exhaustPile: [] },
      2,
      rng,
    );
    expect(out.hand).toHaveLength(2);
    expect(out.drawPile).toHaveLength(2);
  });

  it('reshuffles discard into draw when drawPile is empty', () => {
    const rng = mulberry32(1);
    const out = drawCards(
      { drawPile: [], hand: [], discardPile: ['x', 'y', 'z'], exhaustPile: [] },
      2,
      rng,
    );
    expect(out.hand).toHaveLength(2);
    expect(out.drawPile).toHaveLength(1);
    expect(out.discardPile).toHaveLength(0);
  });

  it('draws what it can if total cards < requested', () => {
    const rng = mulberry32(1);
    const out = drawCards(
      { drawPile: ['a'], hand: [], discardPile: [], exhaustPile: [] },
      5,
      rng,
    );
    expect(out.hand).toHaveLength(1);
  });

  it('does not move exhausted cards back into draw on reshuffle', () => {
    const rng = mulberry32(1);
    const out = drawCards(
      { drawPile: [], hand: [], discardPile: [], exhaustPile: ['exhausted'] },
      1,
      rng,
    );
    expect(out.hand).toHaveLength(0);
    expect(out.exhaustPile).toEqual(['exhausted']);
  });

  it('is deterministic with seeded RNG', () => {
    const piles = { drawPile: ['a', 'b', 'c', 'd', 'e'], hand: [], discardPile: [], exhaustPile: [] };
    const a = drawCards(piles, 5, mulberry32(42));
    const b = drawCards(piles, 5, mulberry32(42));
    expect(a.hand).toEqual(b.hand);
  });
});

describe('discardHand', () => {
  it('moves all hand cards to discardPile and clears hand', () => {
    const out = discardHand({ drawPile: [], hand: ['a', 'b'], discardPile: ['x'], exhaustPile: [] });
    expect(out.hand).toEqual([]);
    expect(out.discardPile).toEqual(['x', 'a', 'b']);
  });
});

describe('moveToExhaust', () => {
  it('moves a single card from hand to exhaustPile', () => {
    const out = moveToExhaust(
      { drawPile: [], hand: ['a', 'b', 'c'], discardPile: [], exhaustPile: [] },
      0, // index in hand
    );
    expect(out.hand).toEqual(['b', 'c']);
    expect(out.exhaustPile).toEqual(['a']);
  });
});
