/**
 * editor.ts — 9:16 릴스 편집기의 상태 (대문글·자막 위치/크기/폰트·컷별 표정·CTA·장면).
 *
 * 좌표는 모두 1080×1920 캔버스 기준의 0~1 비율입니다. 미리보기 캔버스와 실제
 * 녹화(MP4/WebM)가 같은 값을 같은 drawReel()에 넘기므로 결과가 100% 같습니다.
 */
import type { ExpressionKey } from './types';

/** 배경 장면 — 배경 레이어와 시차 이동이 장면마다 다릅니다. */
export type SceneKey = 'shrine' | 'hanok' | 'moonnight' | 'studio' | 'paper';

export const SCENES: { key: SceneKey; label: string; hint: string; emoji: string }[] = [
  { key: 'shrine', label: '전통 신당', hint: '촛불·등불이 흔들리는 밤', emoji: '🕯' },
  { key: 'hanok', label: '한옥 마루', hint: '창호지로 스민 낮빛', emoji: '🏮' },
  { key: 'moonnight', label: '밤하늘', hint: '달·별·산 능선', emoji: '🌙' },
  { key: 'studio', label: '현대 스튜디오', hint: '소프트박스 조명·보케', emoji: '🎬' },
  { key: 'paper', label: '한지 먹', hint: '해무리 기본 한지', emoji: '📜' },
];

/** 움직임 강도 — 호흡·카메라 무빙의 크기 */
export type MotionKey = 'calm' | 'lively' | 'dramatic';

export const MOTIONS: { key: MotionKey; label: string; hint: string }[] = [
  { key: 'calm', label: '차분', hint: '느린 켄번즈 · 잔잔한 호흡' },
  { key: 'lively', label: '생동', hint: '컷마다 줌인·줌아웃 교차' },
  { key: 'dramatic', label: '강렬', hint: '큰 줌 펀치 · 흔들림' },
];

/** 폰트 4종 — 굵은 고딕 · 명조 · 손글씨풍 · 임팩트 */
export type FontKey = 'gothic' | 'myeongjo' | 'pen' | 'impact';

export const FONT_OPTIONS: { key: FontKey; label: string; hint: string }[] = [
  { key: 'gothic', label: '굵은 고딕', hint: '또렷한 자막 기본' },
  { key: 'myeongjo', label: '명조', hint: '차분한 사주 결' },
  { key: 'pen', label: '손글씨풍', hint: '친근한 손편지 느낌' },
  { key: 'impact', label: '임팩트', hint: '후킹 대문글용' },
];

/** 글자 테두리·그림자·배경 박스 스타일 */
export type TextSkin = 'outline' | 'shadow' | 'plate' | 'plain';

export const SKIN_OPTIONS: { key: TextSkin; label: string }[] = [
  { key: 'outline', label: '테두리' },
  { key: 'shadow', label: '그림자' },
  { key: 'plate', label: '반투명 박스' },
  { key: 'plain', label: '민글자' },
];

export type TextAlign = 'center' | 'left' | 'right';

export interface TextCard {
  /** 0~1 — 화면 가로 위치 (글자 덩어리 중심) */
  x: number;
  /** 0~1 — 화면 세로 위치 (글자 덩어리 중심) */
  y: number;
  /** 1080 폭 기준 글자 크기(px) */
  size: number;
  font: FontKey;
  skin: TextSkin;
  /** 본문 글자색 */
  color: string;
  /** *강조* 낱말 색 */
  accent: string;
  /** 줄바꿈 폭 (0~1) */
  width: number;
  align: TextAlign;
}

export interface CtaConfig {
  enabled: boolean;
  keyword: string;
  /** CTA_TEMPLATES의 id */
  templateId: string;
}

