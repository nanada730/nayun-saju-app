/**
 * motion.ts — 「살아 움직이는」 프레임 계산.
 * 정지 이미지에 숨·고개·입 모양·카메라 무빙을 얹기 위한 수치만 모아 둡니다.
 * 같은 시간 값이면 언제나 같은 결과가 나오도록 난수는 해시로 만듭니다(미리보기와 녹화가 같음).
 */
import type { ExpressionKey } from '../lib/types';
import type { MotionKey } from '../lib/editor';

export function hash01(n: number): number {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  x -= Math.floor(x);
  return x;
}

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function easeInOut(t: number): number {
  const v = clamp01(t);
  return v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2;
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

/** 한글 음절 수 — 쉼표·마침표는 쉬는 구간으로 셉니다. */
export function syllablePlan(text: string): { syllables: number; pauses: number[] } {
  const clean = text.replace(/\s+/g, '');
  const syllables = Math.max(1, clean.replace(/[.,!?…'"“”‘’()~\-—]/g, '').length);
  const pauses: number[] = [];
  let seen = 0;
  for (const char of text) {
    if (/[.,!?…]/.test(char)) {
      pauses.push(Math.min(0.96, seen / Math.max(1, syllables)));
    } else if (!/\s/.test(char)) {
      seen += 1;
    }
  }
  return { syllables, pauses };
}

/**
 * 말하는 입 모양 0~1.
 * 자막이 뜨는 시간(progress 0~1) 안에서 음절 리듬으로 입을 여닫습니다.
 * 문장부호에서는 잠깐 다물고, 문장 첫머리는 살짝 크게 벌립니다.
 */
export function speechEnvelope(text: string, progress: number, seed = 0): number {
  const t = clamp01(progress);
  // 발화 구간: 시작 4% 뒤부터 끝 6% 전까지
  if (t < 0.04 || t > 0.95) return 0;
  const local = (t - 0.04) / 0.91;
  const { syllables, pauses } = syllablePlan(text);
  if (pauses.some((p) => Math.abs(p - local) < 0.012)) return 0;
  const rate = Math.max(1, syllables);
  const phase = local * rate;
  const index = Math.floor(phase);
  const frac = phase - index;
  const amplitude = 0.55 + hash01(index + seed * 7.3) * 0.45;
  // 한 음절: 열고 → 닫고 (사인 반파 + 살짝 비대칭)
  const shape = Math.sin(Math.PI * Math.pow(frac, 0.8));
  const jitter = 0.9 + hash01(index * 3.1 + seed) * 0.2;
  return clamp01(shape * amplitude * jitter);
}

/** TTS 음성 길이와 대사 길이가 어긋나도 쓰도록, 화면 시간을 발화 시간으로 눌러 주는 함수 */
export function speechAt(text: string, seconds: number, durationSec: number, seed = 0): number {
  return speechEnvelope(text, durationSec > 0 ? seconds / durationSec : 0, seed);
}

export function blinkAt(time: number, seed = 1): number {
  // 3.6~6.4초 간격으로 0.12초 눈 감김
  const period = 3.6 + hash01(seed) * 2.8;
  const offset = hash01(seed + 2) * period;
  const local = (time + offset) % period;
  if (local > 0.13) return 0;
  return Math.sin((local / 0.13) * Math.PI);
}

export interface CameraState {
  zoom: number;
  panX: number;
  panY: number;
  rot: number;
  shakeX: number;
  shakeY: number;
}

export interface CameraInput {
  time: number;
  /** 영상 전체 진행률 0~1 */
  progress: number;
  /** 현재 컷 진행률 0~1 */
  cutProgress: number;
  cutIndex: number;
  motion: MotionKey;
  expression: ExpressionKey;
}

const MOTION_SCALE: Record<MotionKey, { zoom: number; sway: number; shake: number }> = {
  calm: { zoom: 0.045, sway: 7, shake: 0.4 },
  lively: { zoom: 0.075, sway: 12, shake: 1.1 },
  dramatic: { zoom: 0.115, sway: 18, shake: 2.4 },
};

/**
 * 켄번즈(줌인/줌아웃) + 컷마다 방향이 바뀌는 팬 + 표정에 따른 흔들림.
 * 컷이 바뀔 때 살짝 밀려 들어오는 '펀치'를 넣어 정지 화면처럼 보이지 않게 합니다.
 */
export function cameraFor(input: CameraInput): CameraState {
  const scale = MOTION_SCALE[input.motion];
  const alt = input.cutIndex % 2 === 0 ? 1 : -1;
  // 1.0에서 시작해 천천히 밀고 들어갑니다 (프레임이 비지 않도록).
  const kenburns = 1 + input.progress * scale.zoom * 1.6;
  const punch = Math.max(0, 1 - input.cutProgress * 7) * (input.motion === 'dramatic' ? 0.05 : input.motion === 'lively' ? 0.026 : 0.012);
  const zoom = kenburns * (1 + punch);
  const sway = scale.sway;
  const panX = Math.sin(input.time * 0.33) * sway * alt * 0.6 + Math.sin(input.time * 0.12) * sway * 0.4;
  const panY = Math.sin(input.time * 0.27 + 1.4) * sway * 0.5;
  const rot = Math.sin(input.time * 0.21) * 0.0022 * alt;

  let shakeX = 0;
  let shakeY = 0;
  if (input.expression === 'frown') {
    shakeX = Math.sin(input.time * 41) * scale.shake * 3.2;
    shakeY = Math.cos(input.time * 37) * scale.shake * 2.1;
  } else if (input.expression === 'emphasis') {
    shakeX = Math.sin(input.time * 23) * scale.shake * 0.6;
  }
  return { zoom, panX, panY, rot, shakeX, shakeY };
}

/** 표정별 분위기 값 — 빛 온도/비네팅/입자 색에 씁니다. */
export interface Mood {
  /** -1(차갑다) ~ 1(따뜻하다) */
  warmth: number;
  /** 0~1 어두운 비네팅 */
  vignette: number;
  /** 0~1 빛 번짐 */
  glow: number;
  /** 0~1 화면 흔들림 배율 */
  tension: number;
  tint: string;
}

const MOODS: Record<ExpressionKey, Mood> = {
  neutral: { warmth: 0, vignette: 0.22, glow: 0.16, tension: 0.2, tint: '#F3EDE2' },
  smile: { warmth: 0.55, vignette: 0.16, glow: 0.34, tension: 0.1, tint: '#FFD9C2' },
  emphasis: { warmth: 0.18, vignette: 0.3, glow: 0.28, tension: 0.7, tint: '#F3C770' },
  frown: { warmth: -0.6, vignette: 0.56, glow: 0.08, tension: 1, tint: '#7C8AA3' },
  happy: { warmth: 0.9, vignette: 0.1, glow: 0.5, tension: 0, tint: '#FFC89A' },
};

export function moodFor(expression: ExpressionKey): Mood {
  return MOODS[expression] ?? MOODS.neutral;
}

/** 표정 라벨·배지 색 — 화면에 "지금 감정"을 보여 줍니다. */
export const EXPRESSION_BADGE: Record<ExpressionKey, { label: string; emoji: string; color: string }> = {
  neutral: { label: '기본', emoji: '🌿', color: '#8FA4A0' },
  smile: { label: '웃음', emoji: '🙂', color: '#E8A87C' },
  emphasis: { label: '강조', emoji: '⚡', color: '#E2BE79' },
  frown: { label: '경고', emoji: '⚠️', color: '#B24A66' },
  happy: { label: '행복', emoji: '✨', color: '#F0B36A' },
};
