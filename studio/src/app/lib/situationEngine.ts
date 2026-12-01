/**
 * situationEngine.ts — 상황 하나를 릴스·카드·게시글로 '자동 조합'하는 엔진.
 *
 * 입력: 상황 + 말투 + 이름 + 변형(variant) + 상황 질문 답
 * 출력: 후킹 제목 3안 · 6컷 대본 · 자막 · 카드 5장 · 게시 문구 · 해시태그 · 목소리 설정
 *
 * 같은 입력이면 같은 결과가 나오고(테스트 가능), variant만 바꾸면
 * 훅과 CTA가 다른 조합으로 다시 나옵니다. (문구 자체는 사람이 쓴 것을 씁니다)
 */
import {
  ASKS,
  SITUATIONS,
  groupOf,
  situationOf,
  type GroupId,
  type Situation,
} from '../data/situations';
import type { ToneId } from '../data/styles';

export type CutKind = 'hook' | 'empathy' | 'read' | 'cta';

export type Cut = {
  kind: CutKind;
  /** 컷 이름 — 화면 표시용 */
  label: string;
  /** 나레이션(TTS가 읽는 문장) */
  narration: string;
  /** 화면 자막(짧게 줄인 문장) */
  caption: string;
};

export type CardKind = 'cover' | 'empathy' | 'read' | 'tip' | 'cta';

export type Card = {
  kind: CardKind;
  kicker: string;
  title: string;
  body: string[];
  foot?: string;
};

export type VoicePlan = {
  tone: ToneId;
  toneName: string;
  rate: number;
  pitch: number;
  note: string;
};

export type Kit = {
  situationId: string;
  group: GroupId;
  title: string;
  titles: string[];
  cuts: Cut[];
  script: string[];
  captions: string[];
  cards: Card[];
  post: string;
  hashtags: string[];
  voice: VoicePlan;
  /** 고른 상황 질문의 문장 (없으면 빈 배열) */
  askLines: string[];
  /** 예상 길이(초) — TTS를 붙이면 실측값으로 바뀝니다 */
  seconds: number;
  /** 나레이션 글자 수(공백 제외) */
  chars: number;
};

/** 말투 4종 — 마지막 컷(CTA)과 목소리 속도·높낮이가 달라집니다. */
export const TONE_PLAN: Record<
  ToneId,
  { name: string; rate: number; pitch: number; note: string; ctas: [string, string] }
> = {
  bosal: {
    name: '사주 보살 톤',
    rate: 0.96,
    pitch: 0,
    note: '따뜻하고 다정한 존댓말 · 조금 느리게',
    ctas: ['프로필 링크에서 무료로 봐 드릴게요', '더 궁금하면 프로필 링크로 오세요'],
  },
  doryeong: {
    name: '도령 톤',
    rate: 1.02,
    pitch: -1,
    note: '짧고 또렷한 말투 · 낮고 단단하게',
    ctas: ['프로필 링크에서 여덟 글자를 보시오', '자세한 것은 프로필에 있소'],
  },
  counsel: {
    name: '다정한 상담 톤',
    rate: 1,
    pitch: 0,
    note: '질문으로 이끄는 대화 · 보통 속도',
    ctas: ['프로필 링크에서 같이 확인해요', '궁금하면 프로필 링크로 오세요'],
  },
  plain: {
    name: '담백한 해설 톤',
    rate: 1.06,
    pitch: 0,
    note: '정보 중심의 차분한 설명 · 조금 빠르게',
    ctas: ['프로필 링크에서 무료로 확인해요', '자세한 내용은 프로필에 있어요'],
  },
};

const CUT_LABELS: Record<CutKind, string> = {
  hook: '훅',
  empathy: '공감',
  read: '풀이',
  cta: 'CTA',
};

/** 자막용으로 줄이기 — 첫 절을 14자 안쪽으로 자릅니다. */
export function toCaption(text: string): string {
  const tidy = text.replace(/[.?!]$/, '').replace(/\s+/g, ' ').trim();
  if (!tidy) return '';
  if (tidy.length <= 14) return tidy;
  const firstClause = tidy.split(/[,，]/)[0].trim();
  if (firstClause.length <= 14 && firstClause.length > 0) return firstClause;
  const words = tidy.split(' ');
  let out = '';
  for (const w of words) {
    const next = out ? `${out} ${w}` : w;
    if (next.length > 14 && out) break;
    out = next;
  }
  return out || tidy.slice(0, 14);
}

