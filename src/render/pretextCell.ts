// src/render/pretextCell.ts
import { prepareWithSegments, measureNaturalWidth } from '@chenglou/pretext';

export interface CellSize {
  /** Pixel width of one monospace character in the chosen font. */
  w: number;
  /** Pixel line height. */
  h: number;
}

/**
 * Measures the size of one monospace cell (character) in the given font,
 * using pretext's no-reflow text measurement. The cell is the unit our
 * coordinate system uses to bridge DOM sprites and canvas particles.
 *
 * @param font CSS short-hand: e.g. "14px JetBrains Mono".
 * @param lineHeightRatio multiplier applied to the px size (default 1.2).
 */
export function measureCell(font: string, lineHeightRatio = 1.2): CellSize {
  const fontPx = parseFontPx(font);
  const lineHeight = fontPx * lineHeightRatio;

  // For monospace fonts, the natural width of a single character equals one cell width.
  const prepared = prepareWithSegments('0', font);
  const w = measureNaturalWidth(prepared);

  return { w, h: lineHeight };
}

function parseFontPx(font: string): number {
  const match = font.match(/(\d+(?:\.\d+)?)px/);
  if (match && match[1]) return parseFloat(match[1]);
  return 14;
}
