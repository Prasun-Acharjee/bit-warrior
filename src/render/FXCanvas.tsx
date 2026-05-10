// src/render/FXCanvas.tsx
import { useEffect, useRef } from 'react';
import { fxBus, type FXEvent } from './fxBus';
import { ParticlePool, type Particle } from './particles';
import {
  spawnDamageNumber,
  spawnBitStream,
  spawnXorRing,
  startScreenShake,
  applyScreenShake,
  initialScreenShake,
  type ScreenShakeState,
} from './effects';

const POOL_SIZE = 300;

export function FXCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pool = new ParticlePool(POOL_SIZE);
    let shake: ScreenShakeState = initialScreenShake;

    // Resize handling
    const resize = (): void => {
      const dpr = window.devicePixelRatio;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      // Reset any prior transform before applying DPR scale, so resizing doesn't compound.
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    // Subscribe to events
    const unsub = fxBus.subscribe((e: FXEvent) => {
      switch (e.type) {
        case 'damage':       spawnDamageNumber(pool, e.spriteId, e.amount); break;
        case 'bitStream':    spawnBitStream(pool, e.from, e.to, e.chars);   break;
        case 'xorBlast':     spawnXorRing(pool, e.spriteId);                break;
        case 'screenShake':  shake = startScreenShake(e.intensity, e.durationMs); break;
        case 'spriteState':  /* handled by sprites; no canvas action */    break;
      }
    });

    // RAF loop
    let raf = 0;
    let last = performance.now();

    const draw = (now: number): void => {
      const dt = now - last;
      last = now;

      pool.tick(dt);
      shake = applyScreenShake(shake, dt);

      // Apply shake offset to the battle area (if it exists)
      const battle = document.querySelector<HTMLElement>('.battle-area');
      if (battle) {
        const ox = (Math.random() - 0.5) * 8 * shake.intensity;
        const oy = (Math.random() - 0.5) * 8 * shake.intensity;
        battle.style.transform = shake.intensity > 0
          ? `translate(${ox}px, ${oy}px)`
          : 'translate(0,0)';
      }

      // Clear & draw particles
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = '16px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      pool.forEachActive((p: Particle) => {
        const alpha = Math.max(0, Math.min(1, p.life / p.totalLife));
        ctx.globalAlpha = alpha;
        switch (p.kind) {
          case 'damage':
            ctx.fillStyle = '#ff5555';
            ctx.font = '20px JetBrains Mono, monospace';
            ctx.fillText(p.text, p.x, p.y);
            break;
          case 'bit':
            ctx.fillStyle = '#00ff88';
            ctx.font = '14px JetBrains Mono, monospace';
            ctx.fillText(p.text, p.x, p.y);
            break;
          case 'ring': {
            const radius = p.radius ?? 0;
            ctx.strokeStyle = '#00ff88';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
            ctx.stroke();
            break;
          }
        }
      });
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      unsub();
    };
  }, []);

  return <canvas ref={canvasRef} className="fx-canvas" />;
}
