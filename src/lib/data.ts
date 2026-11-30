/**
 * 명리학 정적 데이터: 천간·지지·오행·지장간·12운성·합충형파해·신살 규칙표.
 * 계산 결과(만세력)는 manseryeok에 맡기고, 해석에 쓰이는 표만 여기에 둡니다.
 */

export type Element = '목' | '화' | '토' | '금' | '수';
export type Stem = '갑' | '을' | '병' | '정' | '무' | '기' | '경' | '신' | '임' | '계';
export type Branch = '자' | '축' | '인' | '묘' | '진' | '사' | '오' | '미' | '신' | '유' | '술' | '해';

export const STEMS: Stem[] = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
export const STEMS_HANJA: Record<Stem, string> = {
  갑: '甲', 을: '乙', 병: '丙', 정: '丁', 무: '戊',
  기: '己', 경: '庚', 신: '辛', 임: '壬', 계: '癸',
};
export const BRANCHES: Branch[] = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
export const BRANCHES_HANJA: Record<Branch, string> = {
  자: '子', 축: '丑', 인: '寅', 묘: '卯', 진: '辰', 사: '巳',
  오: '午', 미: '未', 신: '申', 유: '酉', 술: '戌', 해: '亥',
};

export const STEM_ELEMENT: Record<Stem, Element> = {
  갑: '목', 을: '목', 병: '화', 정: '화', 무: '토',
  기: '토', 경: '금', 신: '금', 임: '수', 계: '수',
};
export const STEM_YANG: Record<Stem, boolean> = {
  갑: true, 을: false, 병: true, 정: false, 무: true,
  기: false, 경: true, 신: false, 임: true, 계: false,
};
export const BRANCH_ELEMENT: Record<Branch, Element> = {
  자: '수', 축: '토', 인: '목', 묘: '목', 진: '토', 사: '화',
  오: '화', 미: '토', 신: '금', 유: '금', 술: '토', 해: '수',
};
export const BRANCH_YANG: Record<Branch, boolean> = {
  자: true, 축: false, 인: true, 묘: false, 진: true, 사: false,
  오: true, 미: false, 신: true, 유: false, 술: true, 해: false,
};
export const BRANCH_ANIMAL: Record<Branch, string> = {
  자: '쥐', 축: '소', 인: '호랑이', 묘: '토끼', 진: '용', 사: '뱀',
  오: '말', 미: '양', 신: '원숭이', 유: '닭', 술: '개', 해: '돼지',
};
/** 12시진 (각 지지가 담당하는 시간대) */
export const BRANCH_HOURS: Record<Branch, string> = {
  자: '23:00~01:00', 축: '01:00~03:00', 인: '03:00~05:00', 묘: '05:00~07:00',
  진: '07:00~09:00', 사: '09:00~11:00', 오: '11:00~13:00', 미: '13:00~15:00',
  신: '15:00~17:00', 유: '17:00~19:00', 술: '19:00~21:00', 해: '21:00~23:00',
};

export const ELEMENTS: Element[] = ['목', '화', '토', '금', '수'];

