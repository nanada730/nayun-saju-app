import { describe, expect, it } from 'vitest';
import { buildPack } from '../lib/compose';
import { topicsOf } from '../lib/catalog';
import { frameAt, lineSchedule, particleAt, seededParticles, startTimes, timecode, totalDuration } from '../render/timeline';

const scenes = buildPack(topicsOf('work')[1], null).scenes;
const total = totalDuration(scenes);

describe('타임라인', () => {
  it('장면 시간 합이 전체 길이', () => {
    const sum = scenes.reduce((n, s) => n + s.dur, 0);
    expect(total).toBeCloseTo(sum, 5);
    expect(total).toBeGreaterThan(15);
  });

  it('시작 시각이 누적된다', () => {
    const st = startTimes(scenes);
    expect(st[0]).toBe(0);
    expect(st[1]).toBeCloseTo(scenes[0].dur, 5);
    expect(st[4]).toBeLessThan(total);
  });

  it('frameAt이 장면 경계에서 올바른 장면을 준다', () => {
    const st = startTimes(scenes);
    for (let i = 0; i < scenes.length; i++) {
      const f = frameAt(st[i] + 0.01, scenes);
      expect(f.index).toBe(i);
      expect(f.scene).toBe(scenes[i]);
      expect(f.local).toBeGreaterThanOrEqual(0);
      expect(f.local).toBeLessThanOrEqual(1);
    }
    // 끝을 넘어가도 마지막 장면
    expect(frameAt(total + 5, scenes).index).toBe(scenes.length - 1);
  });

  it('전체 진행은 0~1 사이에서 증가한다', () => {
    let prev = -1;
    for (let t = 0; t <= total; t += 0.25) {
      const g = frameAt(t, scenes).global;
      expect(g).toBeGreaterThanOrEqual(prev);
      expect(g).toBeGreaterThanOrEqual(0);
      expect(g).toBeLessThanOrEqual(1);
      prev = g;
    }
  });

  it('자막 줄은 순서대로 떠오른다', () => {
    const a = lineSchedule(3, 0.3);
    const b = lineSchedule(3, 0.9);
    expect(a[0]).toBeGreaterThan(0);
    expect(a[2]).toBeLessThan(b[2]);
    expect(b[2]).toBe(1);
    expect(lineSchedule(0, 0.5)).toEqual([]);
  });

  it('파티클은 씨앗이 같으면 같은 위치', () => {
    const p1 = seededParticles(20, 2027);
    const p2 = seededParticles(20, 2027);
    expect(p1).toEqual(p2);
    expect(particleAt(p1[0], 3).y).toBeCloseTo(particleAt(p2[0], 3).y, 10);
    const s = particleAt(p1[0], 100);
    expect(s.y).toBeGreaterThanOrEqual(0);
    expect(s.y).toBeLessThan(1);
  });

  it('타임코드 표기', () => {
    expect(timecode(0)).toBe('00:00.0');
    expect(timecode(65.4)).toBe('01:05.4');
  });
});