const HANGUL = /[가-힣]/g;
const countSyllables = (text: string) => (text.match(HANGUL) ?? []).length;

/** 한국어 TTS로 읽는 대략의 시간 — 목소리가 붙으면 실측값으로 바뀝니다. */
export function estimateSeconds(lines: string[], rate = 1): number {
  return lines.reduce((sum, line) => {
    const chars = line.replace(/\s+/g, '').length;
    const pauses = (line.match(/[,.]/g) ?? []).length * 0.18;
    return sum + Math.min(8, Math.max(1.4, 0.42 + chars / (6.4 * Math.max(0.6, rate)) + pauses));
  }, 0);
}

export type ComposeInput = {
  situationId: string;
  tone?: ToneId;
  name?: string;
  variant?: number;
  asks?: Record<string, string>;
  /** 게시 문구·카드에 넣을 채널 표기 */
  handle?: string;
};

function askLinesFor(situation: Situation, asks: Record<string, string> | undefined): string[] {
  if (!asks) return [];
  const questions = ASKS[situation.group] ?? [];
  const out: string[] = [];
  for (const q of questions) {
    const picked = asks[q.id];
    if (!picked) continue;
    const hit = q.options.find((o) => o.label === picked);
    if (hit) out.push(hit.line);
  }
  return out;
}

/** 상황 하나를 6컷으로 조합합니다. */
export function composeKit(input: ComposeInput): Kit {
  const situation = situationOf(input.situationId);
  const group = groupOf(situation.group);
  const tone = input.tone ?? situation.tone;
  const plan = TONE_PLAN[tone] ?? TONE_PLAN.bosal;
  const variant = Math.max(0, Math.floor(input.variant ?? 0));
  const hook = situation.hooks[variant % 2];
  const cta = plan.ctas[Math.floor(variant / 2) % 2];
  const name = (input.name ?? '').trim() || `${situation.label} ${situation.archetype}`;
  const handle = input.handle ?? '@haemuri.saju';
  const asks = askLinesFor(situation, input.asks);
  const [r1, r2, r3] = situation.reads;

  // 2번째 컷 — 상황 질문에 답했으면 그 문장이 공감을 대신합니다.
  const empathyLine = asks[0] ?? situation.empathy;

  const raws: { kind: CutKind; label: string; text: string }[] = [
    { kind: 'hook', label: '훅 · 멈추게 하는 질문', text: hook },
    { kind: 'empathy', label: '공감 · 지금 마음', text: empathyLine },
    { kind: 'read', label: `풀이 1 · ${situation.signal}`, text: r1 },
    { kind: 'read', label: '풀이 2 · 구조', text: r2 },
    { kind: 'read', label: '풀이 3 · 오늘 할 하나', text: r3 },
    { kind: 'cta', label: 'CTA · 프로필로', text: cta },
  ];

  const cuts: Cut[] = raws.map((x) => ({
    kind: x.kind,
    label: x.label || CUT_LABELS[x.kind],
    narration: x.text,
    caption: toCaption(x.text),
  }));

  const script = cuts.map((c) => c.narration);
  const captions = cuts.map((c) => c.caption);

  const tags = [
    '#사주',
    '#오늘의운세',
    `#${group.label.replace(/[·\s]/g, '')}`,
    `#${situation.label.replace(/\s/g, '')}`,
    ...situation.tags.map((t) => `#${t}`),
    '#해무리',
    '#사주풀이',
  ];
  const hashtags = tags.filter((t, i) => tags.indexOf(t) === i).slice(0, 10);

  const cards: Card[] = [
    {
      kind: 'cover',
      kicker: group.label,
      title: situation.label,
      body: [hook],
      foot: '여덟 글자로 보는 무료 사주',
    },
    {
      kind: 'empathy',
      kicker: '지금 마음',
      title: situation.worry,
      body: [empathyLine],
    },
    {
      kind: 'read',
      kicker: situation.signal,
      title: '여덟 글자에서 먼저 보는 자리',
      body: [r1, r2],
    },
    {
      kind: 'tip',
      kicker: '오늘 할 한 가지',
      title: situation.tip,
      body: ['이것 하나만 해 보세요.', '나머지는 아직 정하지 않아도 돼요.'],
    },
    {
      kind: 'cta',
      kicker: '무료로 확인',
      title: name,
      body: ['더 정확한 건 여덟 글자에 있어요', `${handle} 프로필 링크에서`],
      foot: `해무리 · ${handle}`,
    },
  ];

  const post = [
    hook,
    '',
    empathyLine,
    situation.worry ? `${situation.worry} — 이런 분들이 많이 봐요.` : '',
    '',
    r3,
    '',
    '더 정확한 건 여덟 글자에서 확인할 수 있어요.',
    `${handle} 프로필 링크에서 무료로 볼 수 있어요.`,
    '',
    hashtags.join(' '),
  ]
    .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
    .join('\n')
    .trim();

  const titles = [situation.label, situation.hooks[0], situation.titles[0], situation.titles[1]].filter(
    (t, i, arr) => arr.indexOf(t) === i,
  );

  return {
    situationId: situation.id,
    group: situation.group,
    title: situation.label,
    titles: titles.slice(0, 3),
    cuts,
    script,
    captions,
    cards,
    post,
    hashtags,
    voice: { tone, toneName: plan.name, rate: plan.rate, pitch: plan.pitch, note: plan.note },
    askLines: asks,
    seconds: Math.round(estimateSeconds(script, plan.rate) * 10) / 10,
    chars: script.join('').replace(/\s+/g, '').length,
  };
}

