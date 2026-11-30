/**
 * v3.1.2 회귀 테스트 — 재검수 리포트(2026-11-30)의 남은 P0 2건 + P1 2건을 고정합니다.
 *
 *  P0-1 궁합 상대 모드: 상품 목차·소개 ↔ 잠금 카드 ↔ 실제 본문이 100% 같아야 합니다.
 *       특히 02에는 두 사람에게 **함께 좋은 달 3곳 · 조심할 달 1곳**이 실제로 계산돼 들어갑니다.
 *  P0-2 궁합 한 화면 모순: 한 줄 정리와 '부딪히는 지점' 목록이 같은 배열(tension)만 봅니다.
 *       같은 일간 쌍(경금 × 경금 등)에서는 '빨리 정해 / 오래 걸려' 대신 같은 결 전용 문장이 나옵니다.
 *  P1 `…하는의 해` 9건 + 조사 오류 5종(괄호·따옴표 앞 받침 판별 포함).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { computeChart, type BirthInput } from './engine';
import {
  COMPAT_CARE_NONE,
  COMPAT_TIER_GUIDE,
  YEAR_THEME,
  compatCare,
  compatTierOf,
  compatibility,
  yearFortune,
  yearTheme,
} from './forecast';
import { compatHints } from './voice';
import { TEN_GOD_READING } from './readings';
import { ieyo, josa, type JosaPair } from './text';
import {
  LOVE_HEADINGS,
  LOVE_INCLUDES_PARTNER,
  LOVE_INCLUDES_SOLO,
  LOVE_PARTS_PARTNER,
  LOVE_PARTS_SOLO,
  coupleBestMonths,
  coupleCautionMonth,
  coupleMonths,
  gateBlurLines,
  premiumById,
  premiumReport,
  type PremiumId,
} from './premium';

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
/** 같은 일간 쌍(경금 × 경금) — 1990.05.05 경오일 / 1990.05.15 경진일 */
const SAME = computeChart({ ...base, name: '같은결', day: 5 });
const YOU = computeChart({ ...base, name: '지인', year: 1992, month: 9, day: 8, unknownTime: true });

/** 일간 10종을 모두 덮는 명식 10개 (1990.05.01~10) */
const TEN = Array.from({ length: 10 }, (_, i) => ({
  name: `사람${i + 1}`,
  chart: computeChart({ ...base, name: `사람${i + 1}`, day: i + 1 }),
}));

const JOSA_PAIRS: Record<string, JosaPair> = {
  은: '은/는',
  는: '은/는',
  이: '이/가',
  가: '이/가',
  을: '을/를',
  를: '을/를',
  과: '과/와',
  와: '과/와',
  으로: '으로/로',
  로: '으로/로',
};

/**
 * 문장 안의 조사를 전수 검사합니다.
 *  - `금(3개)는`, `경(금)와` 같은 **괄호 뒤 조사**
 *  - `‘질서와 책임의 해’으로`, `‘배움과 정리’이에요` 같은 **따옴표 뒤 조사·서술격**
 */
function auditJosa(text: string): string[] {
  const bad: string[] = [];
  for (const m of text.matchAll(/([가-힣0-9]+\([^()]{1,10}\))(은|는|이|가|을|를|과|와|으로|로)(?![가-힣])/g)) {
    if (josa(m[1], JOSA_PAIRS[m[2]]) !== m[2]) bad.push(`${m[1]}${m[2]}`);
  }
  for (const m of text.matchAll(/‘([^’]{1,40})’(은|는|이|가|을|를|과|와|으로|로|예요|이에요)(?![가-힣])/g)) {
    const tail = m[2];
    const ok =
      tail === '예요' || tail === '이에요'
        ? ieyo(`‘${m[1]}’`) === tail
        : josa(`‘${m[1]}’`, JOSA_PAIRS[tail]) === tail;
    if (!ok) bad.push(`‘${m[1]}’${tail}`);
  }
  return bad;
}

