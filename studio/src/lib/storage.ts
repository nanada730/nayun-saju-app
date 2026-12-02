/**
 * storage.ts — 인물 보관함과 설정의 localStorage 영속화.
 * 저장 키는 기존 앱 데이터를 건드리지 않도록 `haemuri.studio.v2.*` 아래에만 씁니다.
 * 저장이 실패하면(용량 초과 등) false를 돌려주어 화면이 사실대로 알릴 수 있게 합니다.
 */
import type { AiSettings } from './ai';
import type { Persona } from './types';
import { normalizeEdit, type ReelEdit } from './editor';

const KEY_PEOPLE = 'haemuri.studio.v2.people';
const KEY_DRAFT = 'haemuri.studio.v2.draft';
const KEY_AI = 'haemuri.studio.v2.ai';
const KEY_STUDIO = 'haemuri.studio.v2.studio';
const KEY_EDIT = 'haemuri.studio.v3.edit';

/** 초안에는 큰 업로드 이미지를 담지 않습니다 (보관함에 저장할 때만 함께 남깁니다). */
const DRAFT_UPLOAD_LIMIT = 400_000;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadPeople(): Persona[] {
  const list = read<Persona[]>(KEY_PEOPLE, []);
  return Array.isArray(list) ? list.filter((p) => p && typeof p.id === 'string') : [];
}

export function savePeople(people: Persona[]): boolean {
  return write(KEY_PEOPLE, people);
}

export function upsertPersona(
  people: Persona[],
  persona: Persona,
): { people: Persona[]; saved: boolean } {
  const next = people.some((p) => p.id === persona.id)
    ? people.map((p) => (p.id === persona.id ? { ...persona, updatedAt: Date.now() } : p))
    : [{ ...persona, updatedAt: Date.now() }, ...people];
  return { people: next, saved: savePeople(next) };
}

export function removePersona(people: Persona[], id: string): Persona[] {
  const next = people.filter((p) => p.id !== id);
  savePeople(next);
  return next;
}

export function duplicatePersona(
  people: Persona[],
  id: string,
): { people: Persona[]; copy: Persona | null; saved: boolean } {
  const source = people.find((p) => p.id === id);
  if (!source) return { people, copy: null, saved: true };
  const copy: Persona = {
    ...source,
    id: makeId(),
    nickname: `${source.nickname} 복제`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  const next = [copy, ...people];
  return { people: next, copy, saved: savePeople(next) };
}

export function loadDraft(): Persona | null {
  return read<Persona | null>(KEY_DRAFT, null);
}

export function saveDraft(persona: Persona): boolean {
  const light: Persona =
    persona.uploadDataUrl && persona.uploadDataUrl.length > DRAFT_UPLOAD_LIMIT
      ? { ...persona, uploadDataUrl: null }
      : persona;
  return write(KEY_DRAFT, light);
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(KEY_DRAFT);
  } catch {
    /* noop */
  }
}

export function loadAiSettings(): AiSettings {
  return read<AiSettings>(KEY_AI, { provider: 'gemini', geminiKey: '', openaiKey: '', model: '' });
}

export function saveAiSettings(settings: AiSettings): void {
  write(KEY_AI, settings);
}

export function loadStudioTopic(): string | null {
  const value = read<string | null>(KEY_STUDIO, null);
  return typeof value === 'string' ? value : null;
}

export function saveStudioTopic(packId: string): void {
  write(KEY_STUDIO, packId);
}

export function loadEdit(): ReelEdit {
  return normalizeEdit(read<unknown>(KEY_EDIT, null));
}

export function saveEdit(edit: ReelEdit): boolean {
  return write(KEY_EDIT, edit);
}

export function makeId(): string {
  const rnd = Math.random().toString(36).slice(2, 8);
  return `p_${Date.now().toString(36)}_${rnd}`;
}