// ── 검수 ────────────────────────────────────────────────────────────────

/** 해무리 카드·릴스 공통 금지어 (20개 주제에서 0건이던 목록) */
export const BANNED_WORDS = [
  '적중',
  '소름',
  '대박',
  '100%',
  '보장',
  '무조건',
  '액운',
  '재앙',
  '운명',
  '우울증',
  '대운 터',
];

/** 나레이션에 쓸 수 있는 문자 — 한글·공백·마침표·물음표·쉼표·숫자만 */
const NARRATION_OK = /^[가-힣0-9\s.?!,]+$/;

export type LintLevel = 'fail' | 'warn';
export type LintItem = { level: LintLevel; where: string; text: string; note: string };

/**
 * 발행 전 자동 검수 — 금지어·허용 문자·줄 길이·중복·전체 길이를 봅니다.
 * 실패(fail)가 하나라도 있으면 발행 전에 고쳐야 합니다.
 */
export function lintKit(kit: Kit): { ok: boolean; items: LintItem[] } {
  const items: LintItem[] = [];
  const all = [...kit.script, ...kit.captions, ...kit.cards.flatMap((c) => [c.title, ...c.body]), kit.post];

  for (const word of BANNED_WORDS) {
    for (const text of all) {
      if (text.includes(word)) {
        items.push({ level: 'fail', where: '금지어', text, note: `「${word}」는 쓰지 않아요` });
      }
    }
  }

  kit.script.forEach((line, i) => {
    if (!NARRATION_OK.test(line)) {
      const bad = Array.from(new Set(line.replace(/[가-힣0-9\s.?!,]/g, '').split(''))).join(' ');
      items.push({
        level: 'fail',
        where: `${i + 1}번 컷`,
        text: line,
        note: `나레이션에 쓸 수 없는 문자: ${bad}`,
      });
    }
    if (line.length > 30) {
      items.push({ level: 'warn', where: `${i + 1}번 컷`, text: line, note: '한 줄이 길어요 (26자 안쪽 권장)' });
    }
    if (line.length < 8) {
      items.push({ level: 'warn', where: `${i + 1}번 컷`, text: line, note: '한 줄이 짧아 자막이 비어 보여요' });
    }
  });

  kit.script.forEach((line, i) => {
    if (kit.script.indexOf(line) !== i) {
      items.push({ level: 'warn', where: `${i + 1}번 컷`, text: line, note: '같은 문장이 두 번 나와요' });
    }
  });

  const syllables = countSyllables(kit.script.join(' '));
  if (syllables < 60) {
    items.push({ level: 'warn', where: '전체', text: `${syllables}음절`, note: '20초보다 짧아요' });
  }
  if (syllables > 200) {
    items.push({ level: 'warn', where: '전체', text: `${syllables}음절`, note: '너무 길어요 (35초를 넘습니다)' });
  }

  return { ok: !items.some((i) => i.level === 'fail'), items };
}