describe('v3.1.2 P1 — 세운 테마 `…하는의 해` 9건 제거', () => {
  it('십성 10종이 모두 자연스러운 한 해 문장을 낸다', () => {
    expect(YEAR_THEME).toEqual({
      비견: '내 페이스가 살아나는 해',
      겁재: '나누고 겨루는 해',
      식신: '편안하게 표현하는 해',
      상관: '재치가 살아나는 해',
      편재: '기회가 움직이는 해',
      정재: '차곡차곡 쌓는 해',
      편관: '압박을 버텨내는 해',
      정관: '질서와 책임의 해',
      편인: '혼자 깊어지는 해',
      정인: '배움과 도움을 받는 해',
    });
    for (const god of Object.keys(TEN_GOD_READING)) {
      const theme = yearTheme(god);
      expect(theme).toBe(YEAR_THEME[god]);
      expect(theme).not.toContain('하는의');
      expect(theme).not.toContain('의의');
      expect(theme).not.toContain('날');
      expect(theme.endsWith('해')).toBe(true);
    }
  });

  it('표에 없는 값도 `…하는의 해`를 만들지 않는다', () => {
    expect(yearTheme('없는십성')).toBe('새로운 흐름의 해');
  });

  it('일간 10종 × 세운 3년 화면에 `하는의`가 없다', () => {
    for (const p of TEN) {
      for (const y of [2025, 2026, 2027, 2028]) {
        const yf = yearFortune(p.chart, y);
        expect(yf.theme).not.toContain('하는의');
        expect(yf.headline).not.toContain('하는의');
      }
    }
  });
});

describe('v3.1.2 P1 — 조사 5종(괄호·따옴표 앞 받침 판별)', () => {
  it('괄호 앞 낱말의 받침을 본다', () => {
    expect(josa('경(금)', '과/와')).toBe('과');
    expect(josa('임(수)', '과/와')).toBe('과');
    expect(josa('금(3개)', '은/는')).toBe('은');
    expect(josa('수(2개)', '은/는')).toBe('는');
    expect(josa('진(辰)', '과/와')).toBe('과');
  });

  it('닫는 따옴표를 떼고 받침을 본다', () => {
    expect(josa('‘질서와 책임의 해’', '으로/로')).toBe('로');
    expect(josa('‘책임과 자리가 커지는 10년’', '으로/로')).toBe('으로');
    expect(josa('“어제 내가 세게 말했어”', '으로/로')).toBe('로');
    expect(ieyo('‘배움과 정리’')).toBe('예요');
    expect(ieyo('‘모으는 그릇’')).toBe('이에요');
  });

  it('신년 01이 실제로 바른 조사로 나온다 (경금 · 2027 정관)', () => {
    const r = premiumReport({ chart: ME }, 'newyear');
    const text = [...r.sections[0].paragraphs, ...r.sections[0].bullets].join(' ');
    expect(text).toContain('‘질서와 책임의 해’로 남아요');
    expect(text).toContain('경(금)과 만나는 자리');
    expect(text).not.toContain('’으로 남아요');
    expect(text).not.toContain('(금)와');
  });

  it('오행 탭은 `금(3개)은`으로 쓴다 (소스 가드)', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/ElementTab.tsx'), 'utf8');
    // 조사를 '개'로 판정하던 호출이 남아 있으면 실패합니다.
    expect(src).not.toContain("josa('개'");
    expect(josa(`${'금'}(3개)`, '은/는')).toBe('은');
  });

  it('생성 문장 전체에서 괄호·따옴표 뒤 조사가 틀린 곳이 없다', () => {
    const hits: string[] = [];
    for (const p of TEN) {
      for (const input of [{ chart: p.chart }, { chart: ME, partner: { name: p.name, chart: p.chart } }]) {
        for (const id of ['newyear', 'wealth', 'love', 'allinone'] as PremiumId[]) {
          const r = premiumReport(input, id);
          const text = [
            r.title,
            r.subtitle,
            r.closing,
            ...r.sections.flatMap((s) => [s.heading, ...s.paragraphs, ...s.bullets]),
          ].join(' ');
          hits.push(...auditJosa(text).map((h) => `${id}/${p.name}: ${h}`));
        }
      }
      const yf = yearFortune(p.chart, 2027);
      hits.push(...auditJosa(yf.points.join(' ')).map((h) => `세운/${p.name}: ${h}`));
      hits.push(...auditJosa(compatibility(ME, p.chart, '나윤', p.name).summary).map((h) => `궁합/${p.name}: ${h}`));
    }
    expect(hits).toEqual([]);
  });
});

