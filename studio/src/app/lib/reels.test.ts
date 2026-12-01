import { describe, expect, it } from 'vitest';
import { cutAt, estimateLineSeconds, frameAt, totalSeconds } from './reels';

describe('릴스 타임라인', () => {
  const durations = [2, 3, 4];

  it('컷 길이의 합이 전체 길이', () => {
    expect(totalSeconds(durations)).toBe(9);
    expect(totalSeconds([])).toBe(0);
  });

  it('시각이 어느 컷에 있는지', () => {
    expect(cutAt(0, durations).cut).toBe(0);
    expect(cutAt(1.99, durations).cut).toBe(0);
    expect(cutAt(2, durations).cut).toBe(1);
    expect(cutAt(4.9, durations).cut).toBe(1);
    expect(cutAt(5, durations).cut).toBe(2);
    expect(cutAt(99, durations).cut).toBe(2);
    expect(cutAt(-3, durations).cut).toBe(0);
  });

  it('컷이 바뀔 때 새 컷이 겹쳐 들어온다', () => {
    const mid = frameAt(2.1, durations);
    expect(mid.blend).toBeGreaterThan(0);
    expect(mid.blend).toBeLessThan(1);
    expect(mid.aCut).toBe(0);
    expect(mid.bCut).toBe(1);
    expect(frameAt(3, durations).blend).toBe(1);
  });

  it('자막은 컷 초반에 떠오르고, 마지막 컷에서는 사라지지 않는다', () => {
    expect(frameAt(2.02, durations).capIn).toBe(0);
    expect(frameAt(2.6, durations).capIn).toBe(1);
    expect(frameAt(8.9, durations).capOut).toBe(1);
    expect(frameAt(4.95, durations).capOut).toBeLessThan(0.5);
  });

  it('긴 대본은 길게, 말이 빠르면 짧게 잡는다', () => {
    const short = estimateLineSeconds('짧은 줄');
    const long = estimateLineSeconds(
      '아주 긴 대본 한 줄이 여기에 들어갑니다. 정말로 길게 늘어놓은 대본이에요',
    );
    expect(long).toBeGreaterThan(short);
    const text = '같은 문장입니다. 여기에서 길이를 확인해 보세요';
    expect(estimateLineSeconds(text, 1.4)).toBeLessThan(estimateLineSeconds(text, 1));
  });

  it('프레임 시각은 전체 길이를 넘지 않는다', () => {
    const f = frameAt(100, durations);
    expect(f.t).toBe(9);
    expect(f.cut).toBe(2);
    expect(f.total).toBe(9);
  });
});
