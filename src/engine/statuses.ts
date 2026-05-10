// src/engine/statuses.ts
import type { StatusInstance, StatusKind } from './types';

export function getStatusStacks(statuses: readonly StatusInstance[], kind: StatusKind): number {
  return statuses.find(s => s.kind === kind)?.stacks ?? 0;
}

export function addStatus(statuses: readonly StatusInstance[], add: StatusInstance): StatusInstance[] {
  const out = statuses.map(s => ({ ...s }));
  const existing = out.find(s => s.kind === add.kind);
  if (existing) {
    existing.stacks += add.stacks;
  } else {
    out.push({ ...add });
  }
  return out;
}

export function calculateDamage(
  base: number,
  attackerStatuses: readonly StatusInstance[],
  targetStatuses: readonly StatusInstance[],
): number {
  let damage = base;
  if (getStatusStacks(attackerStatuses, 'weak') > 0) damage *= 0.75;
  if (getStatusStacks(targetStatuses, 'vulnerable') > 0) damage *= 1.5;
  return Math.floor(damage);
}

export interface DamageTarget {
  hp: number;
  maxHp: number;
  statuses: StatusInstance[];
}

export function applyDamage<T extends DamageTarget>(target: T, damage: number): T {
  const block = getStatusStacks(target.statuses, 'block');
  const toBlock = Math.min(block, damage);
  const toHp = damage - toBlock;
  const newBlock = block - toBlock;

  const statuses = target.statuses
    .map(s => (s.kind === 'block' ? { ...s, stacks: newBlock } : s))
    .filter(s => !(s.kind === 'block' && s.stacks <= 0));

  return {
    ...target,
    hp: Math.max(0, target.hp - toHp),
    statuses,
  };
}

export function tickStatuses(statuses: readonly StatusInstance[]): StatusInstance[] {
  return statuses
    .map(s => (s.kind === 'block' ? { ...s } : { ...s, stacks: s.stacks - 1 }))
    .filter(s => s.stacks > 0);
}

export function clearBlock(statuses: readonly StatusInstance[]): StatusInstance[] {
  return statuses.filter(s => s.kind !== 'block');
}
