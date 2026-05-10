// src/render/pretextCell.ts
import { prepare, layout } from '@chenglou/pretext';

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

  // Measure a single character — for a monospace font this equals one cell width.
  const prepared = prepare('0', font);
  const result = layout(prepared as never, /* maxWidth */ 9999, lineHeight) as {
    height: number;
    width: number;
    lineCount: number;
  };

  return { w: result.width, h: lineHeight };
}

function parseFontPx(font: string): number {
  // Accepts shorthand like "14px ...", "1rem ...", or "16px Inter".
  const match = font.match(/(\d+(?:\.\d+)?)px/);
  if (match && match[1]) return parseFloat(match[1]);
  // Fallback: if the user passed a non-px shorthand, default to 14px.
  return 14;
}