export const ELEMENT_META: Record<Element, {
  hanja: string; color: string; soft: string; ink: string;
  season: string; direction: string; directionDetail: string;
  weekdayColor: string; taste: string; keyword: string[]; luckyColors: string[];
}> = {
  목: {
    hanja: '木', color: '#3F6B4A', soft: '#E8EFE4', ink: '#2C4B33',
    season: '봄', direction: '동쪽', directionDetail: '동쪽 · 새벽 · 나무가 많은 곳',
    weekdayColor: '청록·연두', taste: '신맛', keyword: ['성장', '기획', '시작'],
    luckyColors: ['청록', '연두', '옥색'],
  },
  화: {
    hanja: '火', color: '#A8443A', soft: '#F8E7E2', ink: '#7E2F28',
    season: '여름', direction: '남쪽', directionDetail: '남쪽 · 한낮 · 볕이 드는 곳',
    weekdayColor: '붉은·주황', taste: '쓴맛', keyword: ['표현', '열정', '관계'],
    luckyColors: ['붉은색', '주황', '코랄'],
  },
  토: {
    hanja: '土', color: '#9A7B3F', soft: '#F4EBD8', ink: '#6E5528',
    season: '환절기', direction: '중앙', directionDetail: '중앙 · 남서쪽 · 흙과 돌이 있는 곳',
    weekdayColor: '황토·베이지', taste: '단맛', keyword: ['중심', '안정', '신뢰'],
    luckyColors: ['황토색', '베이지', '머스터드'],
  },
  금: {
    hanja: '金', color: '#6B6B72', soft: '#ECECEF', ink: '#4A4A50',
    season: '가을', direction: '서쪽', directionDetail: '서쪽 · 해질녘 · 금속과 흰빛',
    weekdayColor: '흰색·은색', taste: '매운맛', keyword: ['결단', '정리', '원칙'],
    luckyColors: ['흰색', '은색', '회색'],
  },
  수: {
    hanja: '水', color: '#37546B', soft: '#E5EDF2', ink: '#27404F',
    season: '겨울', direction: '북쪽', directionDetail: '북쪽 · 밤 · 물가',
    weekdayColor: '검정·남색', taste: '짠맛', keyword: ['지혜', '유연', '탐구'],
    luckyColors: ['남색', '검정', '물빛'],
  },
};

/** 오행 상생: A가 생하는 오행 */
export const ELEMENT_GENERATES: Record<Element, Element> = {
  목: '화', 화: '토', 토: '금', 금: '수', 수: '목',
};
/** 오행 상극: A가 극하는 오행 */
export const ELEMENT_CONTROLS: Record<Element, Element> = {
  목: '토', 토: '수', 수: '화', 화: '금', 금: '목',
};

/** 지장간(支藏干) — 여기·중기·정기 (표준표, 학파에 따라 조금 다름) */
export const JIJANGGAN: Record<Branch, Array<{ stem: Stem; role: '여기' | '중기' | '정기' }>> = {
  자: [{ stem: '임', role: '여기' }, { stem: '계', role: '정기' }],
  축: [{ stem: '계', role: '여기' }, { stem: '신', role: '중기' }, { stem: '기', role: '정기' }],
  인: [{ stem: '무', role: '여기' }, { stem: '병', role: '중기' }, { stem: '갑', role: '정기' }],
  묘: [{ stem: '갑', role: '여기' }, { stem: '을', role: '정기' }],
  진: [{ stem: '을', role: '여기' }, { stem: '계', role: '중기' }, { stem: '무', role: '정기' }],
  사: [{ stem: '무', role: '여기' }, { stem: '경', role: '중기' }, { stem: '병', role: '정기' }],
  오: [{ stem: '병', role: '여기' }, { stem: '기', role: '중기' }, { stem: '정', role: '정기' }],
  미: [{ stem: '정', role: '여기' }, { stem: '을', role: '중기' }, { stem: '기', role: '정기' }],
  신: [{ stem: '무', role: '여기' }, { stem: '임', role: '중기' }, { stem: '경', role: '정기' }],
  유: [{ stem: '경', role: '여기' }, { stem: '신', role: '정기' }],
  술: [{ stem: '신', role: '여기' }, { stem: '정', role: '중기' }, { stem: '무', role: '정기' }],
  해: [{ stem: '무', role: '여기' }, { stem: '갑', role: '중기' }, { stem: '임', role: '정기' }],
};

