// src/ui/HUD.tsx
import type { CombatState, StatusInstance } from '../engine/types';

function StatusBadges({ list }: { list: readonly StatusInstance[] }) {
  if (list.length === 0) return <span className="intent">—</span>;
  return (
    <div className="statuses">
      {list.map(s => (
        <span key={s.kind} className="status-badge">
          {s.kind} {s.stacks}
        </span>
      ))}
    </div>
  );
}

export function HUD({ state }: { state: CombatState }) {
  const hpPct = (state.player.hp / state.player.maxHp) * 100;
  const enemyPct = (state.enemy.hp / state.enemy.maxHp) * 100;
  const intent = state.enemy.nextIntent;

  return (
    <div className="hud">
      <div className="hud-section">
        <strong>Warrior</strong>
        <div className="hp-bar"><div className="hp-bar-fill" style={{ width: `${hpPct}%` }} /></div>
        <small>{state.player.hp} / {state.player.maxHp} HP</small>
        <StatusBadges list={state.player.statuses} />
      </div>

      <div className="hud-section">
        <strong>Energy</strong>
        <div className="energy">{state.player.energy} / {state.player.energyMax}</div>
        <small>Turn {state.turn}</small>
      </div>

      <div className="hud-section" style={{ alignItems: 'flex-end' }}>
        <strong>{state.enemy.id}</strong>
        <div className="hp-bar"><div className="hp-bar-fill" style={{ width: `${enemyPct}%` }} /></div>
        <small>{state.enemy.hp} / {state.enemy.maxHp} HP</small>
        <StatusBadges list={state.enemy.statuses} />
        <div className="intent">
          {intent ? `Next: ${intent.label}${intent.damage ? ` (${intent.damage})` : ''}` : '—'}
        </div>
      </div>
    </div>
  );
}
