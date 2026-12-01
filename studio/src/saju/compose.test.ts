import { describe, expect, it } from 'vitest';
import { buildPack } from './compose';
import { PACKS as TOPICS, packsOfCategory as topicsOf } from '../lib/catalog';
import { computeSummary } from './chart';
import type { BirthInput } from './engine';
import { bannedIn, charCount, APP_URL, CARD_FOOTER } from './text-rules';
import type { ContentPack } from './types';

const birth: BirthInput = {
  name: '', gender: 'female', calendar: 'solar', isLeapMonth: false,
  year: 1990, month: 5, day: 15, hour: 14, minute: 30, unknownTime: false,
  placeId: 'seoul', trueSolarTime: false, dayBoundary: 'midnight',
};

const packs: ContentPack[] = TOPICS.map((t) => buildPack(t, null));

describe('콘텐츠 생성 (팩 모드)', () => {
  it('영상 5장면·카드 5장이 나온다', () => {
    for (const p of packs) {
      expect(p.scenes.length, p.id).toBe(5);
      expect(p.slides.length, p.id).toBe(5);
      expect(p.scenes[0].kind).toBe('hook');
      expect(p.scenes[4].kind).toBe('cta');
      expect(p.slides[0].kind).toBe('cover');
      expect(p.slides[4].kind).toBe('cta');
    }
  });

  it('영상 길이가 15~30초', () => {
    for (const p of packs) {
      const total = p.scenes.reduce((n, s) => n + s.dur, 0);
      expect(total, p.id).toBeGreaterThanOrEqual(15);
      expect(total, p.id).toBeLessThanOrEqual(30);
    }
  });

  it('스레드는 300~470자, 금지어 0건, 링크·질문 포함', () => {
    for (const [i, p] of packs.entries()) {
      const n = charCount(p.thread);
      expect(n, `${p.id} ${n}자`).toBeGreaterThanOrEqual(300);
      expect(n, `${p.id} ${n}자`).toBeLessThanOrEqual(470);
      expect(p.thread).toContain(APP_URL);
      expect(p.thread).toContain(TOPICS[i].question);
      expect(bannedIn(p.thread)).toEqual([]);
    }
  });

  it('인스타 캡션은 해시태그·링크·본문 3장을 담는다', () => {
    for (const p of packs) {
      expect(p.instagram).toContain(APP_URL);
      expect(p.instagram).toContain('#사주');
      expect(p.hashtags.length).toBeGreaterThanOrEqual(4);
      expect(charCount(p.instagram)).toBeLessThan(2000);
      expect(bannedIn(p.instagram)).toEqual([]);
    }
  });

  it('블로그 초안은 700자 이상, 금지어 0건, 링크 포함', () => {
    for (const p of packs) {
      expect(charCount(p.blog), p.id).toBeGreaterThanOrEqual(700);
      expect(p.blog).toContain(APP_URL);
      expect(bannedIn(p.blog)).toEqual([]);
      expect(p.blog.split('\n')[0]).toBe(p.title);
    }
  });

  it('모든 산출물에 금지어가 0건', () => {
    for (const p of packs) {
      const all = JSON.stringify(p);
      for (const w of bannedIn(all)) expect(w, `${p.id}: ${w}`).toBe('');
    }
  });

  it('카드 푸터 문구는 팩 기준 그대로', () => {
    expect(CARD_FOOTER).toBe('해무리 · @haemuri.saju · 같은 사주엔 같은 답');
  });

  it('카테고리별 해시태그가 다르다', () => {
    const tags = new Set(['love', 'family', 'work', 'money', 'newyear'].map((c) => buildPack(topicsOf(c as never)[0], null).hashtags.join())); 
    expect(tags.size).toBe(5);
  });
});

describe('콘텐츠 생성 (맞춤 사주 모드)', () => {
  const chart = computeSummary(birth, 'love');
  const p = buildPack(topicsOf('love')[0], chart);

  it('본문 3장에 명식 문장이 붙고 배지가 표지에 들어간다', () => {
    expect(p.chart?.badge).toBe(chart.badge);
    expect(p.slides[1].body).toContain(chart.lines[0]);
    expect(p.slides[2].body).toContain(chart.lines[1]);
    expect(p.slides[3].body).toContain(chart.lines[2]);
    expect(p.slides[0].foot).toContain(chart.badge);
    expect(p.slides[0].big).toBe(topicsOf('love')[0].cards[0].big);
  });

  it('영상 자막에도 명식 문장이 들어간다', () => {
    expect(p.scenes[2].lines.join(' ')).toContain(chart.lines[0]);
    expect(p.scenes[3].lines.join(' ')).toContain(chart.lines[1]);
  });

  it('스레드·인스타·블로그에도 내 사주 문장이 이어진다', () => {
    expect(p.thread).toContain(chart.lines[0]);
    expect(p.instagram).toContain(chart.lines[2]);
    expect(p.blog).toContain(chart.lines[0]);
    expect(bannedIn(JSON.stringify(p))).toEqual([]);
  });

  it('같은 입력이면 같은 결과, 사주가 바뀌면 다른 결과', () => {
    expect(buildPack(topicsOf('love')[0], chart).thread).toBe(p.thread);
    const other = computeSummary({ ...birth, year: 1985, month: 3, day: 9 }, 'love');
    expect(buildPack(topicsOf('love')[0], other).thread).not.toBe(p.thread);
  });
});
