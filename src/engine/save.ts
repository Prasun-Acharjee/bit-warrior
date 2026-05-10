// src/engine/save.ts
import type { SaveData } from './types';

export const SAVE_KEY = 'bit-warrior:save';
const CURRENT_SCHEMA_VERSION = 1;

function isValidSaveShape(raw: unknown): raw is SaveData {
  if (typeof raw !== 'object' || raw === null) return false;
  const r = raw as Record<string, unknown>;
  if (r.schemaVersion !== CURRENT_SCHEMA_VERSION) return false;
  if (typeof r.meta !== 'object' || r.meta === null) return false;
  return true;
}

function archive(raw: string): void {
  try {
    const key = `${SAVE_KEY}:corrupt:${Date.now()}`;
    localStorage.setItem(key, raw);
  } catch {
    // localStorage failures here aren't user-visible; swallow.
  }
}

export function loadSave(): SaveData | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    archive(raw);
    try { localStorage.removeItem(SAVE_KEY); } catch { /* swallow */ }
    return null;
  }

  if (!isValidSaveShape(parsed)) {
    archive(raw);
    try { localStorage.removeItem(SAVE_KEY); } catch { /* swallow */ }
    return null;
  }

  return parsed;
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Quota or unavailable storage — silently drop. The game keeps
    // running in-memory; the user just loses persistence this session.
  }
}
