/**
 * 맞춤 사주 — 만세력으로 실제 명식을 계산해 카테고리별 문장 3개와 배지를 만듭니다.
 *
 * 원칙
 * - 팩(다나피클 템플릿)의 문구는 그대로 두고, '이 사람의 명식'에서 나온 문장만 한 줄씩 더합니다.
 * - 문장은 전부 ~요체, 금지어 0건. 단정하지 않고 '편이에요/때가 있어요'로 끝냅니다.
 * - 명리 용어(재성·관성 등)는 팩 카드에서 이미 쓰는 수준까지만 씁니다.
 */
import { getTenGod } from 'manseryeok';
import { BRANCHES_HANJA, STEMS_HANJA, type Element } from './data';
import { computeChart, currentAge, type BirthInput, type ChartResult } from './engine';
import type { CategoryId, ChartSummary } from './types';

const GROUP_LABEL = ['비겁', '식상', '재성', '관성', '인성'] as const;
type Group = (typeof GROUP_LABEL)[number];

/** 십성 그룹별 문장 — 카테고리마다 그 자리에서의 의미가 다릅니다. */
const TG: Record<CategoryId, Record<Group, string>> = {
  love: {
    비겁: '내 자리를 먼저 지키려는 마음이 커요.',
    식상: '좋아하는 마음을 표현하는 쪽이 편해요.',
    재성: '마음만이 아니라 현실도 같이 보는 편이에요.',
    관성: '기준이 분명한 사람에게 마음이 가요.',
    인성: '오래 알아 가야 마음이 열려요.',
  },
  family: {
    비겁: '가족 안에서 내 몫을 지키려는 마음이 커요.',
    식상: '집에서는 말로 푸는 쪽이 편해요.',
    재성: '챙기고 돌보는 방식으로 애정을 보여요.',
    관성: '예의와 순서를 중요하게 여겨요.',
    인성: '받은 마음을 오래 담아 두는 편이에요.',
  },
  work: {
    비겁: '내 일은 내가 끝까지 하는 편이에요.',
    식상: '만들고 표현하는 일에서 힘이 나요.',
    재성: '성과가 눈에 보이는 일이 맞아요.',
    관성: '기준과 순서가 있는 자리에서 편해요.',
    인성: '배우고 정리하는 일에서 오래 가요.',
  },
  money: {
    비겁: '벌면 내 몫부터 챙기는 편이에요.',
    식상: '내 손으로 만들어 버는 쪽이에요.',
    재성: '돈이 도는 감각이 빨라요.',
    관성: '정해진 통로로 버는 게 편해요.',
    인성: '아끼고 모으는 쪽에 강해요.',
  },
  newyear: {
    비겁: '내 자리를 새로 세우는 쪽으로 움직여요.',
    식상: '밖으로 내보내는 일이 늘어나요.',
    재성: '현실 감각이 또렷해지는 쪽이에요.',
    관성: '기준이 세워지고 책임이 늘어나요.',
    인성: '배우고 채우는 쪽으로 기울어요.',
  },
};

/** 오행이 가장 많을 때 — 그 기운이 그 자리에서 어떻게 나오는지. */
const EL: Record<CategoryId, Record<Element, string>> = {
  love: {
    목: '마음이 먼저 자라나는 쪽이라, 시작이 빨라요.',
    화: '끌리면 빠르게 달아오르는 편이에요.',
    토: '한번 정한 사람을 오래 보는 편이에요.',
    금: '선이 분명해야 마음이 놓여요.',
    수: '속마음을 오래 담아 두는 편이에요.',
  },
  family: {
    목: '집 안에서 먼저 손을 내미는 쪽이에요.',
    화: '감정이 얼굴에 먼저 올라와요.',
    토: '한 번 굳은 분위기를 오래 끌고 가요.',
    금: '말이 짧아서 차갑게 들릴 때가 있어요.',
    수: '속으로 정리하고 나서 말해요.',
  },
  work: {
    목: '일이 커지는 방향으로 먼저 움직여요.',
    화: '속도가 붙을 때 몰입이 강해요.',
    토: '한 자리를 깊게 파는 쪽이에요.',
    금: '마무리와 정리가 정확해요.',
    수: '생각을 오래 하고 한 번에 움직여요.',
  },
  money: {
    목: '새로 들어올 길을 먼저 찾아요.',
    화: '쓰는 속도가 버는 속도를 앞지를 때가 있어요.',
    토: '모아 두는 힘이 좋아요.',
    금: '계산이 정확해서 덜 새요.',
    수: '돈의 흐름을 읽는 감이 있어요.',
  },
  newyear: {
    목: '뻗어 나가려는 마음과 흙의 무게가 부딪혀요.',
    화: '열기는 있는데 결과는 천천히 와요.',
    토: '같은 결이 겹쳐서 더 무거워질 수 있어요.',
    금: '정리하고 덜어내는 쪽이 잘 맞아요.',
    수: '멀리 보고 움직이면 편해요.',
  },
};

const GROUP_OF: Record<string, Group> = {
  비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성',
  편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성', 일간: '비겁',
};

const groupOf = (tenGod: string): Group => GROUP_OF[tenGod] ?? '비겁';

export const DEFAULT_INPUT: BirthInput = {
  name: '',
  gender: 'female',
  calendar: 'solar',
  isLeapMonth: false,
  year: 1991,
  month: 7,
  day: 30,
  hour: 12,
  minute: 0,
  unknownTime: true,
  placeId: 'unknown',
  trueSolarTime: false,
  dayBoundary: 'midnight',
};

function dominantElement(chart: ChartResult): Element {
  let best: Element = '목';
  for (const el of ['목', '화', '토', '금', '수'] as Element[]) {
    if (chart.elementCounts[el] > chart.elementCounts[best]) best = el;
  }
  return best;
}

