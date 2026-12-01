/**
 * josa.ts — 한국어 조사 붙이기. 이름 끝 글자의 받침을 보고 이/가, 을/를, 으로/로를 고릅니다.
 * (예: 한결 → 한결이, 해무리 → 해무리가, 확신 → 확신으로)
 */

function hasFinalConsonant(word: string): boolean {
  const text = word.trim();
  if (!text) return false;
  const code = text.charCodeAt(text.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return true;
  const final = (code - 0xac00) % 28;
  return final !== 0;
}

function lastIsRieul(word: string): boolean {
  const text = word.trim();
  if (!text) return false;
  const code = text.charCodeAt(text.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 === 8;
}

export function subject(word: string): string {
  return `${word}${hasFinalConsonant(word) ? '이' : '가'}`;
}

export function object(word: string): string {
  return `${word}${hasFinalConsonant(word) ? '을' : '를'}`;
}

export function topic(word: string): string {
  return `${word}${hasFinalConsonant(word) ? '은' : '는'}`;
}

export function toRo(word: string): string {
  if (lastIsRieul(word) || !hasFinalConsonant(word)) return `${word}로`;
  return `${word}으로`;
}

export function withParticle(word: string): string {
  return `${word}${hasFinalConsonant(word) ? '이' : '가'}`;
}