/** 12운성: 장생 시작 지지 — 갑해·을오·병인·정유·무인·기유·경사·신자·임신·계묘 */
const TWELVE_START: Record<Stem, Branch> = {
  갑: '해', 을: '오', 병: '인', 정: '유', 무: '인',
  기: '유', 경: '사', 신: '자', 임: '신', 계: '묘',
};
export const TWELVE_STAGES = ['장생', '목욕', '관대', '임관', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'] as const;
export type TwelveStage = (typeof TWELVE_STAGES)[number];

/** 일간 기준 해당 지지의 12운성 (포태법: 양간 순행·음간 역행) */
export function twelveStage(stem: Stem, branch: Branch): TwelveStage {
  const startIdx = BRANCHES.indexOf(TWELVE_START[stem]);
  const branchIdx = BRANCHES.indexOf(branch);
  const step = STEM_YANG[stem]
    ? (branchIdx - startIdx + 12) % 12
    : (startIdx - branchIdx + 12) % 12;
  return TWELVE_STAGES[step];
}

/** 천간합 (합화 오행) */
export const STEM_COMBINE: Array<{ pair: [Stem, Stem]; to: Element }> = [
  { pair: ['갑', '기'], to: '토' },
  { pair: ['을', '경'], to: '금' },
  { pair: ['병', '신'], to: '수' },
  { pair: ['정', '임'], to: '목' },
  { pair: ['무', '계'], to: '화' },
];

export const BRANCH_YUKHAP: Array<{ pair: [Branch, Branch]; to: Element }> = [
  { pair: ['자', '축'], to: '토' },
  { pair: ['인', '해'], to: '목' },
  { pair: ['묘', '술'], to: '화' },
  { pair: ['진', '유'], to: '금' },
  { pair: ['사', '신'], to: '수' },
  { pair: ['오', '미'], to: '토' },
];
export const BRANCH_CLASH: Array<[Branch, Branch]> = [
  ['자', '오'], ['축', '미'], ['인', '신'], ['묘', '유'], ['진', '술'], ['사', '해'],
];
export const BRANCH_PUNISH: Array<{ trio?: [Branch, Branch, Branch]; pair?: [Branch, Branch]; self?: Branch; label: string }> = [
  { trio: ['인', '사', '신'], label: '인사신 삼형' },
  { trio: ['축', '술', '미'], label: '축술미 삼형' },
  { pair: ['자', '묘'], label: '자묘 상형' },
  { self: '진', label: '진진 자형' },
  { self: '오', label: '오오 자형' },
  { self: '유', label: '유유 자형' },
  { self: '해', label: '해해 자형' },
];
export const BRANCH_BREAK: Array<[Branch, Branch]> = [
  ['자', '유'], ['축', '진'], ['인', '해'], ['묘', '오'], ['사', '신'], ['술', '미'],
];
export const BRANCH_HARM: Array<[Branch, Branch]> = [
  ['자', '미'], ['축', '오'], ['인', '사'], ['묘', '진'], ['신', '해'], ['유', '술'],
];
export const BRANCH_WONJIN: Array<[Branch, Branch]> = [
  ['자', '미'], ['축', '오'], ['인', '유'], ['묘', '신'], ['진', '해'], ['사', '술'],
];
export const BRANCH_GWIMUN: Array<[Branch, Branch]> = [
  ['자', '유'], ['축', '오'], ['인', '미'], ['묘', '신'], ['진', '해'], ['사', '술'],
];
/** 삼합국 (두 글자만 있어도 '반합'으로 봄) */
export const SAMHAP_GROUPS: Array<{ branches: [Branch, Branch, Branch]; to: Element; name: string }> = [
  { branches: ['인', '오', '술'], to: '화', name: '인오술 화국' },
  { branches: ['신', '자', '진'], to: '수', name: '신자진 수국' },
  { branches: ['해', '묘', '미'], to: '목', name: '해묘미 목국' },
  { branches: ['사', '유', '축'], to: '금', name: '사유축 금국' },
];

/** 삼합 기준 신살: 기준 지지가 속한 삼합국 → 대상 지지 */
export function samhapGroupOf(branch: Branch): [Branch, Branch, Branch] {
  return SAMHAP_GROUPS.find((g) => g.branches.includes(branch))!.branches;
}

export const SAL_META: Record<string, { hanja: string; short: string }> = {
  도화: { hanja: '桃花', short: '매력·인연' },
  역마: { hanja: '驛馬', short: '이동·변화' },
  화개: { hanja: '華蓋', short: '몰입·예술' },
  천을귀인: { hanja: '天乙貴人', short: '도움·귀인' },
  문창귀인: { hanja: '文昌貴人', short: '학습·글' },
  양인: { hanja: '羊刃', short: '강한 추진' },
  공망: { hanja: '空亡', short: '비움·여백' },
  원진: { hanja: '怨嗔', short: '서운함' },
  귀문관살: { hanja: '鬼門關煞', short: '예민·영감' },
  홍염: { hanja: '紅艶', short: '분위기·끌림' },
};

/** 천을귀인: 일간 기준 */
const CHEONEUL: Record<Stem, Branch[]> = {
  갑: ['축', '미'], 무: ['축', '미'], 경: ['축', '미'],
  을: ['자', '신'], 기: ['자', '신'],
  병: ['해', '유'], 정: ['해', '유'],
  임: ['사', '묘'], 계: ['사', '묘'],
  신: ['인', '오'],
};
/** 문창귀인: 일간 기준 */
const MUNCHANG: Record<Stem, Branch> = {
  갑: '사', 을: '오', 병: '신', 정: '유', 무: '신',
  기: '유', 경: '해', 신: '자', 임: '인', 계: '묘',
};
/** 양인: 양간 기준 */
const YANGIN: Partial<Record<Stem, Branch>> = { 갑: '묘', 병: '오', 무: '오', 경: '유', 임: '자' };
/** 홍염: 일간 기준 */
const HONGYEOM: Record<Stem, Branch> = {
  갑: '오', 을: '오', 병: '인', 정: '미', 무: '진',
  기: '진', 경: '술', 신: '유', 임: '자', 계: '신',
};

/** 특정 지지가 신살에 해당하는지 (기준: 삼합국·일간) */
export function salOfBranch(branch: Branch, refBranches: Branch[], dayStem: Stem): string[] {
  const out: string[] = [];
  // 삼합 기준 도화·역마·화개: 년지·일지 중 하나를 기준으로 삼는 관행을 따른다.
  const base = refBranches[0];
  if (base) {
    const group = samhapGroupOf(base);
    {
      const dohwa: Record<string, Branch> = { '인오술': '묘', '사유축': '오', '신자진': '유', '해묘미': '자' };
      const yeokma: Record<string, Branch> = { '인오술': '신', '사유축': '해', '신자진': '인', '해묘미': '사' };
      const hwagae: Record<string, Branch> = { '인오술': '술', '사유축': '축', '신자진': '진', '해묘미': '미' };
      const key = group.join('');
      if (dohwa[key] === branch) out.push('도화');
      if (yeokma[key] === branch) out.push('역마');
      if (hwagae[key] === branch) out.push('화개');
    }
  }
  if (CHEONEUL[dayStem].includes(branch)) out.push('천을귀인');
  if (MUNCHANG[dayStem] === branch) out.push('문창귀인');
  if (YANGIN[dayStem] === branch) out.push('양인');
  if (HONGYEOM[dayStem] === branch) out.push('홍염');
  return out;
}

/** 지지 두 글자의 관계 */
export type BranchRelation = '육합' | '충' | '형' | '파' | '해';

export function branchRelation(a: Branch, b: Branch): { type: BranchRelation; label: string } | null {
  if (a === b) {
    const self = BRANCH_PUNISH.find((p) => p.self === a);
    if (self) return { type: '형', label: self.label };
    return null;
  }
  const yuk = BRANCH_YUKHAP.find((y) => y.pair.includes(a) && y.pair.includes(b));
  if (yuk) return { type: '육합', label: `${a}${b} 육합(${yuk.to})` };
  const clash = BRANCH_CLASH.find((c) => c.includes(a) && c.includes(b));
  if (clash) return { type: '충', label: `${a}${b} 충` };
  const punish = BRANCH_PUNISH.find(
    (p) =>
      (p.pair && p.pair.includes(a) && p.pair.includes(b)) ||
      (p.trio && p.trio.includes(a) && p.trio.includes(b)),
  );
  if (punish) return { type: '형', label: punish.label };
  const brk = BRANCH_BREAK.find((c) => c.includes(a) && c.includes(b));
  if (brk) return { type: '파', label: `${a}${b} 파` };
  const harm = BRANCH_HARM.find((c) => c.includes(a) && c.includes(b));
  if (harm) return { type: '해', label: `${a}${b} 해` };
  return null;
}

/** 십성 계열 */
export const TEN_GOD_GROUP: Record<string, '비겁' | '식상' | '재성' | '관성' | '인성'> = {
  비견: '비겁', 겁재: '비겁',
  식신: '식상', 상관: '식상',
  편재: '재성', 정재: '재성',
  편관: '관성', 정관: '관성',
  편인: '인성', 정인: '인성',
};