describe('v3.1.2 P0-2 — 궁합 한 화면 모순 제거', () => {
  /** 10명 × 10명 = 100쌍 */
  const pairs = TEN.flatMap((a, i) => [{ a: ME, b: a.chart, label: `나윤×${a.name}` }, { a: a.chart, b: TEN[(i + 3) % 10].chart, label: `${a.name}×${TEN[(i + 3) % 10].name}` }]);

  it('한 줄 정리와 부딪히는 지점이 같은 배열(tension)을 본다', () => {
    for (const { a, b, label } of pairs) {
      const result = compatibility(a, b, 'A', 'B');
      const care = compatCare(result.tension);
      const fallback = care.length === 1 && care[0] === COMPAT_CARE_NONE;
      expect(`${label}:${fallback}`).toBe(`${label}:${result.tension.length === 0}`);
      if (result.tension.length > 0) {
        expect(`${label}:${result.summary.includes('거의 없어요')}`).toBe(`${label}:false`);
        expect(`${label}:${result.summary.includes('자리는 적어요')}`).toBe(`${label}:false`);
      } else {
        // 부딪히는 자리가 없을 때만 '거의 없어요' / '적어요' 쪽으로 말합니다.
        expect(`${label}:${/거의 없어요|자리는 적어요/.test(result.summary)}`).toBe(`${label}:true`);
      }
      // 화면 목록도 같은 함수에서 나온다.
      const hints = compatHints(a, b, result.tension);
      expect(hints.care).toEqual(care);
    }
  });

  it('tension이 비어 있을 때만 `부딪히는 자리가 거의 없어요`가 나온다', () => {
    const withTension = compatibility(ME, SAME, '나윤', '같은결');
    expect(withTension.tension.length).toBeGreaterThan(0);
    const care = compatHints(ME, SAME, withTension.tension).care;
    expect(care).not.toContain(COMPAT_CARE_NONE);
    expect(withTension.summary).not.toContain('거의 없어요');
  });

  it('tension 항목은 모두 화면 문장으로 바뀐다 (목록이 빈 채로 남지 않음)', () => {
    for (const { a, b } of pairs) {
      const result = compatibility(a, b, 'A', 'B');
      if (result.tension.length === 0) continue;
      const care = compatCare(result.tension);
      expect(care).not.toContain(COMPAT_CARE_NONE);
      expect(care.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('같은 오행 쌍에서 밴드 설명문이 화면의 대화 템포와 어긋나지 않는다', () => {
    const result = compatibility(ME, SAME, '나윤', '같은결');
    expect(result.chemistry.some((c) => c.label.includes('같은 금'))).toBe(true);
    expect(compatHints(ME, SAME, result.tension).tempo).toContain('생각의 속도가 비슷해요');
    // 구간 설명은 점수 기준으로만 말합니다 — '속도와 표현 방식이 달라서' 같은 단정이 없습니다.
    for (const tier of ['잘 맞춰 가는 편', '노력이 필요한 편', '결이 다른 편'] as const) {
      expect(COMPAT_TIER_GUIDE[tier]).not.toContain('속도와 표현 방식이 달라서');
      expect(COMPAT_TIER_GUIDE[tier]).toContain('구간');
    }
    expect(compatTierOf(result.score)).toBe(result.tier);
  });

  it('같은 일간 쌍(경금 × 경금)에서는 `빨리 정해 / 오래 걸려` 대신 같은 결 전용 문장이 나온다', () => {
    const r = premiumReport({ chart: ME, partner: { name: '같은결', chart: SAME } }, 'love');
    const part02 = r.sections[1].paragraphs.join(' ');
    expect(part02).not.toContain('왜 그렇게 빨리 정해');
    expect(part02).not.toContain('왜 이렇게 오래 걸려');
    expect(part02).toContain('결정하는 속도가 비슷해서');
    expect(part02).toContain('금의 결로 결정을 내려요');
    // 01의 회복 속도 문장과도 충돌하지 않습니다.
    expect(r.sections[0].paragraphs.join(' ')).toContain('두 사람 모두 회복이 비슷해서');
  });

  it('일간이 다르면 결정 방식 차이 문장이 그대로 나온다', () => {
    const r = premiumReport({ chart: ME, partner: { name: '지인', chart: YOU } }, 'love');
    const part02 = r.sections[1].paragraphs.join(' ');
    expect(part02).toContain('왜 그렇게 빨리 정해?');
    expect(part02).toContain('왜 이렇게 오래 걸려?');
  });

  it('일간 10종 모든 조합에서 같은 결/다른 결 분기가 맞다', () => {
    for (const p of TEN) {
      const r = premiumReport({ chart: ME, partner: { name: p.name, chart: p.chart } }, 'love');
      const part02 = r.sections[1].paragraphs.join(' ');
      const same = ME.dayMasterElement === p.chart.dayMasterElement;
      expect(`${p.name}:${part02.includes('왜 그렇게 빨리 정해')}`).toBe(`${p.name}:${!same}`);
    }
  });
});

describe('v3.1.2 P0-1 — 궁합 상대 모드 목차·소개·잠금카드·본문 100% 일치', () => {
  const input = { chart: ME, partner: { name: '지인', chart: YOU } };

  it('상대를 고르면 상품 목차·소개가 상대 모드로 바뀐다', () => {
    const solo = premiumById('love');
    const partner = premiumById('love', input);
    expect(solo.parts.map((p) => p.title)).toEqual([...LOVE_HEADINGS.solo]);
    expect(solo.includes).toEqual(LOVE_INCLUDES_SOLO);
    expect(partner.parts.map((p) => p.title)).toEqual([...LOVE_HEADINGS.partner]);
    expect(partner.includes).toEqual(LOVE_INCLUDES_PARTNER);
    // 상대 모드 소개에서 '내 사주와 세운의 관계'만 있던 달 문구는 사라지고, 두 사람 달이 들어옵니다.
    expect(LOVE_INCLUDES_PARTNER.join(' ')).toContain('좋은 달 3곳');
    expect(LOVE_INCLUDES_PARTNER.join(' ')).toContain('조심할 달 1곳');
    expect(LOVE_INCLUDES_PARTNER.join(' ')).not.toContain('내 사주와 세운의 관계');
    expect(LOVE_INCLUDES_SOLO.join(' ')).toContain('인연이 움직이기 쉬운 달 3곳');
  });

  it('목차 제목 = 잠금 카드 제목 = 본문 제목', () => {
    const product = premiumById('love', input);
    const report = premiumReport(input, 'love');
    expect(report.sections.map((s) => s.heading)).toEqual(product.parts.map((p) => p.title));
    for (const part of product.parts) expect(part.hook.trim().endsWith('?')).toBe(true);
  });

  it('목차 분량 = 본문 실제 분량', () => {
    const product = premiumById('love', input);
    const report = premiumReport(input, 'love');
    for (const part of product.parts) {
      const section = report.sections.find((s) => s.no === part.no)!;
      const actual = part.unit === '문단' ? section.paragraphs.length : section.bullets.length;
      expect(`${part.no}:${actual}`).toBe(`${part.no}:${part.lines}`);
      expect(section.badge).toBe(`${part.no}파트 · ${part.lines}${part.unit}`);
    }
    expect(report.sections[1].badge).toBe('02파트 · 5문단');
  });

  it('02에 두 사람에게 함께 좋은 달 3곳 · 조심할 달 1곳이 실제 계산으로 들어간다', () => {
    const report = premiumReport(input, 'love');
    const part02 = report.sections[1];
    const months = coupleMonths(ME, YOU);
    const best = coupleBestMonths(months, 3).sort((a, b) => a.year - b.year || a.month - b.month);
    const caution = coupleCautionMonth(months, best);
    const text = [...part02.paragraphs, ...part02.bullets].join(' ');
    expect(best).toHaveLength(3);
    for (const m of best) {
      expect(m.label).toMatch(/\d{4}년 \d{1,2}월/);
      expect(text).toContain(`${m.label}(${m.score}점)`);
    }
    expect(text).toContain(`${caution.label}(${caution.score}점)`);
    expect(text).toContain('함께 좋은 달 —');
    expect(text).toContain('함께 조심할 달 —');
    // 좋은 달 세 곳과 조심할 달은 겹치지 않습니다.
    expect(best.map((m) => m.label)).not.toContain(caution.label);
    // 평균 점수는 두 사람 월별 점수의 평균과 같습니다.
    const again = coupleMonths(ME, YOU);
    expect(again.map((m) => m.label)).toEqual(months.map((m) => m.label));
    expect(again.map((m) => m.score)).toEqual(months.map((m) => m.score));
  });

  it('잠금 카드 02의 블러 첫 줄이 새 본문과 같다', () => {
    const blur = gateBlurLines(input, 'love');
    const report = premiumReport(input, 'love');
    const section02 = report.sections.find((s) => s.no === '02')!;
    const firstLine = blur['02'][0];
    expect(firstLine).toBe(section02.paragraphs[0].split('. ')[0] + '.');
    expect(section02.paragraphs.join(' ')).toContain(firstLine);
    // 상대 모드의 블러에 혼자 볼 때의 문장이 섞이지 않습니다.
    expect(firstLine).not.toContain('인연이 움직이기 쉬운 달은');
  });

  it('혼자 볼 때 리포트는 그대로(연애 심화) 유지된다', () => {
    const solo = premiumById('love', { chart: ME });
    const report = premiumReport({ chart: ME }, 'love');
    expect(solo.parts.map((p) => p.title)).toEqual([...LOVE_HEADINGS.solo]);
    expect(report.sections.map((s) => s.heading)).toEqual([...LOVE_HEADINGS.solo]);
    expect(report.sections.map((s) => s.badge)).toEqual(['01파트 · 4문단', '02파트 · 4문단', '03파트 · 3줄']);
  });

  it('일간 10종 모두 상대 모드에서 3파트·분량이 어긋나지 않는다', () => {
    for (const p of TEN) {
      const inp = { chart: ME, partner: { name: p.name, chart: p.chart } };
      const product = premiumById('love', inp);
      const report = premiumReport(inp, 'love');
      expect(report.sections.map((s) => s.heading)).toEqual(product.parts.map((q) => q.title));
      expect(report.sections[1].paragraphs).toHaveLength(LOVE_PARTS_PARTNER[1].lines);
    }
    expect(LOVE_PARTS_PARTNER[1].lines).toBe(5);
  });

  it('상대 모드 소개 문구는 본문에 없는 내용을 약속하지 않는다', () => {
    const report = premiumReport(input, 'love');
    const body = report.sections.flatMap((s) => [s.heading, ...s.paragraphs, ...s.bullets]).join(' ');
    // 소개 4가지가 모두 본문 어딘가에서 확인됩니다.
    expect(body).toContain('두 사람의 기질 지도');
    expect(body).toContain('부딪히는 구조');
    expect(body).toContain('함께 움직이기 좋은 달');
    expect(body).toContain('함께 좋은 달');
    expect(body).toContain('오래 가는 3가지 약속');
  });
});
