/**
 * v3.0 — 해석 조립.
 *
 * 화면에 보이는 문장은 여기서만 만듭니다. 명리 용어(십성·신살 이름)는
 * 근거(evidence) 배열로만 나가고, 본문은 일상 말 + ~해요체를 씁니다.
 */
import {
  BRANCH_ELEMENT,
  ELEMENT_CONTROLS,
  ELEMENT_GENERATES,
  STEM_COMBINE,
  branchRelation,
  type Branch,
  type Element,
} from './data';
import type { ChartResult, DailyFortune, AdviceTag } from './engine';
import { compatCare, type CompatPoint } from './forecast';
import {
  DAY_BRANCH_READING,
  DAY_MASTER,
  GROUP_READING,
  LOVE_READING,
  PLAIN_SAL,
  PLAIN_TEN_GOD,
  SAL_READING,
} from './readings';
import { josa } from './text';

/** 십성 용어 → 화면에 보이는 말 */
export function plainTenGod(term: string): string {
  return PLAIN_TEN_GOD[term] ?? term;
}

/** 신살 이름 → 화면에 보이는 말 */
export function plainSal(term: string): string {
  return PLAIN_SAL[term] ?? term;
}

function strongestOf<T extends string>(counts: Record<T, number>): [T, number] {
  return (Object.entries(counts) as Array<[T, number]>).sort((a, b) => b[1] - a[1])[0];
}
function weakestOf<T extends string>(counts: Record<T, number>): [T, number] {
  return (Object.entries(counts) as Array<[T, number]>).sort((a, b) => a[1] - b[1])[0];
}

/* ------------------------------------------------------------------ */
/* 1. 풀이 — 네 가지 질문 카드                                          */
/* ------------------------------------------------------------------ */

export interface PersonCardView {
  title: string;
  keywords: string[];
  outside: string;
  inside: string;
  strength: string;
  weakSpot: string;
  note: string;
  evidence: string[];
}

/** "나는 어떤 사람?" */
export function personCard(chart: ChartResult): PersonCardView {
  const dm = DAY_MASTER[chart.dayMaster];
  const [strongEl, strongCount] = strongestOf(chart.elementCounts as Record<Element, number>);
  const [weakEl, weakCount] = weakestOf(chart.elementCounts as Record<Element, number>);
  return {
    title: `${chart.dayMaster}${josa(chart.dayMaster, '은/는')} — ${dm.title}`,
    keywords: dm.keywords,
    outside: dm.outside,
    inside: dm.inside,
    strength: dm.strength,
    weakSpot: dm.shadow,
    note: dm.note,
    evidence: [
      `일간: ${chart.dayMaster}(${dm.symbol})`,
      `가장 강한 오행: ${strongEl} ${strongCount}개 / 가장 적은 오행: ${weakEl} ${weakCount}개`,
      `일지: ${chart.pillars.find((p) => p.key === 'day')?.branch ?? '-'} · 십성 분포 ${Object.entries(chart.groupCounts).filter(([, c]) => c > 0).map(([g, c]) => `${g} ${c}`).join(' · ')}`,
    ],
  };
}

export interface MoneyCardView {
  title: string;
  style: string;
  leak: string;
  work: string;
  evidence: string[];
}

/** "돈과 일, 어떻게 풀릴까?" */
export function moneyCard(chart: ChartResult): MoneyCardView {
  const [dominant, count] = strongestOf(chart.groupCounts as Record<string, number>);
  const group = GROUP_READING[dominant] ?? GROUP_READING['비겁'];
  const total = Object.values(chart.groupCounts).reduce((a, b) => a + b, 0) || 1;
  return {
    title: group.title,
    style: group.money,
    leak: group.leak,
    work: group.work,
    evidence: [
      `십성 분포(천간+지지 본기): ${Object.entries(chart.groupCounts).filter(([, c]) => c > 0).map(([g, c]) => `${g} ${c}`).join(' · ')}`,
      `가장 많은 계열: ${dominant} ${count}개 (${Math.round((count / total) * 100)}%)`,
      `일간 ${chart.dayMaster}(${chart.dayMasterElement}) · 오행 분포 ${(Object.entries(chart.elementCounts) as Array<[Element, number]>).map(([e, c]) => `${e}${c}`).join(' ')}`,
    ],
  };
}

