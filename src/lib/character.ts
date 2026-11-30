/**
 * v3.1 — 일간 10 캐릭터 · 한눈에 보는 테스트형 요약 뱃지.
 *
 * 캐릭터는 '문', 근거는 '방'입니다. 캐릭터 이름으로 들어오고,
 * 옆의 칩(재물그릇 스타일·매력 포인트·올해의 한 단어)에서 원국 근거를 함께 보여 줍니다.
 * 모든 칩은 명식 규칙표에서 결정적으로 계산합니다(난수 없음).
 */
import type { Element, Stem } from './data';
import { yearFortune } from './forecast';
import { todayInSeoul, type ChartResult } from './engine';
import type { DailyFortune } from './engine';
import { DAY_MASTER } from './readings';

export interface DayCharacter {
  stem: Stem;
  /** 캐릭터 이름 — 큰나무 · 덩굴 · 해 · 촛불 · 산 · 밭 · 칼 · 보석 · 바다 · 샘물 */
  name: string;
  emoji: string;
  element: Element;
  /** 한 줄 성격 (v3.0 구어체) */
  oneLine: string;
  /** 그림자 한 줄 */
  shadow: string;
}

/** 리서치 §P0-2 표의 캐릭터를 그대로 씁니다. 새 신화를 만들지 않습니다. */
export const DAY_CHARACTER: Record<Stem, DayCharacter> = {
  갑: { stem: '갑', name: '큰나무', emoji: '🌳', element: '목', oneLine: '한번 정하면 끝까지 가는 사람이에요.', shadow: '고집이 나올 땐 “한 번만 더 들어볼까”가 약이에요.' },
  을: { stem: '을', name: '덩굴', emoji: '🌿', element: '목', oneLine: '눈치 빠르고, 어디서든 길을 찾아요.', shadow: '내 의사를 자꾸 미루고 있진 않나요?' },
  병: { stem: '병', name: '해', emoji: '☀️', element: '화', oneLine: '숨기지 않고 비추는 사람이라, 옆이 밝아져요.', shadow: '말이 앞설 때 한 박자만 쉬어 가요.' },
  정: { stem: '정', name: '촛불', emoji: '🕯️', element: '화', oneLine: '작은 것도 오래 기억하고 마음으로 읽어요.', shadow: '걱정이 촛불을 흔들어요. 불씨는 괜찮아요.' },
  무: { stem: '무', name: '산', emoji: '⛰️', element: '토', oneLine: '쉽게 흔들리지 않아서, 사람들이 기대요.', shadow: '내 몫까지 다 떠안고 있진 않나요?' },
  기: { stem: '기', name: '밭', emoji: '🌾', element: '토', oneLine: '하나하나 키워서 결실로 만드는 사람이에요.', shadow: '남의 밭까지 돌보다 내 밭이 마를 수 있어요.' },
  경: { stem: '경', name: '칼', emoji: '🗡️', element: '금', oneLine: '결론이 빠르고, 맡은 건 끝까지 지켜요.', shadow: '자를 때와 세울 때를 구분하면 훨씬 좋아요.' },
  신: { stem: '신', name: '보석', emoji: '💎', element: '금', oneLine: '기준이 높고, 디테일에서 빛나요.', shadow: '완벽하지 않으면 시작 못 하는 건 아닌지.' },
  임: { stem: '임', name: '바다', emoji: '🌊', element: '수', oneLine: '크게 담고, 크게 흘려보내요.', shadow: '막으면 돌아가요. 흐르게 두면 됩니다.' },
  계: { stem: '계', name: '샘물', emoji: '💧', element: '수', oneLine: '조용히 스며들어 결국 다 이뤄내요.', shadow: '혼자 새지 말고, 한 번은 말해 보세요.' },
};

export interface CharacterChip {
  key: 'wealth' | 'charm' | 'word';
  label: string;
  value: string;
  note: string;
}

const TEN_GOD_WORD: Record<string, string> = {
  비견: '내 속도',
  겁재: '나눔',
  식신: '여유',
  상관: '표현',
  편재: '기회',
  정재: '정리',
  편관: '돌파',
  정관: '책임',
  편인: '몰입',
  정인: '배움',
};

const ELEMENT_CHARM: Record<Element, string> = {
  목: '다정한 말투',
  화: '밝은 에너지',
  토: '편안한 분위기',
  금: '단정한 결',
  수: '조용한 지혜',
};