export interface ReelEdit {
  /** 대문글(썸네일 훅) 문구 — 비어 있으면 컨셉 제목을 씁니다 */
  hookText: string;
  hook: TextCard;
  sub: TextCard;
  /** 컷(자막 구간)별 표정 */
  cutExpressions: ExpressionKey[];
  cta: CtaConfig;
  scene: SceneKey;
  motion: MotionKey;
  /** 입 위치 미세조정 — 인물 사진마다 얼굴 위치가 달라서 ±8%까지 */
  mouthOffset: number;
  /** 자막 아래 음성 파형 표시 */
  showWave: boolean;
}

export const CTA_TEMPLATES: { id: string; label: string; build: (keyword: string) => string }[] = [
  { id: 'link', label: "댓글에 '키워드' 남기면 링크 보내드려요", build: (k) => `댓글에 '${k}' 남기면 링크 보내드려요` },
  { id: 'dm', label: "'키워드' 댓글 주면 DM으로 보내드려요", build: (k) => `'${k}' 댓글 주시면 DM으로 보내드려요` },
  { id: 'reading', label: "댓글에 '키워드' 쓰면 내 사주 확인", build: (k) => `댓글에 '${k}' 쓰면 내 사주 풀이 확인해 드려요` },
  { id: 'follow', label: "팔로우 + '키워드' 댓글", build: (k) => `팔로우하고 '${k}' 댓글 남기면 바로 보내드려요` },
  { id: 'save', label: "저장 + '키워드' 댓글", build: (k) => `저장해 두고 '${k}' 댓글 주시면 링크 드려요` },
];

export const DEFAULT_KEYWORDS = ['복권', '사주', '운세', '재물', '인연'];

/** 대사 순서에 맞춘 기본 표정 — 첫 컷은 강조, 마지막은 행복. */
export function defaultExpressions(count: number): ExpressionKey[] {
  const n = Math.max(1, count);
  if (n === 1) return ['emphasis'];
  return Array.from({ length: n }, (_, i) => {
    if (i === 0) return 'emphasis';
    if (i === n - 1) return 'happy';
    if (i % 4 === 1) return 'neutral';
    if (i % 4 === 2) return 'smile';
    return i % 4 === 3 ? 'frown' : 'emphasis';
  });
}

export const DEFAULT_HOOK: TextCard = {
  x: 0.5,
  y: 0.152,
  size: 74,
  font: 'impact',
  skin: 'outline',
  color: '#FFFDF7',
  accent: '#F3C770',
  width: 0.9,
  align: 'center',
};

export const DEFAULT_SUB: TextCard = {
  x: 0.5,
  y: 0.792,
  size: 58,
  font: 'gothic',
  skin: 'plate',
  color: '#FFFDF7',
  accent: '#F3C770',
  width: 0.84,
  align: 'center',
};

export const DEFAULT_EDIT: ReelEdit = {
  hookText: '',
  hook: DEFAULT_HOOK,
  sub: DEFAULT_SUB,
  cutExpressions: defaultExpressions(5),
  cta: { enabled: true, keyword: '복권', templateId: 'link' },
  scene: 'shrine',
  motion: 'lively',
  mouthOffset: 0,
  showWave: true,
};

const clamp = (value: number, min: number, max: number): number =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;

