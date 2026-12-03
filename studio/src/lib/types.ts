/**
 * types.ts — 스튜디오 전체에서 공유하는 타입.
 */

/** 기존 콘텐츠 스튜디오의 5대 카테고리 */
export type ContentCategoryId = 'love' | 'family' | 'work' | 'money' | 'newyear';

export interface ContentCategory {
  id: ContentCategoryId;
  label: string;
  short: string;
  emoji: string;
  hint: string;
  accent: [string, string];
  ink: string;
}

export interface CardSheet {
  label: string;
  big: string;
  body: string;
}

export interface ReelCuts {
  hook: string[];
  cut1: string[];
  cut2: string[];
  cut3: string[];
  cta: string[];
}

export interface ContentPack {
  id: string;
  title: string;
  categoryId: ContentCategoryId;
  purpose: string;
  basis: string;
  keywords: string[];
  reels: ReelCuts;
  cards: CardSheet[];
  thread: string;
  question: string;
}

/* ─────────────────────────── AI 컨셉 ─────────────────────────── */

/** AI 컨셉 빌더의 10개 카테고리 */
export type ConceptCategoryId =
  | 'all'
  | 'love'
  | 'breakup'
  | 'marriage'
  | 'career'
  | 'business'
  | 'money'
  | 'family'
  | 'global'
  | 'self'
  | 'turning';

export interface ConceptCategory {
  id: ConceptCategoryId;
  label: string;
  emoji: string;
  hint: string;
}

export interface ConceptCard {
  id: string;
  category: Exclude<ConceptCategoryId, 'all'>;
  title: string;
  /** 이 컨셉을 찾는 사람 */
  target: string;
  /** 이 컨셉이 붙잡는 고민 한 줄 */
  concern: string;
  /** 상담 톤 (미리보기 요약 · 대본 생성에 쓰임) */
  tone: string;
  /** 대본 첫 문장으로 바로 쓸 수 있는 훅 */
  hook: string;
  keywords: string[];
}

/* ─────────────────────────── 이름 ─────────────────────────── */

export interface NicknameCandidate {
  value: string;
  reason: string;
}

/* ─────────────────────────── 스타일 ─────────────────────────── */

export type Gender = 'female' | 'male';
export type AgeBand = '20s' | '30s' | '40s' | '50s' | '60s';
export type Medium = 'photo' | 'webtoon' | 'oriental' | '3d';

export interface StyleCategory {
  id: string;
  label: string;
  emoji: string;
}

export interface StyleCard {
  id: string;
  categoryId: string;
  name: string;
  /** 카드 아래 한 줄 설명 */
  summary: string;
  /** 인물 사진 생성 프롬프트 조각 */
  prompt: string;
  paletteId: string;
}

export interface Palette {
  id: string;
  name: string;
  /** 팬톤 계열 표기 (화면 표시용) */
  pantone: string;
  main: string;
  sub: string;
  bg: string;
  point: string;
  deco: string;
}

export interface FaceCombo {
  id: string;
  /** "달빛 · 부드러움" 처럼 두 낱말 조합 */
  label: string;
  gender: Gender;
  faceShape: string;
  eyes: string;
  brows: string;
  lips: string;
  hair: string;
  point: string;
}

/* ─────────────────────────── 표 정 · 말투 ─────────────────────────── */

export type ExpressionKey = 'neutral' | 'smile' | 'emphasis' | 'frown' | 'happy';

export interface ExpressionDef {
  key: ExpressionKey;
  label: string;
  hint: string;
}

export type CropKey = 'face' | 'upper';

export interface TalkStyle {
  id: string;
  label: string;
  summary: string;
  rate: number;
  pitch: number;
  /** 대본 말미에 붙는 말버릇 */
  ending: string;
  sample: string;
}

/* ─────────────────────────── 인물 ─────────────────────────── */

export interface Persona {
  id: string;
  createdAt: number;
  updatedAt: number;
  conceptId: string | null;
  conceptTitle: string;
  imageLine: string;
  nameDescription: string;
  nickname: string;
  gender: Gender;
  ageBand: AgeBand;
  medium: Medium;
  styleId: string | null;
  styleName: string;
  paletteId: string;
  palette: Palette;
  faceComboId: string | null;
  face: {
    faceShape: string;
    eyes: string;
    brows: string;
    lips: string;
    hair: string;
    point: string;
  };
  /** 내장 아바타 키 (public/avatars/*.png) */
  avatarId: string | null;
  /** 사용자가 올린 이미지 (data URL) */
  uploadDataUrl: string | null;
  talkId: string;
  script: string;
  expression: ExpressionKey;
  crop: CropKey;
}

/**
 * 표정 이미지 키 — 엔진 표정 5종(ExpressionKey)에 대표 캐릭터의 고유 표정을 더한 값.
 * 'talking'은 표정 선택이 아니라 발화 상태, 'sharp'(단호)·'warning'(경고)은 대표 캐릭터 이미지 이름입니다.
 */
export type AvatarExpressionKey = ExpressionKey | 'talking' | 'sharp' | 'warning';

export interface AvatarDef {
  id: string;
  label: string;
  gender: Gender;
  src: string;
  note: string;
  /** 파일이 없을 때 쓰는 대체 그라디언트 */
  fallback: [string, string];
  /** 표정별 전용 이미지 — 있으면 캔버스 필터 대신 이 이미지를 그립니다. */
  expressions?: Partial<Record<AvatarExpressionKey, string>>;
  /** 1:1 프로필(프사)용 이미지 */
  profileSrc?: string;
  /** 대표 캐릭터(1순위 프리셋) */
  featured?: boolean;
}

/* ─────────────────────────── 콘텐츠 산출물 ─────────────────────────── */

export interface ReelScript {
  lines: string[];
  caption: string;
  hashtags: string[];
}
