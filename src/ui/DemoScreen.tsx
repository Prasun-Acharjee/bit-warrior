// src/ui/DemoScreen.tsx
import { useState } from 'react';
import { PreSprite } from '../render/PreSprite';
import { FXCanvas } from '../render/FXCanvas';
import { fxBus } from '../render/fxBus';
import { warrior } from '../content/sprites/warrior';
import { bug } from '../content/sprites/bug';
import type { SpriteState } from '../content/sprites/types';

export default function DemoScreen() {
  const [warriorState, setWarriorState] = useState<SpriteState>('idle');
  const [bugState, setBugState] = useState<SpriteState>('idle');

  return (
    <div style={{ padding: '2rem', minHeight: '100vh' }}>
      <h1>Bit Warrior — Render Demo</h1>
      <p>Manual triggers for the rendering pipeline. The engine is not connected.</p>

      <div className="battle-area" style={{ display: 'flex', gap: '8rem', justifyContent: 'center', padding: '4rem 0' }}>
        <PreSprite
          sprite={warrior}
          state={warriorState}
          onAnimationEnd={() => setWarriorState('idle')}
        />
        <PreSprite
          sprite={bug}
          state={bugState}
          onAnimationEnd={() => setBugState('idle')}
        />
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', maxWidth: 800, margin: '0 auto' }}>
        <strong style={{ width: '100%' }}>Sprite states</strong>
        <button onClick={() => setWarriorState('attack')}>Warrior attack</button>
        <button onClick={() => setWarriorState('hurt')}>Warrior hurt</button>
        <button onClick={() => setWarriorState('die')}>Warrior die</button>
        <button onClick={() => setWarriorState('idle')}>Warrior idle</button>
        <button onClick={() => setBugState('hurt')}>Bug hurt</button>
        <button onClick={() => setBugState('die')}>Bug die</button>
        <button onClick={() => setBugState('idle')}>Bug idle</button>

        <strong style={{ width: '100%', marginTop: '1rem' }}>FX</strong>
        <button onClick={() => fxBus.emit({ type: 'damage', spriteId: 'bug', amount: 6 })}>
          Damage 6 → bug
        </button>
        <button onClick={() => fxBus.emit({ type: 'damage', spriteId: 'warrior', amount: 12, isCrit: true })}>
          Damage 12 → warrior
        </button>
        <button onClick={() => fxBus.emit({ type: 'bitStream', from: 'warrior', to: 'bug', chars: 'mixed' })}>
          Bit stream warrior → bug
        </button>
        <button onClick={() => fxBus.emit({ type: 'xorBlast', spriteId: 'bug' })}>
          XOR blast on bug
        </button>
        <button onClick={() => fxBus.emit({ type: 'screenShake', intensity: 1, durationMs: 400 })}>
          Screen shake
        </button>
      </div>

      <FXCanvas />
    </div>
  );
}
