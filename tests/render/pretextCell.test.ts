import { describe, it, expect, vi } from 'vitest';
import { measureCell } from '../../src/render/pretextCell';

// We mock @chenglou/pretext so the test doesn't depend on actual font metrics.
vi.mock('@chenglou/pretext', () => ({
  prepare: (text: string, _font: string) => ({ text, _prepared: true }),
  layout: (prepared: { text: string }, _maxW: number, lineHeight: number) => ({
    height: lineHeight * 1, // 1 line for our 1-char input
    lineCount: 1,
    // Simulate a measured width per character at the rendered font.
    width: prepared.text.length * 9.6,
  }),
}));

describe('measureCell', () => {
  it('returns a CellSize with positive width and height', () => {
    const cell = measureCell('14px JetBrains Mono');
    expect(cell.w).toBeGreaterThan(0);
    expect(cell.h).toBeGreaterThan(0);
  });

  it('width matches a single-character measurement', () => {
    const cell = measureCell('14px JetBrains Mono');
    // 1 char × 9.6 from the mock
    expect(cell.w).toBeCloseTo(9.6, 5);
  });

  it('height equals lineHeight argument default of 1.2 × font px', () => {
    // 14px × 1.2 = 16.8
    const cell = measureCell('14px JetBrains Mono');
    expect(cell.h).toBeCloseTo(16.8, 5);
  });
});
