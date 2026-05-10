// src/render/PreSprite.tsx
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Sprite, SpriteState } from '../content/sprites/types';
import { setCoords } from './coords';
import { measureCell } from './pretextCell';

interface PreSpriteProps {
  sprite: Sprite;
  state: SpriteState;
  /** Called when a one-shot animation (attack/hurt/die) finishes. */
  onAnimationEnd?: (state: SpriteState) => void;
  /** Optional CSS font shorthand override. Defaults to `14px JetBrains Mono`. */
  font?: string;
}

const ONE_SHOT: Record<SpriteState, boolean> = {
  idle: false, attack: true, hurt: true, die: true,
};

export function PreSprite({
  sprite,
  state,
  onAnimationEnd,
  font = '14px JetBrains Mono',
}: PreSpriteProps) {
  const [frameIndex, setFrameIndex] = useState(0);
  const ref = useRef<HTMLPreElement>(null);
  const lastTickRef = useRef<number>(0);

  // Reset frame on state change
  useEffect(() => {
    setFrameIndex(0);
    lastTickRef.current = 0;
  }, [state]);

  // RAF frame loop
  useEffect(() => {
    const frames = sprite.frames[state];
    const fps = sprite.fps[state];
    if (frames.length <= 1 || fps <= 0) return;

    const intervalMs = 1000 / fps;
    let raf = 0;

    const tick = (now: number): void => {
      if (lastTickRef.current === 0) lastTickRef.current = now;
      const elapsed = now - lastTickRef.current;
      if (elapsed >= intervalMs) {
        lastTickRef.current = now;
        setFrameIndex(idx => {
          const next = idx + 1;
          if (next >= frames.length) {
            if (ONE_SHOT[state]) {
              onAnimationEnd?.(state);
              return idx; // hold last frame
            }
            return 0; // loop
          }
          return next;
        });
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sprite, state, onAnimationEnd]);

  // Publish coords on mount and resize
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const cellSize = measureCell(font);
    const publish = (): void => {
      const rect = el.getBoundingClientRect();
      setCoords(sprite.id, {
        origin: { x: rect.left, y: rect.top },
        cellSize,
        cols: sprite.size.cols,
        rows: sprite.size.rows,
      });
    };

    publish();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(publish);
      ro.observe(el);
      window.addEventListener('scroll', publish, { passive: true });
      return () => {
        ro.disconnect();
        window.removeEventListener('scroll', publish);
      };
    }
    return undefined;
  }, [sprite.id, sprite.size.cols, sprite.size.rows, font]);

  const frames = sprite.frames[state];
  const idx = Math.min(frameIndex, frames.length - 1);
  const frameRows = frames[idx] ?? frames[0]!;

  return (
    <pre
      ref={ref}
      className="sprite"
      data-sprite-id={sprite.id}
      data-state={state}
    >
      {frameRows.join('\n')}
    </pre>
  );
}