function topGroup(chart: ChartResult): Group {
  let best: Group = '비겁';
  for (const g of GROUP_LABEL) {
    if ((chart.groupCounts[g] ?? 0) > (chart.groupCounts[best] ?? 0)) best = g;
  }
  return best;
}

/** 지금 나이에 해당하는 대운 */
function currentLuck(chart: ChartResult, age: number): { group: Group; line: string } | null {
  if (!chart.luck) return null;
  const p = [...chart.luck.pillars].filter((x) => x.age <= age).pop();
  if (!p) return null;
  return {
    group: groupOf(getTenGod(chart.dayMaster, p.stem)),
    line: `${p.korean} 대운 · ${age}세 · ${p.age}~${p.age + 9}세`,
  };
}

/** 2027 정미년 */
const YEAR_2027 = { stem: '정', branch: '미' } as const;

export function computeSummary(input: BirthInput, category: CategoryId, now = new Date()): ChartSummary {
  const chart = computeChart(input);
  const age = currentAge({ year: chart.solar.year, month: chart.solar.month, day: chart.solar.day }, now);
  const dm = chart.dayMaster;

  const luck = currentLuck(chart, age);
  const luckGroup: Group = luck?.group ?? '비겁';

  const dom = dominantElement(chart);
  const domCount = chart.elementCounts[dom];
  const dayGroup = groupOf(chart.pillars[2].branchTenGod);
  const monthGroup = groupOf(chart.pillars[1].branchTenGod);
  const y2027Group = groupOf(getTenGod(dm, YEAR_2027.stem));

  const elemLine = (['목', '화', '토', '금', '수'] as Element[])
    .map((el) => ({ el, n: chart.elementCounts[el] }))
    .sort((a, b) => b.n - a.n)
    .filter((x) => x.n > 0)
    .map((x) => `${x.el} ${x.n}`)
    .join(' · ');

  const godLine = GROUP_LABEL
    .map((g) => ({ g, n: chart.groupCounts[g] ?? 0 }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .map((x) => `${x.g} ${x.n}`)
    .join(' · ');

  const moneyCount = chart.groupCounts['재성'] ?? 0;
  const moneyLine =
    moneyCount === 0
      ? '재성이 없어요. 돈은 정해진 길로 들어오지 않아요. 내가 만든 일에서 나와요.'
      : moneyCount === 1
        ? '재성이 하나예요. 한 갈래로 들어오는 대신 그 길이 깊어요.'
        : moneyCount === 2
          ? '재성이 두 개예요. 들어오는 길이 두 갈래로 나뉘어요.'
          : '재성이 여러 개예요. 버는 길이 많은 대신 새는 곳도 많아요.';

  const lines: string[] = (() => {
    switch (category) {
      case 'love':
        return [
          `배우자 자리인 일지에 ${dayGroup}이 앉아 있어요. ${TG.love[dayGroup]}`,
          `${dom} 기운이 ${domCount}개로 가장 많아요. ${EL.love[dom]}`,
          luck
            ? `지금 10년은 ${luckGroup} 구간이라, ${TG.love[luckGroup]}`
            : `2027년은 ${y2027Group}이 들어오는 해예요. ${TG.love[y2027Group]}`,
        ];
      case 'family':
        return [
          `가족 자리인 월주에 ${monthGroup}이 있어요. ${TG.family[monthGroup]}`,
          `${dom} 기운이 ${domCount}개로 가장 많아요. ${EL.family[dom]}`,
          `내 자리인 일지에는 ${dayGroup}이 앉아 있어요. ${TG.family[dayGroup]}`,
        ];
      case 'work':
        return [
          `일에서 가장 큰 자리는 ${topGroup(chart)}이에요. ${TG.work[topGroup(chart)]}`,
          `${dom} 기운이 ${domCount}개예요. ${EL.work[dom]}`,
          luck
            ? `지금 10년은 ${luckGroup} 구간이라, ${TG.work[luckGroup]}`
            : `2027년은 ${y2027Group}이 들어오는 해예요. ${TG.work[y2027Group]}`,
        ];
      case 'money':
        return [
          moneyLine,
          `${dom} 기운이 ${domCount}개로 가장 많아요. ${EL.money[dom]}`,
          luck
            ? `지금 10년은 ${luckGroup} 구간이라, ${TG.money[luckGroup]}`
            : `2027년은 ${y2027Group}이 들어오는 해예요. ${TG.money[y2027Group]}`,
        ];
      case 'newyear':
      default:
        return [
          `2027 정미년, ${dm} 일간에는 ${y2027Group}이 들어와요. ${TG.newyear[y2027Group]}`,
          `${dom} 기운이 ${domCount}개예요. ${EL.newyear[dom]}`,
          luck
            ? `지금 10년은 ${luckGroup} 구간이라, 1년 흐름과 겹쳐 봐야 해요. ${TG.newyear[luckGroup]}`
            : `2027년은 ${y2027Group}이 들어오는 해예요. ${TG.newyear[y2027Group]}`,
        ];
    }
  })();

  return {
    dayPillar: `${dm}${chart.pillars[2].branch}일주`,
    dayMaster: `${dm}${chart.dayMasterElement}`,
    elementLine: elemLine,
    tenGodLine: godLine,
    luckLine: luck?.line ?? '대운 계산 없음',
    badge: `${dm}${chart.pillars[2].branch}일주 · ${dom} ${domCount}개`,
    lines,
    pillars: chart.pillars.map((p) => `${p.stem}${p.branch}(${STEMS_HANJA[p.stem]}${BRANCHES_HANJA[p.branch]})`),
  };
}
