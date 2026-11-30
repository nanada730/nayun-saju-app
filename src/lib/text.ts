/** 한국어 조사 처리 유틸 — 마지막 글자의 받침 유무로 조사를 고릅니다. */
export function hasBatchim(word: string): boolean {
  const chars = [...word.trim()];
  if (chars.length === 0) return false;
  const code = chars[chars.length - 1].charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return false; // 한글 음절이 아니면 받침 없음으로 처리
  return (code - 0xac00) % 28 !== 0;
}

/**
 * josa('금', '을/를') → '을'
 * josa('화', '은/는') → '는'
 */
export function josa(word: string, pair: '은/는' | '이/가' | '을/를' | '과/와' | '으로/로'): string {
  const [withBatchim, withoutBatchim] = pair.split('/');
  return hasBatchim(word) ? withBatchim : withoutBatchim;
}

/** '금을', '화를'처럼 붙여서 돌려줍니다. */
export function withJosa(word: string, pair: Parameters<typeof josa>[1]): string {
  return `${word}${josa(word, pair)}`;
}
