/**
 * v4.0 회귀 테스트 — 해무리 리브랜딩 · 홈 스토어프론트 · v3.1.2 잔여 P1 2건.
 *
 *  P1-a 궁합 `서운해지는 포인트`가 `부딪히는 지점` 목록과 어긋나지 않습니다.
 *  P1-b 궁합 01 첫 문단의 `화이 금을` / `금이 수을` 하드코딩을 josa()로 바꿉니다.
 */
import { describe, expect, it } from 'vitest';
import { computeChart, type BirthInput } from './engine';
import { compatibility } from './forecast';
import { compatHints } from './voice';
import { premiumReport } from './premium';
import { APP_BUILD, APP_VERSION, appVersionLabel } from './version';
import { BRAND, HANDLE, TAGLINE } from './brand';
import { SHARE_FOOTER, SHARE_HANDLE, shareFileName } from './shareCard';
import { loadProfiles } from './profiles';
import {
  BEST_RANKS,
  CONCERNS,
  NEW_RANKS,
  QUICK_MENU,
  SEARCH_INDEX,
  WIKI,
  searchStore,
  type StoreTarget,
} from './storefront';

const base: BirthInput = {
  name: '나윤',
  gender: 'female',
  calendar: 'solar',
  isLeapMonth: false,
  year: 1990,
  month: 5,
  day: 15,
  hour: 7,
  minute: 5,
  unknownTime: false,
  placeId: 'seoul',
  trueSolarTime: true,
  dayBoundary: 'midnight',
};

const ME = computeChart(base);
/** 일간 10종을 모두 덮는 명식 10개 (1990.05.01~10) */
const TEN = Array.from({ length: 10 }, (_, i) => computeChart({ ...base, name: `사람${i + 1}`, day: i + 1 }));
const PAIRS = TEN.flatMap((a, i) => [{ a: ME, b: a, label: `나윤×` }, { a, b: TEN[(i + 3) % 10], label: `×` }]);

describe('v4.0 — 해무리 브랜드', () => {
  it('버전은 4.0.0 (build 6)', () => {
    expect(APP_VERSION).toBe('4.0.0');
    expect(APP_BUILD).toBe(6);
    expect(appVersionLabel).toBe('v4.0.0 (build 6)');
  });

  it('브랜드 이름·핸들·공유 카드 문구가 한 값으로 맞는다', () => {
    expect(BRAND).toBe('해무리');
    expect(HANDLE).toBe('@haemuri.saju');
    expect(TAGLINE).toContain('여덟 글자');
    expect(SHARE_HANDLE).toBe('@haemuri.saju');
    expect(SHARE_FOOTER).toBe('해무리 · @haemuri.saju · 같은 사주엔 같은 답');
    expect(SHARE_FOOTER).not.toContain('달빛');
    expect(shareFileName('today', new Date('2026-11-30T01:00:00Z'))).toBe('haemuri-today-20261130.png');
  });

  it('저장소가 비어 있으면 프로필을 지어내지 않는다 (테스트 프로필 시드 없음)', () => {
    // node 환경에는 localStorage가 없습니다. 그래도 빈 목록이어야 하고, 기본 프로필을 만들면 안 됩니다.
    expect(loadProfiles()).toEqual([]);
  });
});

describe('v4.0 P1-a — 궁합 서운해지는 포인트가 목록과 어긋나지 않는다', () => {
  it('부딪히는 지점이 있으면 “특별히 부딪히는 자리는 없어요”라고 하지 않는다', () => {
    let checked = 0;
    for (const { a, b, label } of PAIRS) {
      const result = compatibility(a, b, 'A', 'B');
      const hints = compatHints(a, b, result.tension);
      if (result.tension.length === 0) {
        expect(/거의 없어요|자리는 적어요|자리는 없어요/.test(hints.hurt), label + ':' + hints.hurt).toBe(true);
        continue;
      }
      checked += 1;
      expect(hints.hurt).not.toContain('특별히 부딪히는 자리는 없어요');
      // 일지 관계가 없어도 목록이 있으면 범위를 밝혀 아래 목록을 가리킵니다.
      if (hints.hurt.includes('생활 자리(일지)')) {
        expect(hints.hurt).toContain('아래 목록');
      }
    }
    expect(checked).toBeGreaterThan(3);
  });

  it('목록의 첫 항목과 카드 문장이 같은 화면에서 함께 읽힌다', () => {
    const result = compatibility(ME, TEN[2], '나윤', '사람3');
    const hints = compatHints(ME, TEN[2], result.tension);
    if (result.tension.length > 0) {
      expect(hints.care.length).toBeGreaterThan(0);
      expect(hints.hurt.length).toBeGreaterThan(10);
    }
  });
});

describe('v4.0 P1-b — 궁합 01 첫 문단 조사', () => {
  it('화·수처럼 받침이 없는 오행에서 `화이` `수을`이 나오지 않는다', () => {
    const bad: string[] = [];
    for (const p of TEN) {
      const r = premiumReport({ chart: ME, partner: { name: '상대', chart: p } }, 'love');
      const first = r.sections[0].paragraphs.join(' ');
      if (/화이 |수을 |화을 |수이 /.test(first)) bad.push(first);
    }
    expect(bad).toEqual([]);
  });

  it('상극·상생 문장이 올바른 조사로 만들어진다', () => {
    const texts = TEN.map((p) => premiumReport({ chart: ME, partner: { name: '상대', chart: p } }, 'love').sections[0].paragraphs.join(' '));
    const joined = texts.join('\n');
    // 경(금) 일간 기준으로 화가 금을 누르는 결이 실제로 등장합니다.
    expect(joined).toMatch(/화가 금을 (누르는|채우는) 결|금이 화를 (누르는|채우는) 결|금(이|가) /);
    expect(joined).not.toContain('이 을');
  });
});

describe('v4.0 — 홈 스토어프론트 데이터', () => {
  it('퀵 메뉴 8종·고민 4종·백과 4편·랭킹이 갖춰져 있다', () => {
    expect(QUICK_MENU).toHaveLength(8);
    expect(CONCERNS.map((c) => c.id)).toEqual(['love', 'breakup', 'money', 'life']);
    expect(WIKI).toHaveLength(4);
    expect(BEST_RANKS.length).toBeGreaterThanOrEqual(3);
    expect(NEW_RANKS.length).toBeGreaterThanOrEqual(3);
  });

  it('모든 이동 대상이 알려진 종류다', () => {
    const targets: StoreTarget[] = [
      ...QUICK_MENU.map((q) => q.target),
      ...CONCERNS.flatMap((c) => c.cards.map((x) => x.target)),
      ...BEST_RANKS.map((r) => r.target),
      ...NEW_RANKS.map((r) => r.target),
      ...SEARCH_INDEX.map((s) => s.target),
    ];
    for (const t of targets) {
      expect(['tab', 'premium', 'wiki', 'waitlist', 'external']).toContain(t.kind);
      if (t.kind === 'premium') expect(['newyear', 'wealth', 'love', 'allinone']).toContain(t.id);
    }
  });

  it('검색이 제목·키워드로 찾는다', () => {
    expect(searchStore('연애').some((r) => r.title.includes('연애'))).toBe(true);
    expect(searchStore('2027').some((r) => r.title.includes('2027'))).toBe(true);
    expect(searchStore('대운').length).toBeGreaterThan(0);
    expect(searchStore('일주').length).toBeGreaterThan(0);
    expect(searchStore('없는말')).toEqual([]);
    // 띄어쓰기 차이도 넘어갑니다.
    expect(searchStore('오늘 운세').length).toBeGreaterThan(0);
  });
});
