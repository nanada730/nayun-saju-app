/**
 * v3.0 회귀 테스트 — "어려운 용어는 근거로, 본문은 다정한 구어체로"를 고정합니다.
 */
import { describe, expect, it } from 'vitest';
import { computeChart, computeDailyFortune, type BirthInput } from './engine';
import { compatibility, dailyForecast, nextLuckDday, runSeason, yearFortune } from './forecast';
import { compatHints, loveCard, moneyCard, personCard, todayActions, todayBubble } from './voice';
import { APP_VERSION, APP_BUILD } from './version';

const base: BirthInput = {
  name: '테스트',
  gender: 'female',
  calendar: 'solar',
  isLeapMonth: false,
  year: 1990,
  month: 5,
  day: 15,
  hour: 14,
  minute: 30,
  unknownTime: false,
  placeId: 'seoul',
  trueSolarTime: true,
  dayBoundary: 'midnight',
};

const ME = computeChart(base);
const MOM = computeChart({ ...base, name: '엄마', year: 1965, month: 3, day: 2, unknownTime: true });

/** 메인 문장에서 빠져 있어야 하는 명리 용어 */
const FORBIDDEN = /비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|신살/;

describe('v3.0 — 메인 해석에는 명리 용어를 쓰지 않는다', () => {
  it('오늘 카드의 본문 문장에 십성·신살 이름이 없다', () => {
    const days = dailyForecast(ME, 30, { year: 2026, month: 11, day: 30, label: '2026년 11월 30일 (월)' });
    const texts: string[] = [];
    for (const d of days) {
      const f = computeDailyFortune(ME, d);
      texts.push(f.headline, f.conclusion, f.themes, ...f.basis, f.lucky.reason);
      texts.push(...f.advice, ...f.relations.map((r) => `${r.label} ${r.detail}`));
    }
    for (const t of texts) expect(t).not.toMatch(FORBIDDEN);
  });

  it('풀이 네 카드의 본문에 십성·신살 이름이 없다', () => {
    const person = personCard(ME);
    const money = moneyCard(ME);
    const love = loveCard(ME);
    const body = [
      person.title, person.outside, person.inside, person.strength, person.weakSpot, person.note,
      money.title, money.style, money.leak, money.work,
      love.title, love.attract, love.pattern, love.care, love.rhythm,
      ...love.sals.map((s) => `${s.label} ${s.text}`),
    ].join(' ');
    expect(body).not.toMatch(FORBIDDEN);
  });

  it('궁합 본문과 판정 안내에 십성·신살 이름이 없다', () => {
    const r = compatibility(ME, MOM, '나', '엄마');
    const hints = compatHints(ME, MOM, r.tension);
    const body = [r.summary, ...hints.good, ...hints.care, hints.tempo, hints.hurt, hints.heal].join(' ');
    expect(body).not.toMatch(FORBIDDEN);
  });

  it('대운·올해 한 줄 결론에 십성·신살 이름이 없다', () => {
    const year = yearFortune(ME, 2026);
    const season = runSeason(ME);
    const body = [year.headline, year.theme, ...year.points, season?.headline ?? '', season?.body ?? ''].join(' ');
    expect(body).not.toMatch(FORBIDDEN);
  });
});

describe('v3.0 — 오늘 딱 이것만 (해볼 1 · 피할 1)', () => {
  const profiles = [
    base,
    { ...base, year: 1988, month: 9, day: 3, unknownTime: true },
    { ...base, gender: 'male' as const, year: 1972, month: 1, day: 9, hour: 7, minute: 5 },
    { ...base, year: 2001, month: 7, day: 30, hour: 23, minute: 40, dayBoundary: 'jasi' as const },
  ].map((input) => computeChart(input));

  it('어느 날이든 해볼 것·피할 것이 비어 있지 않고 서로 다르다', () => {
    for (const chart of profiles) {
      for (let i = 0; i < 40; i += 1) {
        const f = computeDailyFortune(chart, { year: 2026, month: 11, day: 1 + (i % 28), label: 'x' });
        const action = todayActions(f);
        expect(action.do.length).toBeGreaterThan(10);
        expect(action.avoid.length).toBeGreaterThan(10);
        expect(action.do).not.toBe(action.avoid);
        // '피할 것'은 반드시 피하는 말로 끝난다
        expect(action.avoid).toMatch(/피하세요/);
        expect(todayBubble(f)).toContain('오늘은 이런 날이에요');
      }
    }
  });

  it('말풍선 문구가 점수대에 따라 달라진다', () => {
    const high = { ...computeDailyFortune(ME, { year: 2026, month: 11, day: 30, label: 'x' }) };
    const bubbles = new Set(
      [20, 45, 55, 70, 90].map((score) => todayBubble({ ...high, score })),
    );
    expect(bubbles.size).toBeGreaterThanOrEqual(4);
  });
});

describe('v3.0 — 궁합 관계 예시', () => {
  it('대화 템포·서운함·화해 팁과 잘 맞는/부딪히는 문장을 만든다', () => {
    const hints = compatHints(ME, MOM, compatibility(ME, MOM).tension);
    expect(hints.tempo.length).toBeGreaterThan(10);
    expect(hints.hurt.length).toBeGreaterThan(10);
    expect(hints.heal.length).toBeGreaterThan(10);
    expect(hints.good.length).toBeGreaterThanOrEqual(1);
    expect(hints.care.length).toBeGreaterThanOrEqual(1);
    expect(hints.hurt).not.toMatch(/반드시|결혼 날짜/);
  });

  it('같은 두 명식이면 언제나 같은 문장이 나온다', () => {
    const tension = compatibility(ME, MOM).tension;
    expect(compatHints(ME, MOM, tension)).toEqual(compatHints(ME, MOM, tension));
  });
});

describe('버전 — v3.1.2', () => {
  it('3.1.2 (build 7)', () => {
    expect(APP_VERSION).toBe('3.1.2');
    expect(APP_BUILD).toBe(7);
  });

  it('대운 시기 판단은 달릴 때/다질 때 둘 중 하나다', () => {
    const season = runSeason(ME);
    expect(season).not.toBeNull();
    expect(['달릴 때', '다질 때']).toContain(season!.label);
    const dday = nextLuckDday(ME);
    if (dday) expect(Number.isFinite(dday.days)).toBe(true);
  });
});
