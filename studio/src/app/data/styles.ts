/**
 * styles.ts — 03·04단계에서 쓰는 표현 방식·스타일 프리셋·팔레트·보관함 인물.
 */
import { asset } from '../../lib/base';

export const RENDER_MODES = [
  '실사 AI 가상인물',
  '흑백 스타일',
  '웹툰 스타일',
  '애니메이션',
  '빈티지 필름사진',
  '수채화 일러스트',
  '고급 화보',
] as const;
export type RenderMode = (typeof RENDER_MODES)[number];

export const AGES = ['20대', '30대', '40대', '50대', '60대', '70대 이상'] as const;
export type Age = (typeof AGES)[number];

export const GENDERS = ['여성', '남성'] as const;
export type Gender = (typeof GENDERS)[number];

export type StylePreset = {
  id: string;
  name: string;
  tag: string;
  img: string;
  example: string;
  filter: string;
  tone: string;
};

const img = (n: number) => asset(`app/people/lib-${n}.jpg`);

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'hanbok-cream',
    name: '한복 크림 톤',
    tag: '따뜻함 · 한지 결',
    img: img(2),
    example: '실사 AI 가상인물',
    filter: 'saturate(0.94) brightness(1.03) sepia(0.08)',
    tone: '#F1E7D6',
  },
  {
    id: 'ink-mono',
    name: '먹빛 흑백',
    tag: '차분함 · 먹의 번짐',
    img: img(3),
    example: '실사 AI 가상인물',
    filter: 'grayscale(1) contrast(1.06) brightness(1.02)',
    tone: '#E7E6E2',
  },
  {
    id: 'glass-teal',
    name: '유리 같은 청록',
    tag: '서늘함 · 유리 질감',
    img: img(5),
    example: '고급 화보',
    filter: 'hue-rotate(-12deg) saturate(1.06) brightness(1.02)',
    tone: '#DCE8E6',
  },
  {
    id: 'sunset-film',
    name: '노을 필름',
    tag: '빈티지 · 필름 감성',
    img: img(6),
    example: '빈티지 필름사진',
    filter: 'sepia(0.28) saturate(1.14) contrast(0.96) brightness(1.02)',
    tone: '#F3E2D2',
  },
  {
    id: 'watercolor',
    name: '수채 한지',
    tag: '수채화 · 번지는 선',
    img: img(4),
    example: '수채화 일러스트',
    filter: 'saturate(0.86) contrast(0.94) brightness(1.06)',
    tone: '#F4E4E7',
  },
  {
    id: 'modern-office',
    name: '모던 오피스',
    tag: '단정함 · 스튜디오 조명',
    img: img(3),
    example: '실사 AI 가상인물',
    filter: 'contrast(1.02) saturate(0.96)',
    tone: '#E3E6EC',
  },
  {
    id: 'jade-elder',
    name: '옥빛 노년',
    tag: '차분함 · 옥빛 배경',
    img: img(1),
    example: '실사 AI 가상인물',
    filter: 'saturate(0.9) hue-rotate(6deg)',
    tone: '#DDE7DC',
  },
  {
    id: 'moon-doryeong',
    name: '달빛 도령',
    tag: '서정 · 달빛',
    img: img(6),
    example: '고급 화보',
    filter: 'brightness(0.98) saturate(0.92) hue-rotate(-8deg)',
    tone: '#DDE0EA',
  },
];

export const STYLE_FILTERS = ['전체', '한복', '정장', '캐주얼', '판타지', '웹툰', '빈티지'] as const;

export type PaletteFamily = '뉴트럴' | '파스텔' | '모던' | '딥' | '하이컬러';
export const PALETTE_FAMILIES: PaletteFamily[] = ['뉴트럴', '파스텔', '모던', '딥', '하이컬러'];

export type Palette = {
  id: string;
  family: PaletteFamily;
  name: string;
  code: string;
  hex: string;
  note: string;
  filter: string;
  frame: string;
};

