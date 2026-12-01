/** 문구 규칙 — 금지어·길이·줄바꿈을 한 곳에서 검사합니다. */
import type { ContentPack, Slide } from './types';

/** 팩 §1-3 금지어 (20주제 전체 0건 기준) */
export const BANNED = [
  '적중', '소름', '대박', '100%', '보장', '무조건', '액운', '재앙', '운명', '우울증', '대운 터',
];

export const APP_URL = 'https://nayun-saju.nanada730.workers.dev';
export const HANDLE = '@haemuri.saju';
export const CARD_FOOTER = '해무리 · @haemuri.saju · 같은 사주엔 같은 답';

export function bannedIn(text: string): string[] {
  return BANNED.filter((w) => text.includes(w));
}

/** 공백 제외 글자 수 (한글 자모·이모지 포함) */
export function charCount(text: string): number {
  return [...text.replace(/\s/g, '')].length;
}

/** 줄 길이 (코드포인트 기준) */
export const len = (s: string): number => [...s].length;

/** 한 줄에 너무 긴 문장이 들어가지 않게 문장 단위로 나눕니다 (카드·자막 공용) */
export function splitSentences(text: string): string[] {
  return text
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** 카드 본문을 줄 단위로 — 팩의 \n 을 살리고, 없으면 문장 단위로 접습니다 */
export function bodyLines(body: string): string[] {
  const byNewline = body.split('\n').map((s) => s.trim()).filter(Boolean);
  if (byNewline.length > 1) return byNewline;
  return splitSentences(body);
}

export function packText(pack: ContentPack): string {
  return [
    pack.title,
    pack.thread,
    pack.instagram,
    pack.blog,
    pack.narration,
    ...pack.slides.map((s: Slide) => `${s.big}\n${s.body}`),
    ...pack.scenes.map((s) => `${s.head}\n${s.lines.join('\n')}`),
  ].join('\n');
}
