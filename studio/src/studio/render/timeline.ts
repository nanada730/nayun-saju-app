/**
 * 타임라인 수학 — 캔버스 없이 계산만 합니다 (단위 테스트 대상).
 * 미리보기·녹화가 같은 값을 쓰도록 순수 함수로 둡니다.
 */
import type { Scene } from '../lib/types';

export interface Frame {
  index: number;
  /** 장면 안에서의 진행 0~1 */
  local: number;
  /** 전체 진행 0~1 */
  global: number;
  scene: Scene;
  start: number;
  end: number;
}

export const easeOutCubic = (x: number): number => 1 - Math.pow(1 - clamp01(x), 3);
export const easeInOut = (x: number): number => {
  const t = clamp01(x);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
};
export const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

export function totalDuration(scenes: Scene[]): number {
  return scenes.reduce((n, s) => n + Math.max(0, s.dur), 0);
}

export function startTimes(scenes: Scene[]): number[] {
  const out: number[] = [];
  let t = 0;
  for (const s of scenes) {
    out.push(t);
    t += Math.max(0, s.dur);
  }
  return out;
}

export function frameAt(t: number, scenes: Scene[]): Frame {
  const starts = startTimes(scenes);
  const total = totalDuration(scenes) || 1;
  const time = Math.max(0, Math.min(t, total - 0.0001));
  let index = 0;
  for (let i = 0; i < scenes.length; i++) {
    if (time >= starts[i]) index = i;
  }
  const start = starts[index];
  const dur = Math.max(0.001, scenes[index].dur);
  return {
    index,
    local: clamp01((time - start) / dur),
    global: clamp01(time / total),
    scene: scenes[index],
    start,
    end: start + dur,
  };
}

/** 자막 줄이 장면 안에서 차례로 떠오르도록 각 줄의 등장 시점(0~1)을 나눕니다 */
export function lineSchedule(count: number, local: number): number[] {
  if (count <= 0) return [];
  const window = 0.62; // 장면 앞 62%에서 줄이 다 뜹니다
  return Array.from({ length: count }, (_, i) => {
    const at = 0.08 + (window * i) / Math.max(1, count);
    return clamp01((local - at) / 0.16);
  });
}

/** 장면이 바뀔 때 카드가 살짝 밀려 들어오는 값 (0~1) */
export function enterProgress(local: number): number {
  return easeOutCubic(Math.min(1, local / 0.22));
}

/** 별빛 파티클 — 씨앗 고정이라 녹화와 미리보기가 같습니다 */
export interface Particle {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  alpha: number;
}

export function seededParticles(n: number, seed = 2027): Particle[] {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  return Array.from({ length: n }, () => ({
    x: rand(),
    y: rand(),
    r: 0.6 + rand() * 2.4,
    speed: 0.004 + rand() * 0.016,
    phase: rand() * Math.PI * 2,
    alpha: 0.15 + rand() * 0.6,
  }));
}

/** 파티클의 현재 위치 (0~1 좌표) */
export function particleAt(p: Particle, t: number): { x: number; y: number; alpha: number } {
  const y = (p.y - t * p.speed) % 1;
  return {
    x: p.x + Math.sin(t * 0.6 + p.phase) * 0.008,
    y: y < 0 ? y + 1 : y,
    alpha: p.alpha * (0.6 + 0.4 * Math.sin(t * 2 + p.phase)),
  };
}

/** 배경 오로라 위치 3개 */
export function auroraAt(t: number): Array<{ x: number; y: number; r: number; a: number }> {
  return [
    { x: 0.3 + Math.sin(t * 0.23) * 0.16, y: 0.28 + Math.cos(t * 0.19) * 0.1, r: 0.62, a: 0.5 },
    { x: 0.76 + Math.cos(t * 0.17) * 0.12, y: 0.62 + Math.sin(t * 0.21) * 0.12, r: 0.55, a: 0.42 },
    { x: 0.5 + Math.sin(t * 0.13 + 1.2) * 0.2, y: 0.86 + Math.cos(t * 0.11) * 0.06, r: 0.7, a: 0.3 },
  ];
}

/** 타임코드 표기 (00:12.4) */
export function timecode(t: number): string {
  const total = Math.max(0, t);
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const d = Math.floor((total * 10) % 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${d}`;
}
