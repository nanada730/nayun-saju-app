/**
 * script.ts — 릴스 대본을 만듭니다.
 * AI 키가 있으면 ai.ts가 이 자리를 대신하고, 없으면 이 로컬 조합기가 채웁니다.
 */
import { subject } from './josa';
import type { ConceptCard, Persona, TalkStyle } from './types';

/** 사주 근거 한 줄 — 컨셉 키워드에 따라 자리를 골라 씁니다. */
const BASIS_LINES = [
  '태어난 날의 아래 글자, 그 자리가 사람을 대하는 방식이에요',
  '태어난 달은 내가 자란 자리예요',
  '같은 결이 겹치는 자리에서 힘이 붙어요',
  '열흘마다 바뀌는 흐름 위에 한 해의 흐름이 얹혀요',
];

const CTAS = [
  '프로필 링크에서 내 여덟 글자를 봐요',
  '무료 풀이에서 이 자리를 확인해 보세요',
  '프로필 링크 · 내 여덟 글자 · 시각 몰라도 OK',
];

function pick<T>(list: T[], seed: number): T {
  return list[Math.abs(seed) % list.length];
}

function seedOf(text: string): number {
  let n = 0;
  for (let i = 0; i < text.length; i += 1) n = (n * 31 + text.charCodeAt(i)) % 100000;
  return n;
}

export interface ScriptInput {
  nickname: string;
  talk: TalkStyle;
  concept?: ConceptCard;
  conceptTitle: string;
  keyword?: string;
}

export function composeScript(input: ScriptInput): string[] {
  const { nickname, talk, concept, conceptTitle } = input;
  const seed = seedOf(`${nickname}|${conceptTitle}|${talk.id}`);
  const hook = concept?.hook ?? `${conceptTitle}, 오늘은 이 이야기예요`;
  const concern = concept?.concern ?? '말로 다 못 한 고민이 있다면';
  const basis = pick(BASIS_LINES, seed + (concept?.keywords.length ?? 0));
  const cta = pick(CTAS, seed);

  const warmClose = talk.id === 'bold' ? '결론은 미루지 마세요.' : talk.id === 'bright' ? '한 번 해보면 달라요!' : '오늘은 이것만 기억해요.';

  return [
    hook,
    concern,
    `${subject(nickname)} 보기엔, 이건 성격 문제가 아니에요`,
    basis,
    warmClose,
    cta,
  ];
}

/** 카드뉴스 · 자막용으로 문장을 22자 언저리에서 끊습니다. */
export function wrapLine(text: string, max = 22): string[] {
  if (text.length <= max) return [text];
  const words = text.split(' ');
  const out: string[] = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > max) {
      if (line) out.push(line.trim());
      line = word;
    } else {
      line = `${line} ${word}`;
    }
  }
  if (line.trim()) out.push(line.trim());
  return out;
}

export function personaLabel(persona: Persona): string {
  return persona.nickname || '이름 없는 인물';
}
