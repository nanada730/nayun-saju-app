/**
 * meta.ts — 맞춤 사주 문장을 만들 때 쓰는 5대 카테고리 메타.
 * v2 화면의 CONTENT_CATEGORIES(lib/catalog.ts)와 같은 값이며, 이 폴더가 v2 카탈로그에
 * 의존하지 않도록 따로 둡니다.
 */
import type { CategoryId, CategoryMeta } from './types';

export const CATEGORIES: CategoryMeta[] = [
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

export const categoryOf = (id: CategoryId): CategoryMeta =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