export interface LoveCardView {
  title: string;
  attract: string;
  pattern: string;
  care: string;
  rhythm: string;
  sals: Array<{ label: string; text: string }>;
  evidence: string[];
}

/** "연애와 인간관계는?" */
export function loveCard(chart: ChartResult): LoveCardView {
  const love = LOVE_READING[chart.dayMaster];
  const dayBranch = chart.pillars.find((p) => p.key === 'day')?.branch ?? chart.pillars[2].branch;
  const sals = Array.from(new Set(chart.pillars.flatMap((p) => p.sals)));
  return {
    title: '사람 사이의 나',
    attract: love.attract,
    pattern: love.pattern,
    care: love.care,
    rhythm: DAY_BRANCH_READING[dayBranch],
    sals: sals.map((s) => ({ label: plainSal(s), text: SAL_READING[s] ?? '자체 규칙표에 따라 잡힌 자리예요.' })),
    evidence: [
      `일간 ${chart.dayMaster}(${DAY_MASTER[chart.dayMaster].symbol}) — 관계 풀이 기준`,
      `일지(관계·생활 자리): ${dayBranch}(${BRANCH_ELEMENT[dayBranch]})`,
      sals.length > 0 ? `명식에 잡힌 신살: ${sals.join(', ')}` : '명식에 잡히는 주요 신살은 없습니다.',
    ],
  };
}

/* ------------------------------------------------------------------ */
/* 2. 오늘 — 꼭 해볼 1가지 / 피할 1가지                                 */
/* ------------------------------------------------------------------ */

interface Action { do: string; avoid: string }

/**
 * 조언 태그에 맞춰 행동 팁을 고릅니다.
 * 같은 태그에서 나오므로 "사람을 만나세요"와 "사람을 피하세요"가 함께 나오지 않습니다.
 */
const TAG_ACTION: Record<AdviceTag | 'none', Action> = {
  rest: {
    do: '잘 먹고 20분이라도 푹 쉬어 보세요. 오늘은 회복이 제일 큰 성과예요.',
    avoid: '끼니를 거르고 일을 몰아서 하는 건 피하세요.',
  },
  money: {
    do: '돈이 오가는 일은 금액과 몫을 먼저 정해 두고 시작하세요.',
    avoid: '빌려주기, 함께 쓰는 돈으로 시작하는 건 피하세요.',
  },
  care: {
    do: '해야 할 일 중 제일 무거운 것 하나만 골라 손대 보세요.',
    avoid: '중요한 결정을 감정이 올라온 채로 바로 내리는 건 피하세요.',
  },
  focus: {
    do: '미뤄 둔 서류·정산·연락 중 하나를 오늘 안에 끝내세요.',
    avoid: '충동구매나 즉흥 약속으로 하루를 크게 바꾸는 건 피하세요.',
  },
  expression: {
    do: '하고 싶은 말은 한 번 다듬어서, 부드럽게 전해 보세요.',
    avoid: '윗사람이나 가족에게 바로 쏘아붙이는 건 피하세요.',
  },
  'people-up': {
    do: '미뤄 둔 연락 하나를 먼저 꺼내 보세요. 오늘은 먼저 다가가는 쪽이 이겨요.',
    avoid: '약속을 잡아 놓고 시간을 어기는 건 피하세요.',
  },
  'people-down': {
    do: '혼자 정리하는 시간을 20분 확보하세요. 그게 오늘의 충전이에요.',
    avoid: '사람 많은 자리를 여러 개 겹쳐 잡는 건 피하세요.',
  },
  out: {
    do: '가까운 곳이라도 나가 보세요. 움직이는 자리에 기회가 붙어요.',
    avoid: '집에만 있으면서 고민을 키우는 건 피하세요.',
  },
  none: {
    do: '평소 페이스대로 하나씩 끝내 보세요. 무리하지 않는 게 제일 좋아요.',
    avoid: '계획을 갑자기 크게 바꾸는 건 피하세요.',
  },
};

