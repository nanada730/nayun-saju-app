/**
 * draw.test.ts — 인물 사진 배치와 입 위치 계산, 컷 타임라인.
 */
import { describe, expect, it } from 'vitest';
import { PORTRAIT_BOX, portraitMapping } from './draw';
import { buildTimeline, durationsOf, frameAt } from '../lib/reel-video';

const IMG_W = 1122;
const IMG_H = 1402;

describe('portraitMapping', () => {
  it('얼굴 구도에서 입이 프레임 안쪽에 온다', () => {
    const map = portraitMapping(IMG_W, IMG_H, 'face', 'neutral');
    expect(map.mouthX).toBeGreaterThan(PORTRAIT_BOX.x + PORTRAIT_BOX.w * 0.3);
    expect(map.mouthX).toBeLessThan(PORTRAIT_BOX.x + PORTRAIT_BOX.w * 0.7);
    expect(map.mouthY).toBeGreaterThan(PORTRAIT_BOX.y + PORTRAIT_BOX.h * 0.25);
    expect(map.mouthY).toBeLessThan(PORTRAIT_BOX.y + PORTRAIT_BOX.h * 0.6);
  });

  it('상반신 구도에서도 입이 프레임 안쪽에 온다', () => {
    const map = portraitMapping(IMG_W, IMG_H, 'upper', 'neutral');
    expect(map.mouthY).toBeGreaterThan(PORTRAIT_BOX.y);
    expect(map.mouthY).toBeLessThan(PORTRAIT_BOX.y + PORTRAIT_BOX.h);
  });

  it('표정이 강해질수록 인물이 조금 더 당겨진다', () => {
    const neutral = portraitMapping(IMG_W, IMG_H, 'face', 'neutral');
    const happy = portraitMapping(IMG_W, IMG_H, 'face', 'happy');
    expect(happy.dw).toBeGreaterThan(neutral.dw);
    expect(happy.mouthY).not.toBe(neutral.mouthY);
  });

  it('사진 비율이 달라도 가로로 비지 않는다', () => {
    const map = portraitMapping(600, 900, 'face', 'neutral');
    expect(map.dw).toBeGreaterThanOrEqual(PORTRAIT_BOX.w - 0.5);
  });
});

describe('릴스 타임라인', () => {
  it('컷마다 2.2~5.6초', () => {
    const durations = durationsOf(['짧은 대사', '조금 더 길게 이어지는 사주 이야기 한 줄입니다']);
    expect(durations[0]).toBeGreaterThanOrEqual(2300);
    expect(Math.max(...durations)).toBeLessThanOrEqual(5600);
  });

  it('시간이 지나면 다음 컷으로 넘어간다', () => {
    const timeline = buildTimeline(['첫 컷', '둘째 컷', '셋째 컷']);
    expect(frameAt(timeline, 0).index).toBe(0);
    expect(frameAt(timeline, timeline.durations[0] + 10).index).toBe(1);
    expect(frameAt(timeline, timeline.totalMs - 10).index).toBe(2);
    // 끝까지 가면 다시 처음으로 (미리보기 반복)
    expect(frameAt(timeline, timeline.totalMs + 10).index).toBe(0);
  });
});
