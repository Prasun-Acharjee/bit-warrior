import { describe, it, expect, beforeEach } from 'vitest';
import {
  setCoords,
  clearCoords,
  getCellPx,
  getCenterPx,
  hasCoords,
} from '../../src/render/coords';

beforeEach(() => {
  clearCoords();
});

describe('coords', () => {
  it('setCoords and hasCoords round-trip', () => {
    setCoords('warrior', {
      origin: { x: 100, y: 50 },
      cellSize: { w: 10, h: 16 },
      cols: 12,
      rows: 8,
    });
    expect(hasCoords('warrior')).toBe(true);
    expect(hasCoords('bug')).toBe(false);
  });

  it('getCellPx returns origin + col*w, row*h', () => {
    setCoords('warrior', {
      origin: { x: 100, y: 50 },
      cellSize: { w: 10, h: 16 },
      cols: 12,
      rows: 8,
    });
    expect(getCellPx('warrior', 0, 0)).toEqual({ x: 100, y: 50 });
    expect(getCellPx('warrior', 3, 2)).toEqual({ x: 130, y: 82 });
  });

  it('getCellPx returns null for unknown sprite', () => {
    expect(getCellPx('ghost', 0, 0)).toBeNull();
  });

  it('getCenterPx returns the geometric center of the sprite', () => {
    setCoords('warrior', {
      origin: { x: 0, y: 0 },
      cellSize: { w: 10, h: 16 },
      cols: 12,
      rows: 8,
    });
    expect(getCenterPx('warrior')).toEqual({ x: 60, y: 64 });
  });

  it('clearCoords removes all entries', () => {
    setCoords('warrior', {
      origin: { x: 0, y: 0 }, cellSize: { w: 10, h: 16 }, cols: 12, rows: 8,
    });
    clearCoords();
    expect(hasCoords('warrior')).toBe(false);
  });
});