export function todayActions(fortune: DailyFortune): Action {
  const tag = fortune.adviceItems[0]?.tags[0] ?? 'none';
  return TAG_ACTION[tag] ?? TAG_ACTION.none;
}

/** 오늘 카드의 말풍선 한 마디 — 점수대에 따라 다르게 */
export function todayBubble(fortune: DailyFortune): string {
  if (fortune.score >= 80) return '오늘은 이런 날이에요! 마음껏 움직여도 좋아요';
  if (fortune.score >= 65) return '오늘은 이런 날이에요! 한 걸음 나가 보세요';
  if (fortune.score >= 50) return '오늘은 이런 날이에요. 무리 없이 가면 돼요';
  if (fortune.score >= 38) return '오늘은 이런 날이에요. 조금 천천히 가요';
  return '오늘은 이런 날이에요. 푹 쉬어도 괜찮아요';
}

/* ------------------------------------------------------------------ */
/* 3. 궁합 — 대화 템포 / 서운해지는 포인트 / 화해 팁                     */
/* ------------------------------------------------------------------ */

export interface CompatHints {
  tempo: string;
  hurt: string;
  heal: string;
  good: string[];
  care: string[];
}

/**
 * 두 사람의 오행·지지 관계로 관계 예시를 만듭니다. 판정·점수는 forecast.compatibility가 맡습니다.
 *
 * `tension`에는 궁합 계산 결과의 `tension` 배열을 그대로 넘깁니다. 화면의 '부딪히는 지점'
 * 목록과 한 줄 정리가 **같은 배열**에서 나오도록, 이 목록은 받은 배열만 봅니다. (v3.1.2)
 */
