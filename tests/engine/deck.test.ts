import { describe, it, expect } from 'vitest';
import { drawCards, discardCard, discardHand, moveToExhaust } from '../../src/engine/deck';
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

describe('deck — additional coverage', () => {
  it('discardCard moves a single card from hand to discardPile', () => {
    const out = discardCard(
      { drawPile: [], hand: ['a', 'b', 'c'], discardPile: ['x'], exhaustPile: [] },
      1, // index of 'b'
    );
    expect(out.hand).toEqual(['a', 'c']);
    expect(out.discardPile).toEqual(['x', 'b']);
  });

  it('discardCard returns input unchanged on out-of-bounds index', () => {
    const piles = { drawPile: [], hand: ['a'], discardPile: [], exhaustPile: [] };
    const out = discardCard(piles, 5);
    expect(out).toBe(piles);
  });

  it('moveToExhaust returns input unchanged on out-of-bounds index', () => {
    const piles = { drawPile: [], hand: ['a'], discardPile: [], exhaustPile: [] };
    const out = moveToExhaust(piles, 5);
    expect(out).toBe(piles);
  });

  it('drawCards does not mutate input piles', () => {
    const piles = { drawPile: ['a', 'b', 'c'], hand: [], discardPile: [], exhaustPile: [] };
    const original = { drawPile: ['a', 'b', 'c'], hand: [], discardPile: [], exhaustPile: [] };
    drawCards(piles, 2, mulberry32(0));
    expect(piles).toEqual(original);
  });

  it('discardCard does not mutate input piles', () => {
    const piles = { drawPile: [], hand: ['a', 'b'], discardPile: [], exhaustPile: [] };
    const original = { drawPile: [], hand: ['a', 'b'], discardPile: [], exhaustPile: [] };
    discardCard(piles, 0);
    expect(piles).toEqual(original);
  });

  it('drawCards reshuffles mid-draw when drawPile runs out partway through', () => {
    const out = drawCards(
      { drawPile: ['a'], hand: [], discardPile: ['x', 'y', 'z'], exhaustPile: [] },
      3, // need 3, drawPile only has 1, must reshuffle for the other 2
      mulberry32(42),
    );
    expect(out.hand).toHaveLength(3);
    expect(out.hand[0]).toBe('a');                  // first from original drawPile
    expect(out.discardPile).toHaveLength(0);        // discard fully consumed by reshuffle
    expect(out.drawPile).toHaveLength(1);           // 3 discard + 1 = 4 total, drew 3 → 1 left
    // The two cards drawn after 'a' are some shuffle of the discard
    const drawn = out.hand.slice(1).sort();
    const remaining = out.drawPile.slice().sort();
    expect([...drawn, ...remaining].sort()).toEqual(['x', 'y', 'z']);
  });
});
