/**
 * motion.test.ts — 말하는 입 모양(립싱크)과 카메라 무빙 계산.
 */
import { describe, expect, it } from 'vitest';
import { cameraFor, hash01, moodFor, speechEnvelope, syllablePlan } from './motion';

describe('speechEnvelope', () => {
  it('0~1 사이 값을 돌려주고 시작·끝은 다물린다', () => {
    const text = '사주에 물이 두 개인 사람이 요즘 유독 울컥하는 이유가 있어요';
    expect(speechEnvelope(text, 0)).toBe(0);
    expect(speechEnvelope(text, 1)).toBe(0);
    for (let t = 0; t <= 1; t += 0.02) {
      const value = speechEnvelope(text, t);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
  });

  it('말하는 중에는 입이 실제로 벌어진다', () => {
    const text = '이번 달에 돈 이야기가 나오면 그 자리에서 참으세요';
    let max = 0;
    for (let t = 0.1; t < 0.9; t += 0.005) max = Math.max(max, speechEnvelope(text, t));
    expect(max).toBeGreaterThan(0.55);
  });

  it('같은 시간이면 같은 값 (미리보기와 녹화가 같아야 함)', () => {
    const text = '같은 사주엔 같은 답';
    expect(speechEnvelope(text, 0.42, 2)).toBe(speechEnvelope(text, 0.42, 2));
  });
});

describe('syllablePlan', () => {
  it('음절 수와 쉼표 위치를 센다', () => {
    const plan = syllablePlan('하나, 둘, 셋');
    expect(plan.syllables).toBe(4);
    expect(plan.pauses.length).toBe(2);
    expect(plan.pauses[0]).toBeGreaterThan(0);
    expect(plan.pauses[0]).toBeLessThan(plan.pauses[1]);
  });
});

describe('cameraFor', () => {
  it('줌은 1 근처에서 크게 벗어나지 않는다', () => {
    for (let t = 0; t < 20; t += 0.5) {
      const cam = cameraFor({ time: t, progress: t / 20, cutProgress: (t % 3) / 3, cutIndex: 1, motion: 'lively', expression: 'neutral' });
      expect(cam.zoom).toBeGreaterThan(0.95);
      expect(cam.zoom).toBeLessThan(1.2);
    }
  });

  it('경고 표정에서만 화면이 흔들린다', () => {
    const calm = cameraFor({ time: 1.3, progress: 0.3, cutProgress: 0.5, cutIndex: 0, motion: 'lively', expression: 'happy' });
    const warn = cameraFor({ time: 1.3, progress: 0.3, cutProgress: 0.5, cutIndex: 0, motion: 'lively', expression: 'frown' });
    expect(calm.shakeX).toBe(0);
    expect(Math.abs(warn.shakeX)).toBeGreaterThan(0);
  });

  it('강렬 모드가 차분 모드보다 무빙이 크다', () => {
    const calm = cameraFor({ time: 4.2, progress: 0.4, cutProgress: 0.6, cutIndex: 2, motion: 'calm', expression: 'neutral' });
    const drama = cameraFor({ time: 4.2, progress: 0.4, cutProgress: 0.6, cutIndex: 2, motion: 'dramatic', expression: 'neutral' });
    expect(Math.abs(drama.panX)).toBeGreaterThanOrEqual(Math.abs(calm.panX));
  });
});

describe('moodFor', () => {
  it('표정마다 다른 분위기를 돌려준다', () => {
    expect(moodFor('happy').warmth).toBeGreaterThan(moodFor('frown').warmth);
    expect(moodFor('frown').vignette).toBeGreaterThan(moodFor('happy').vignette);
  });

  it('해시는 0~1', () => {
    for (let i = 0; i < 50; i += 1) {
      expect(hash01(i)).toBeGreaterThanOrEqual(0);
      expect(hash01(i)).toBeLessThan(1);
    }
  });
});
