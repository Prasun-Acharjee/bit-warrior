// src/render/coords.ts

export interface SpriteCoords {
  /** Top-left pixel of the sprite's <pre> within the viewport. */
  origin: { x: number; y: number };
  /** Pixel size of one monospace cell in the loaded font. */
  cellSize: { w: number; h: number };
  /** Sprite grid dimensions in characters. */
  cols: number;
  rows: number;
}

const map = new Map<string, SpriteCoords>();

export function setCoords(spriteId: string, coords: SpriteCoords): void {
  map.set(spriteId, coords);
}

export function clearCoords(): void {
  map.clear();
}

export function hasCoords(spriteId: string): boolean {
  return map.has(spriteId);
}

export function getCoords(spriteId: string): SpriteCoords | null {
  return map.get(spriteId) ?? null;
}

export function getCellPx(
  spriteId: string,
  col: number,
  row: number,
): { x: number; y: number } | null {
  const c = map.get(spriteId);
  if (!c) return null;
  return {
    x: c.origin.x + col * c.cellSize.w,
    y: c.origin.y + row * c.cellSize.h,
  };
}

export function getCenterPx(spriteId: string): { x: number; y: number } | null {
  const c = map.get(spriteId);
  if (!c) return null;
  return {
    x: c.origin.x + (c.cols * c.cellSize.w) / 2,
    y: c.origin.y + (c.rows * c.cellSize.h) / 2,
  };
}
