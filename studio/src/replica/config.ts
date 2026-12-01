/**
 * config.ts — 레퍼런스 영상(화면 녹화 3개)을 그대로 옮긴 「사주 강의 시청 페이지」의 브랜드 설정.
 *
 * 영상 속 화면 구성·색·글귀·흐름은 그대로 두고, 브랜드 이름과 강사 표기만 여기서 바꿉니다.
 * (영상 원본은 리치업스쿨 / 김해준 대표님 표기)
 *
 *   preset 'haemuri'   — 해무리 사주 스쿨 (기본)
 *   preset 'reference' — 영상에 나온 표기 그대로
 */

export type BrandPreset = 'haemuri' | 'reference';

export type Brand = {
  /** 상단 로고 1·2행 */
  logoTop: string;
  logoBottom: string;
  /** 금색 띠 안의 작은 라벨 */
  barLabel: string;
  /** 선물 리스트 상단 문구 */
  railKicker: string;
  /** 강사 이름 · 직함 */
  lecturerName: string;
  lecturerRole: string;
  /** 포스터 강조 문구 */
  posterHeadline: string;
  posterSub: string[];
  /** 앱(판매자 도구) 이름 */
  sellerName: string;
  /** 미리보기·릴스 문구 */
  ctaLabel: string;
  /** 강의 제목 */
  lectureTitle: string;
};

const BRANDS: Record<BrandPreset, Brand> = {
  haemuri: {
    logoTop: 'HAEMURI',
    logoBottom: 'SAJU SCHOOL',
    barLabel: '해무리 사주 스쿨',
    railKicker: '무료 강의 신청만 해도 지급되는',
    lecturerName: '해무리 원장',
    lecturerRole: 'AI 사주 시스템 전문가',
    posterHeadline: '연 매출 11억',
    posterSub: ['월 1억 이상', '수익화 노하우'],
    sellerName: '해무리 스튜디오',
    ctaLabel: '릴스 만들기',
    lectureTitle: 'AI 사주 전문가 무료 강의',
  },
  reference: {
    logoTop: 'RICH UP',
    logoBottom: 'SCHOOL',
    barLabel: 'RICH UP SCHOOL',
    railKicker: '무료 강의 신청만 해도 지급되는',
    lecturerName: '김해준 대표님',
    lecturerRole: 'AI 사주 시스템 전문가',
    posterHeadline: '연 매출 11억',
    posterSub: ['월 1억 이상', '수익화 노하우'],
    sellerName: '사주의집',
    ctaLabel: '릴스 만들기',
    lectureTitle: 'AI 사주 전문가 무료 강의',
  },
};

export const BRAND_PRESET: BrandPreset = 'haemuri';
export const BRAND: Brand = BRANDS[BRAND_PRESET];

export const MEDIA = {
  hand: 'replica/hand-v.jpg',
  girl: 'replica/girl-worried.jpg',
  shield: 'replica/shield.jpg',
  emblem: 'replica/emblem.jpg',
  lecturer: 'replica/lecturer.jpg',
  posterLecturer: 'replica/poster-lecturer.jpg',
  aiWoman1: 'replica/ai-woman-1.jpg',
  aiWoman2: 'replica/ai-woman-2.jpg',
};