export function compatHints(a: ChartResult, b: ChartResult, tension: CompatPoint[] = []): CompatHints {
  const aEl = a.dayMasterElement;
  const bEl = b.dayMasterElement;
  const aDay = a.pillars.find((p) => p.key === 'day')?.branch ?? a.pillars[2].branch;
  const bDay = b.pillars.find((p) => p.key === 'day')?.branch ?? b.pillars[2].branch;
  const combine = STEM_COMBINE.find(
    (c) => c.pair.includes(a.dayMaster) && c.pair.includes(b.dayMaster) && a.dayMaster !== b.dayMaster,
  );
  const rel = aDay === bDay ? null : branchRelation(aDay, bDay);

  let tempo: string;
  if (combine) tempo = '말이 잘 통하는 템포예요. 한 사람이 말을 꺼내면 다른 사람이 자연스럽게 이어받아요.';
  else if (aEl === bEl) tempo = '생각의 속도가 비슷해요. 말하지 않아도 아는 척하다가, 가끔 크게 어긋나요.';
  else if (ELEMENT_GENERATES[aEl] === bEl || ELEMENT_GENERATES[bEl] === aEl) {
    tempo = '한쪽이 말을 걸면 다른 쪽이 받아 주는 템포예요. 대화가 길게 이어지는 편이에요.';
  } else if (ELEMENT_CONTROLS[aEl] === bEl || ELEMENT_CONTROLS[bEl] === aEl) {
    tempo = '한쪽은 빨리 결론을 내고 싶고, 다른 쪽은 한 번 더 생각하고 싶어 해요. 말의 속도가 다르게 느껴질 수 있어요.';
  } else {
    tempo = '서로 다른 결이라 대화의 온도를 맞추는 데 조금 시간이 걸려요.';
  }

  // `서운해지는 포인트`는 같은 화면의 `부딪히는 지점` 목록(tension → care)과 어긋나지 않아야 합니다.
  // 일지 관계가 없어도 천간 상극·오행 과다로 목록이 채워질 수 있으므로, 목록이 있을 때는 범위를 밝혀 씁니다. (v4.0)
  const hasCare = tension.length > 0;
  let hurt: string;
  if (rel?.type === '충') hurt = '약속 시간이나 계획이 갑자기 바뀔 때 서운해져요. "왜 말 안 했어"가 제일 자주 나오는 말이에요.';
  else if (rel?.type === '형') hurt = '한쪽이 농담으로 던진 말을 다른 쪽이 오래 기억해요. 말투가 서운함의 씨앗이 돼요.';
  else if (rel?.type === '파') hurt = '작은 약속이 자꾸 어긋나면 "나는 우선순위가 아닌가" 하는 마음이 생겨요.';
  else if (rel?.type === '해') hurt = '연락이 뜸해질 때 오해가 쌓여요. 확인하지 않고 혼자 결론을 내리기 쉬워요.';
  else if (hasCare) hurt = '생활 자리(일지)에서는 크게 부딪히는 자리가 적어요. 대신 아래 목록에 적은 자리만 조심하면 편한 사이예요.';
  else if (rel?.type === '육합' || aDay === bDay) hurt = '크게 부딪히는 자리는 적어요. 대신 너무 편해서 서로의 필요를 말하지 않고 넘어가요.';
  else hurt = '특별히 부딪히는 자리는 없어요. 그래도 서로의 속도는 한 번씩 확인해 주세요.';

  let heal: string;
  if (rel?.type === '충') heal = '다툰 날엔 결론을 내려 하지 말고, 다음 날 "어제 내가 세게 말했어"로 시작해 보세요.';
  else if (rel?.type === '형') heal = '서운한 말은 그날 안에 짧게 하세요. 길게 설명하면 또 싸워요.';
  else if (rel?.type === '파' || rel?.type === '해') heal = '약속은 문자로 남기고, 하루 한 번 짧게라도 안부를 주고받으면 금이 안 생겨요.';
  else heal = '좋을 때도 "고마워"를 말로 해 두세요. 그 한마디가 오래 가는 비결이에요.';

  const good: string[] = [];
  if (combine) good.push('두 사람의 중심 기운이 서로 끌리는 짝이에요. 함께 있을 때 편안하다는 말이 나와요.');
  if (aEl === bEl) good.push('닮은 결이라 취향과 리듬이 비슷해요. 말하지 않아도 통하는 게 많아요.');
  if (ELEMENT_GENERATES[aEl] === bEl) good.push('한 사람의 기운이 다른 사람을 편하게 채워 줘요. 기대어 쉬기 좋은 사이예요.');
  if (ELEMENT_GENERATES[bEl] === aEl) good.push('반대 방향으로도 서로를 채워 줘요. 힘들 때 먼저 알아차리는 쪽이 생겨요.');
  if (rel?.type === '육합') good.push('생활 리듬이 잘 맞아요. 함께 있는 시간이 길어도 덜 지쳐요.');
  if (aDay === bDay) good.push('생활 습관이 비슷해서 함께 계획을 세우기 편해요.');
  const aLack = (Object.entries(a.elementCounts) as Array<[Element, number]>).filter(([, c]) => c <= 1).map(([e]) => e);
  const bFill = aLack.filter((e) => b.elementCounts[e] >= 2);
  if (bFill.length > 0) good.push('내게 부족한 기운을 상대가 타고나서, 함께 있으면 이상하게 마음이 놓여요.');
  if (good.length === 0) good.push('두드러지는 합은 없지만, 담담하게 오래 가는 조합이에요.');

  const care: string[] = compatCare(tension);

  return { tempo, hurt, heal, good, care };
}
