/**
 * 프로필 저장 — 이 기기의 localStorage에만 저장합니다. 서버로 보내지 않습니다.
 */
import type { BirthInput } from './engine';

export interface Profile {
  id: string;
  name: string;
  input: BirthInput;
  createdAt: number;
  updatedAt: number;
}

const KEY_PROFILES = 'nayun-saju.profiles.v1';
const KEY_ACTIVE = 'nayun-saju.active.v1';

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* 저장 공간이 막힌 경우(사파리 프라이빗 모드 등) 조용히 넘어갑니다. */
  }
}

export function loadProfiles(): Profile[] {
  const raw = safeGet(KEY_PROFILES);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p): p is Profile => !!p && typeof p.id === 'string' && !!p.input);
  } catch {
    return [];
  }
}

export function saveProfiles(profiles: Profile[]) {
  safeSet(KEY_PROFILES, JSON.stringify(profiles));
}

export function loadActiveId(): string | null {
  return safeGet(KEY_ACTIVE);
}

export function saveActiveId(id: string | null) {
  if (id === null) {
    try {
      window.localStorage.removeItem(KEY_ACTIVE);
    } catch {
      /* noop */
    }
    return;
  }
  safeSet(KEY_ACTIVE, id);
}

export function newId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `p_${Date.now().toString(36)}_${rand}`;
}

export function clearAll() {
  try {
    window.localStorage.removeItem(KEY_PROFILES);
    window.localStorage.removeItem(KEY_ACTIVE);
  } catch {
    /* noop */
  }
}