export const PALETTES: Palette[] = [
  {
    id: 'true-red',
    family: '딥',
    name: '트루 레드',
    code: 'PANTONE 19-1664',
    hex: '#B3252F',
    note: '차분한 톤온톤 · 원본 사진',
    filter: 'saturate(1.04)',
    frame: '#F6E9E6',
  },
  {
    id: 'hanji-ivory',
    family: '뉴트럴',
    name: '한지 아이보리',
    code: 'PANTONE 11-0105',
    hex: '#EFE3CF',
    note: '따뜻함 · 한지 결',
    filter: 'sepia(0.22) brightness(1.05) saturate(0.92)',
    frame: '#F7F1E4',
  },
  {
    id: 'deep-pine',
    family: '딥',
    name: '깊은 솔잎',
    code: 'PANTONE 19-5217',
    hex: '#2E4A3B',
    note: '차분함 · 먹빛 그림자',
    filter: 'hue-rotate(18deg) saturate(0.86) brightness(0.97)',
    frame: '#E7EFE7',
  },
  {
    id: 'plum-mist',
    family: '파스텔',
    name: '매화 안개',
    code: 'PANTONE 14-3204',
    hex: '#E8C6D1',
    note: '부드러움 · 봄빛',
    filter: 'brightness(1.06) saturate(0.92) hue-rotate(-6deg)',
    frame: '#F6ECEF',
  },
  {
    id: 'moon-blue',
    family: '파스텔',
    name: '달빛 하늘',
    code: 'PANTONE 13-4305',
    hex: '#CBD7E6',
    note: '서늘함 · 밤 공기',
    filter: 'hue-rotate(-14deg) saturate(0.9) brightness(1.03)',
    frame: '#E9EEF6',
  },
  {
    id: 'modern-graphite',
    family: '모던',
    name: '모던 그라파이트',
    code: 'PANTONE 19-4005',
    hex: '#3C4045',
    note: '단정함 · 스튜디오 조명',
    filter: 'saturate(0.62) contrast(1.06)',
    frame: '#EAEBEC',
  },
  {
    id: 'paper-sand',
    family: '뉴트럴',
    name: '모래 종이',
    code: 'PANTONE 13-1106',
    hex: '#DCCFBB',
    note: '담백함 · 종이 질감',
    filter: 'sepia(0.3) saturate(0.9) brightness(1.04)',
    frame: '#F4EFE6',
  },
  {
    id: 'high-coral',
    family: '하이컬러',
    name: '산호 레드',
    code: 'PANTONE 17-1656',
    hex: '#E4573D',
    note: '선명함 · 짧은 영상용',
    filter: 'saturate(1.2)',
    frame: '#FBE9E2',
  },
];

export type LibraryPerson = {
  id: string;
  name: string;
  meta: string;
  img: string;
  confirmed: boolean;
};

export const LIBRARY_PEOPLE: LibraryPerson[] = [
  { id: 'p1', name: '한복 남색 · 여성', meta: '30대 · 실사 AI 가상인물', img: img(2), confirmed: true },
  { id: 'p2', name: '모던 오피스 · 여성', meta: '40대 · 실사 AI 가상인물', img: img(3), confirmed: true },
  { id: 'p3', name: '달빛 도령 · 남성', meta: '30대 · 고급 화보', img: img(6), confirmed: true },
];

export type GeneratedTile = {
  id: string;
  label: string;
  img: string;
};

/** 05단계 · 표정 5종 (영상과 같이 정면 기본 + 표정 4종) */
export const EXPRESSION_TILES: GeneratedTile[] = [
  { id: 'front', label: '정면·기본', img: asset('app/people/gen-front.jpg') },
  { id: 'smile', label: '웃음', img: asset('app/people/gen-smile.jpg') },
  { id: 'accent', label: '강조', img: asset('app/people/gen-accent.jpg') },
  { id: 'soft', label: '차분', img: asset('app/people/gen-soft.jpg') },
  { id: 'selfie', label: '셀카', img: asset('app/people/gen-selfie.jpg') },
];

export const TONES = [
  { id: 'bosal', name: '사주 보살 톤', desc: '따뜻하고 다정한 존댓말' },
  { id: 'doryeong', name: '도령 톤', desc: '짧고 또렷한 말투' },
  { id: 'counsel', name: '다정한 상담 톤', desc: '질문으로 이끄는 대화' },
  { id: 'plain', name: '담백한 해설 톤', desc: '정보 중심의 차분한 설명' },
] as const;
export type ToneId = (typeof TONES)[number]['id'];

export const SUBTITLE_STYLES = [
  { id: 'basic', name: '기본', desc: '흰 글씨 · 그림자' },
  { id: 'box', name: '박스', desc: '먹색 박스 · 흰 글씨' },
  { id: 'big', name: '큰 글씨', desc: '한 줄 강조형' },
  { id: 'serif', name: '명조', desc: '명조체 · 자막 띠' },
] as const;
export type SubtitleStyleId = (typeof SUBTITLE_STYLES)[number]['id'];