function num(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === 'number' ? clamp(value, min, max) : fallback;
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function card(raw: unknown, base: TextCard): TextCard {
  const source = (raw ?? {}) as Partial<TextCard>;
  return {
    x: num(source.x, base.x, 0, 1),
    y: num(source.y, base.y, 0, 1),
    size: num(source.size, base.size, 24, 170),
    font: pick(source.font, ['gothic', 'myeongjo', 'pen', 'impact'] as const, base.font),
    skin: pick(source.skin, ['outline', 'shadow', 'plate', 'plain'] as const, base.skin),
    color: typeof source.color === 'string' ? source.color : base.color,
    accent: typeof source.accent === 'string' ? source.accent : base.accent,
    width: num(source.width, base.width, 0.35, 1),
    align: pick(source.align, ['center', 'left', 'right'] as const, base.align),
  };
}

/** 저장된 값·예전 값을 안전하게 현재 모양으로 맞춥니다. */
export function normalizeEdit(raw: unknown): ReelEdit {
  const source = (raw ?? {}) as Partial<ReelEdit>;
  const expressions = Array.isArray(source.cutExpressions)
    ? source.cutExpressions
        .map((value) => pick(value, ['neutral', 'smile', 'emphasis', 'frown', 'happy'] as const, 'neutral'))
        .slice(0, 12)
    : DEFAULT_EDIT.cutExpressions;
  const ctaRaw = (source.cta ?? {}) as Partial<CtaConfig>;
  return {
    hookText: typeof source.hookText === 'string' ? source.hookText.slice(0, 120) : '',
    hook: card(source.hook, DEFAULT_HOOK),
    sub: card(source.sub, DEFAULT_SUB),
    cutExpressions: expressions.length > 0 ? expressions : DEFAULT_EDIT.cutExpressions,
    cta: {
      enabled: typeof ctaRaw.enabled === 'boolean' ? ctaRaw.enabled : DEFAULT_EDIT.cta.enabled,
      keyword: typeof ctaRaw.keyword === 'string' ? ctaRaw.keyword.slice(0, 20) : DEFAULT_EDIT.cta.keyword,
      templateId: pick(
        ctaRaw.templateId,
        CTA_TEMPLATES.map((t) => t.id),
        DEFAULT_EDIT.cta.templateId,
      ),
    },
    scene: pick(source.scene, SCENES.map((s) => s.key), DEFAULT_EDIT.scene),
    motion: pick(source.motion, MOTIONS.map((m) => m.key), DEFAULT_EDIT.motion),
    mouthOffset: num(source.mouthOffset, 0, -0.08, 0.08),
    showWave: typeof source.showWave === 'boolean' ? source.showWave : DEFAULT_EDIT.showWave,
  };
}

/** 컷 수에 맞춰 표정 배열을 늘리거나 줄입니다 (앞쪽 표정은 그대로). */
export function fitExpressions(list: ExpressionKey[], count: number): ExpressionKey[] {
  const fallback = defaultExpressions(count);
  return Array.from({ length: count }, (_, i) => list[i] ?? fallback[i] ?? 'neutral');
}

export function ctaTemplate(id: string): (keyword: string) => string {
  return (CTA_TEMPLATES.find((t) => t.id === id) ?? CTA_TEMPLATES[0]).build;
}

/** CTA 문구 한 줄 — 영상 마지막 컷에 그대로 들어갑니다. */
export function ctaLine(cta: CtaConfig): string {
  const keyword = cta.keyword.trim() || DEFAULT_EDIT.cta.keyword;
  return ctaTemplate(cta.templateId)(keyword);
}

/** 대본 뒤에 CTA 컷을 붙인 실제 재생용 대사 목록 */
export function linesWithCta(lines: string[], edit: ReelEdit): string[] {
  const clean = lines.map((l) => l.trim()).filter(Boolean);
  if (!edit.cta.enabled) return clean;
  const line = ctaLine(edit.cta);
  if (clean[clean.length - 1] === line) return clean;
  return [...clean, line];
}

/** 대문글 기본값 — 사용자가 비워 두면 컨셉 제목을 씁니다. */
export function hookOf(edit: ReelEdit, conceptTitle: string): string {
  return (edit.hookText.trim() || conceptTitle || '오늘의 사주 한 컷').slice(0, 120);
}

export function setCutExpression(edit: ReelEdit, index: number, expression: ExpressionKey): ReelEdit {
  const count = Math.max(edit.cutExpressions.length, index + 1);
  const next = fitExpressions(edit.cutExpressions, count);
  next[index] = expression;
  return { ...edit, cutExpressions: next };
}

/** 오버레이 박스가 화면 밖으로 완전히 나가지 않게 */
export function clampCard<T extends TextCard>(card: T): T {
  return { ...card, x: clamp(card.x, 0.04, 0.96), y: clamp(card.y, 0.03, 0.97) };
}
