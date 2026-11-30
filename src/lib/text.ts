/** 한국어 조사 처리 유틸 — 마지막 글자의 받침 유무로 조사를 고릅니다. */

/** 조사 쌍은 '받침 있을 때/받침 없을 때' 순서로 적습니다. */
export type JosaPair = '은/는' | '이/가' | '을/를' | '과/와' | '으로/로';

const HANGUL_FIRST = 0xac00;
const HANGUL_LAST = 0xd7a3;
const JONGSEONG_RIEUL = 8;

/** 낱말 뒤에 붙는 닫는 기호 — 받침 판정 전에 떼어 냅니다. */
const CLOSING_MARKS = new Set([
  '’',
  '”',
  '』',
  '」',
  '】',
  '》',
  '〉',
  "'",
  '"',
  '）',
  '·',
]);

/**
 * 받침을 볼 낱말의 속알맹이를 고릅니다.
 * - `경(금)` → `경` : 괄호는 설명이라 괄호 앞 낱말의 받침을 봅니다.
 * - `금(3개)` → `금` : 수량 괄호도 같은 규칙입니다.
 * - `‘질서와 책임의 해’` → `질서와 책임의 해` : 닫는 따옴표는 떼어 냅니다.
 */
function coreWord(word: string): string {
  let s = word.trim();
  for (let guard = 0; guard < 8; guard += 1) {
    const last = s.slice(-1);
    if (last === ')') {
      const open = s.lastIndexOf('(');
      if (open > 0) {
        s = s.slice(0, open).trimEnd();
        continue;
      }
      s = s.slice(0, -1).trimEnd();
      continue;
    }
    if (last === ']' || last === '}') {
      const open = s.lastIndexOf(last === ']' ? '[' : '{');
      if (open > 0) {
        s = s.slice(0, open).trimEnd();
        continue;
      }
      s = s.slice(0, -1).trimEnd();
      continue;
    }
    if (CLOSING_MARKS.has(last)) {
      s = s.slice(0, -1).trimEnd();
      continue;
    }
    break;
  }
  return s.length > 0 ? s : word.trim();
}

/** 숫자로 끝나는 낱말은 읽는 소리로 받침을 봅니다 — 1(일)·3(삼)은 받침 있음, 2(이)·5(오)는 없음. */
const DIGIT_READING = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];

function lastHangulCode(word: string): number | null {
  const chars = [...coreWord(word)];
  if (chars.length === 0) return null;
  const last = chars[chars.length - 1];
  if (last >= '0' && last <= '9') {
    const read = DIGIT_READING[Number(last)];
    return read.charCodeAt(0);
  }
  const code = last.charCodeAt(0);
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
 * josa('경(금)', '과/와') → '과'  (괄호 앞 낱말의 받침을 봅니다)
 * josa('‘질서와 책임의 해’', '으로/로') → '로'  (닫는 따옴표는 떼고 봅니다)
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

/**
 * 서술격 조사 — 받침이 있으면 '이에요', 없으면 '예요'.
 * josa('‘배움과 정리’') → '예요' / josa('‘모으는 그릇’') → '이에요'
 */
export function ieyo(word: string): '이에요' | '예요' {
  return hasBatchim(word) ? '이에요' : '예요';
}

/** '배움과 정리예요'처럼 붙여서 돌려줍니다. */
export function withIeyo(word: string): string {
  return `${word}${ieyo(word)}`;
}
