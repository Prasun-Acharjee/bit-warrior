import { describe, it, expect, vi } from 'vitest';
import { measureCell } from '../../src/render/pretextCell';

vi.mock('@chenglou/pretext', () => ({
  prepareWithSegments: (text: string, _font: string) => ({ text }),
  measureNaturalWidth: (prepared: { text: string }) => prepared.text.length * 9.6,
}));

describe('measureCell', () => {
  it('returns a CellSize with positive width and height', () => {
    const cell = measureCell('14px JetBrains Mono');
    expect(cell.w).toBeGreaterThan(0);
    expect(cell.h).toBeGreaterThan(0);
  });

  it('width matches a single-character measurement', () => {
    const cell = measureCell('14px JetBrains Mono');
    expect(cell.w).toBeCloseTo(9.6, 5);
  });

  it('height equals lineHeight argument default of 1.2 × font px', () => {
    const cell = measureCell('14px JetBrains Mono');
    expect(cell.h).toBeCloseTo(16.8, 5);
  });
});
