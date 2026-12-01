/**
 * catalog.ts — 기존 콘텐츠 스튜디오(5대 카테고리 20주제)의 카탈로그와 조회 도우미.
 * 팩 문구 자체는 pack.generated.ts에 있습니다.
 */
// 팩 데이터는 한 벌만 둡니다 — 생성 원본은 src/studio/lib/pack.generated.ts (scripts/build-pack.mjs).
import { PACK_TOPICS } from '../studio/lib/pack.generated';
import type {
  ContentCategory,
  ContentCategoryId,
  ContentPack,
  ReelScript,
} from './types';

/** live v1과 같은 5대 카테고리 메타 (색·이모지까지 동일) */
export const CONTENT_CATEGORIES: ContentCategory[] = [
  {
    id: 'love',
    label: '연애·사랑',
    short: '연애',
    emoji: '💕',
    hint: '궁합 · 재회 · 끌리는 유형',
    accent: ['#FF7A9C', '#7C3AED'],
    ink: '#FFD9E4',
  },
  {
    id: 'family',
    label: '가족·관계',
    short: '가족',
    emoji: '👨‍👩‍👧',
    hint: '부모 · 자식 · 집 안의 거리',
    accent: ['#4ECDC4', '#2563EB'],
    ink: '#D6FFF9',
  },
  {
    id: 'work',
    label: '직장·진로',
    short: '직장',
    emoji: '💼',
    hint: '이직 · 적성 · 상사',
    accent: ['#F6C453', '#B45309'],
    ink: '#FFEDC7',
  },
  {
    id: 'money',
    label: '재물·돈운',
    short: '재물',
    emoji: '💰',
    hint: '버는 결 · 새는 곳 · 때',
    accent: ['#6EE7B7', '#0F766E'],
    ink: '#D7FBE8',
  },
  {
    id: 'newyear',
    label: '2027 신년운세',
    short: '신년',
    emoji: '🌅',
    hint: '정미년 · 좋은 달 · 조심할 달',
    accent: ['#A78BFA', '#4C1D95'],
    ink: '#EDE7FF',
  },
];

export const PACKS: ContentPack[] = PACK_TOPICS;

export const TOTAL_TOPICS = PACKS.length;

export function categoryOf(id: ContentCategoryId): ContentCategory {
  return CONTENT_CATEGORIES.find((c) => c.id === id) ?? CONTENT_CATEGORIES[0];
}

export function packsOfCategory(id: ContentCategoryId): ContentPack[] {
  return PACKS.filter((p) => p.categoryId === id);
}

export function packById(id: string): ContentPack | undefined {
  return PACKS.find((p) => p.id === id);
}

/** 팩의 릴스 컷을 한 줄기 대본으로 폅니다 (7컷 기본). */
export function reelLinesOf(pack: ContentPack): string[] {
  const { hook, cut1, cut2, cut3, cta } = pack.reels;
  const one = (arr: string[]) => (arr.length > 1 ? arr.join(' ') : arr[0] ?? '');
  return [
    one(hook),
    one(cut1),
    one(cut2),
    one(cut3),
    one(cta),
  ].filter((line) => line.trim().length > 0);
}

/** 카테고리 성격에 맞춘 해시태그 — 팩 키워드와 카테고리 고정 태그를 합칩니다. */
export function hashtagsOf(pack: ContentPack): string[] {
  const fixed: Record<ContentCategoryId, string[]> = {
    love: ['#사주', '#연애운', '#궁합', '#연애심리', '#재회'],
    family: ['#사주', '#가족관계', '#부모자식', '#마음상담', '#인간관계'],
    work: ['#사주', '#직장운', '#이직', '#커리어', '#진로'],
    money: ['#사주', '#재물운', '#금전운', '#돈관리', '#소비습관'],
    newyear: ['#사주', '#신년운세', '#한해운세', '#세운', '#2027정미년'],
  };
  const own = pack.keywords.map((k) => `#${k.replace(/\s+/g, '')}`);
  return [...new Set([...own, ...fixed[pack.categoryId]])].slice(0, 8);
}

/** 스튜디오 → 릴스 미리보기에 넘기는 대본 묶음 */
export function reelScriptOf(pack: ContentPack): ReelScript {
  return {
    lines: reelLinesOf(pack),
    caption: `${pack.title}\n\n${pack.purpose}\n\n${pack.question}`,
    hashtags: hashtagsOf(pack),
  };
}

/** 카드뉴스 5장 중 한 장을 1080×1350 캔버스용 문구로 돌려줍니다. */
export function cardTextOf(pack: ContentPack, index: number) {
  const card = pack.cards[index] ?? pack.cards[0];
  return {
    label: card.label,
    big: card.big,
    body: card.body,
    footer: '해무리 · @haemuri.saju · 같은 사주엔 같은 답',
  };
}

/** 검색: 제목·키워드·고민 문장으로 주제를 찾습니다. */
export function searchPacks(keyword: string): ContentPack[] {
  const q = keyword.trim();
  if (!q) return PACKS;
  return PACKS.filter((p) =>
    [p.title, p.purpose, p.question, ...p.keywords].join(' ').includes(q),
  );
}