/** 재물그릇 스타일 — 재성·식상·비겁·관성 비율로 판정합니다. */
export function wealthStyle(chart: ChartResult): { value: string; note: string } {
  const g = chart.groupCounts;
  const jae = g['재성'] ?? 0;
  const sik = g['식상'] ?? 0;
  const bi = g['비겁'] ?? 0;
  const gwan = g['관성'] ?? 0;
  if (jae >= sik && jae >= bi && jae > 0) {
    return { value: '모으는 형', note: '들어온 돈을 남기는 힘이 커요. 크게 벌기보다 오래 굴리는 쪽이 맞아요.' };
  }
  if (sik >= jae && sik >= bi && sik > 0) {
    return { value: '만들어 버는 형', note: '내 손으로 만들어 값으로 바꿀 때 돈이 따라와요.' };
  }
  if (bi >= jae && bi > 0) {
    return { value: '나눠 쓰는 형', note: '사람과 함께 쓰는 자리가 많아요. 몫을 먼저 정하면 새지 않아요.' };
  }
  if (gwan > 0) {
    return { value: '쌓아 올리는 형', note: '단계를 밟아 올라가는 쪽이 잘 맞아요. 기록이 곧 자산이 돼요.' };
  }
  return { value: '차곡차곡 형', note: '한 번에 크게 움직이기보다 매달 조금씩 쌓는 쪽이 편해요.' };
}

/** 매력 포인트 — 명식에 잡힌 신살, 없으면 일간 오행으로 정합니다. */
export function charmPoint(chart: ChartResult): { value: string; note: string } {
  const sals = new Set(chart.pillars.flatMap((p) => p.sals));
  if (sals.has('도화')) return { value: '분위기형', note: '말보다 공기로 남는 타입이에요. 처음 만난 사람이 오래 기억해요.' };
  if (sals.has('홍염')) return { value: '눈빛형', note: '표정과 눈빛이 먼저 말을 걸어요. 사진보다 실물이 낫다는 말을 들어요.' };
  if (sals.has('화개')) return { value: '묘한 결', note: '혼자 있는 시간이 깊이를 만들어요. 취향이 분명해서 팬이 생겨요.' };
  return { value: ELEMENT_CHARM[chart.dayMasterElement], note: `${chart.dayMasterElement}의 결이 그대로 매력이 돼요. 억지로 바꾸지 않아도 통해요.` };
}

/** 올해의 한 단어 — 올해 세운 천간의 십성에서 한 단어로 뽑습니다. */
export function yearWord(chart: ChartResult, year = todayInSeoul().year): { value: string; note: string } {
  const yf = yearFortune(chart, year);
  const word = TEN_GOD_WORD[yf.tenGod] ?? '균형';
  return { value: word, note: `${year}년 ${yf.pillar.korean}(${yf.tenGod})의 결 — ${yf.theme}` };
}

export function characterChips(chart: ChartResult, year = todayInSeoul().year): CharacterChip[] {
  const wealth = wealthStyle(chart);
  const charm = charmPoint(chart);
  const word = yearWord(chart, year);
  return [
    { key: 'wealth', label: '재물그릇 스타일', ...wealth },
    { key: 'charm', label: '매력 포인트', ...charm },
    { key: 'word', label: '올해의 한 단어', ...word },
  ];
}

/** 풀이 탭 상단 한 줄 — '큰나무 · 한번 정하면 끝까지 가는 사람' */
export function characterHeadline(chart: ChartResult): { name: string; emoji: string; oneLine: string; shadow: string } {
  const c = DAY_CHARACTER[chart.dayMaster];
  return { name: c.name, emoji: c.emoji, oneLine: c.oneLine, shadow: c.shadow };
}

/** 오늘 카드의 미니 칩 — 오늘의 기운을 한 단어로 */
export function todayChips(fortune: DailyFortune): string[] {
  return [fortune.band.label, ...fortune.basis.slice(0, 2)];
}

/** 풀이 한 줄 요약 (공유 카드·헤드라인 공용) */
export function personLine(chart: ChartResult): string {
  return `${DAY_CHARACTER[chart.dayMaster].name} — ${DAY_CHARACTER[chart.dayMaster].oneLine}`;
}

export function dayMasterTitle(chart: ChartResult): string {
  return DAY_MASTER[chart.dayMaster].title;
}
