/** 한국어 조사 처리 유틸 — 마지막 글자의 받침 유무로 조사를 고릅니다. */

/** 조사 쌍은 '받침 있을 때/받침 없을 때' 순서로 적습니다. */
export type JosaPair = '은/는' | '이/가' | '을/를' | '과/와' | '으로/로';

const HANGUL_FIRST = 0xac00;
const HANGUL_LAST = 0xd7a3;
const JONGSEONG_RIEUL = 8;

function lastHangulCode(word: string): number | null {
  const chars = [...word.trim()];
  if (chars.length === 0) return null;
  const code = chars[chars.length - 1].charCodeAt(0);
  if (code < HANGUL_FIRST || code > HANGUL_LAST) return null;
  return code;
}

export function hasBatchim(word: string): boolean {
  const code = lastHangulCode(word);
  if (code === null) return false; // 한글 음절이 아니면 받침 없음으로 처리
  return (code - HANGUL_FIRST) % 28 !== 0;
}

/** 마지막 글자의 받침이 'ㄹ'인지 (으로/로 를 가르는 데 씁니다) */
export function endsWithRieul(word: string): boolean {
  const code = lastHangulCode(word);
  if (code === null) return false;
  return (code - HANGUL_FIRST) % 28 === JONGSEONG_RIEUL;
}

/**
 * josa('금', '을/를') → '을'
 * josa('화', '은/는') → '는'
 * josa('서울', '으로/로') → '로'  (ㄹ 받침은 '로')
 */
export function josa(word: string, pair: JosaPair): string {
  const [withBatchim, withoutBatchim] = pair.split('/');
  if (pair === '으로/로') {
    if (endsWithRieul(word)) return withoutBatchim;
    return hasBatchim(word) ? withBatchim : withoutBatchim;
  }
  return hasBatchim(word) ? withBatchim : withoutBatchim;
}

/** '금을', '화를'처럼 붙여서 돌려줍니다. */
export function withJosa(word: string, pair: JosaPair): string {
  return `${word}${josa(word, pair)}`;
}
