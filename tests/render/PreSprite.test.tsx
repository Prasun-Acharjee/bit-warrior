import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { PreSprite } from '../../src/render/PreSprite';
import { clearCoords, hasCoords } from '../../src/render/coords';
import type { Sprite } from '../../src/content/sprites/types';

vi.mock('@chenglou/pretext', () => ({
  prepareWithSegments: (text: string) => ({ text }),
  measureNaturalWidth: (prepared: { text: string }) => 9.6 * prepared.text.length,
}));

const tinySprite: Sprite = {
  id: 'tiny',
  size: { cols: 3, rows: 2 },
  fps: { idle: 1, attack: 1, hurt: 1, die: 1 },
  frames: {
    idle:   [['010', '101'], ['101', '010']],
    attack: [['111', '111']],
    hurt:   [['000', '000']],
    die:    [['   ', '   ']],
  },
};

beforeEach(() => {
  clearCoords();
  cleanup();
});

describe('PreSprite', () => {
  it('renders the current frame inside a <pre>', () => {
    const { container } = render(<PreSprite sprite={tinySprite} state="idle" />);
    const pre = container.querySelector('pre.sprite');
    expect(pre).not.toBeNull();
    expect(pre?.getAttribute('data-sprite-id')).toBe('tiny');
    expect(pre?.getAttribute('data-state')).toBe('idle');
    expect(pre?.textContent).toBe('010\n101');
  });

  it('publishes coords to the shared map after mount', () => {
    render(<PreSprite sprite={tinySprite} state="idle" />);
    expect(hasCoords('tiny')).toBe(true);
  });
});