// ── 자유 입력 → 상황 찾기 ────────────────────────────────────────────────

const GROUP_WORDS: Record<GroupId, string[]> = {
  love: ['썸', '소개팅', '연애', '호감', '고백', '설렘', '권태', '첫인상'],
  breakup: ['이별', '헤어', '헤어진', '차단', '미련', '전남친', '전여친'],
  reunion: ['재회', '다시 만나', '연락', '붙잡', '그 사람'],
  crush: ['짝사랑', '좋아하는 사람', '짝남', '짝녀', '고백', '다가가'],
  marriage: ['결혼', '부부', '시댁', '처가', '신혼', '비혼', '육아'],
  work: ['회사', '직장', '이직', '상사', '퇴사', '연봉', '커리어', '사업', '창업'],
  money: ['돈', '월급', '빚', '재물', '지출', '구독', '부수입', '보험'],
  relation: ['친구', '관계', '모임', '동료', '거리', '사람에게'],
  family: ['부모', '엄마', '아빠', '자녀', '아이', '형제', '가족', '명절'],
  self: ['지침', '지쳐', '번아웃', '자존감', '감정', '비교', '무기력', '회복'],
  newyear: ['2027', '신년', '내년', '삼재', '연말', '올해', '새해'],
};

export type Match = { situationId: string; score: number; why: string };

/**
 * "요즘 재회하고 싶은데 연락을 못 하겠어요" 같은 자유 입력에서
 * 가장 가까운 상황 3개를 골라 줍니다. (사전 기반, 서버 호출 없음)
 */
export function matchSituations(text: string, limit = 3): Match[] {
  const q = (text ?? '').trim().toLowerCase();
  if (q.length < 2) return [];
  const scored = SITUATIONS.map((s) => {
    let score = 0;
    const hits: string[] = [];

    for (const w of GROUP_WORDS[s.group]) {
      if (q.includes(w)) {
        score += 3;
        hits.push(w);
      }
    }
    for (const tag of s.tags) {
      if (q.includes(tag.toLowerCase())) {
        score += 4;
        hits.push(tag);
      }
    }
    const words = [s.label, s.worry, s.signal, ...s.hooks].join(' ').toLowerCase();
    for (const chunk of q.split(/[\s,.?!]+/)) {
      if (chunk.length >= 2 && words.includes(chunk)) {
        score += 1;
        hits.push(chunk);
      }
    }
    return { situationId: s.id, score, why: Array.from(new Set(hits)).slice(0, 3).join(', ') };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.situationId.localeCompare(b.situationId));

  const top = scored.slice(0, limit);
  // 같은 묶음이 셋을 다 차지하면 다른 묶음도 하나 섞어 줍니다.
  if (top.length >= 2) {
    const groups = new Set(top.map((t) => situationOf(t.situationId).group));
    if (groups.size === 1) {
      const other = scored.find((x) => !groups.has(situationOf(x.situationId).group));
      if (other) top[top.length - 1] = other;
    }
  }
  return top;
}

/** 상황 묶음만 추정 (편성·필터용) */
export function inferGroup(text: string): GroupId | null {
  const q = (text ?? '').toLowerCase();
  let best: { g: GroupId; n: number } | null = null;
  for (const [g, words] of Object.entries(GROUP_WORDS) as [GroupId, string[]][]) {
    const n = words.filter((w) => q.includes(w)).length;
    if (n > 0 && (!best || n > best.n)) best = { g, n };
  }
  return best?.g ?? null;
}

/** 카드 5장 제목만 미리 보기용으로 */
export function cardTitles(kit: Kit): string[] {
  return kit.cards.map((c) => c.title);
}
