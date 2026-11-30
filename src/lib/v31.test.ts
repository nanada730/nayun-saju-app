/**
 * v3.1 회귀 테스트 — 수익화 상품 구조·잠금 티저 규칙·심화 리포트 정확도·공유 카드 마스킹.
 * v3.1.1 검수 P0(실명 제거·유료 본문 고유화·문구/로직) 회귀를 함께 고정합니다.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { computeChart, computeDailyFortune, type BirthInput } from './engine';
import { compatibility, yearFortune } from './forecast';
import { compatHints } from './voice';
import {
  DAY_MASTER,
  GROUP_READING,
  LOVE_READING,
  TEN_GOD_READING,
} from './readings';
import {
  BANNED_COPY,
  PREMIUM_NOTICE,
  PREMIUM_PRODUCTS,
  PREVIEW_LABEL,
  PREVIEW_NOTE,
  bestMonths,
  cautionMonths,
  gateBlurLines,
  monthlyOutlook,
  premiumById,
  premiumReport,
  wealthVessel,
  type PremiumId,
} from './premium';
import { DAY_CHARACTER, characterChips, characterHeadline } from './character';
import {
  PARTNER_MASK,
  SHARE_FOOTER,
  SHARE_HANDLE,
  SHARE_SIZE,
  cardLeaksBirth,
  compatCardModel,
  maskBirth,
  personCardModel,
  shareFileName,
  todayCardModel,
} from './shareCard';
import { moneyCard, personCard, loveCard } from './voice';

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
const YOU = computeChart({ ...base, name: '지인', year: 1992, month: 9, day: 8, unknownTime: true });
const FORTUNE = computeDailyFortune(ME, { year: 2026, month: 11, day: 30, label: '2026년 11월 30일 (월)' });

describe('v3.1 — 유료 상품 4종의 가격·구조', () => {
  it('상품 4종의 가격이 기획서와 같다', () => {
    expect(PREMIUM_PRODUCTS.map((p) => [p.id, p.price])).toEqual([
      ['newyear', 9900],
      ['wealth', 3900],
      ['love', 3900],
      ['allinone', 29900],
    ]);
    expect(premiumById('newyear').priceLabel).toBe('9,900원');
    expect(premiumById('allinone').priceLabel).toBe('29,900원');
  });

  it('모든 상품에 분량 배지·질문형 후킹·파트 목록이 있다', () => {
    for (const p of PREMIUM_PRODUCTS) {
      expect(p.partLabel.length).toBeGreaterThan(2);
      expect(p.hook.trim().endsWith('?')).toBe(true);
      expect(p.parts.length).toBeGreaterThanOrEqual(3);
      expect(p.includes.length).toBeGreaterThanOrEqual(3);
      for (const part of p.parts) {
        expect(part.title.length).toBeGreaterThan(1);
        expect(part.lines).toBeGreaterThan(0);
        expect(['문단', '줄', '개월']).toContain(part.unit);
        // 잠금 카드의 후킹은 질문형이어야 합니다.
        expect(part.hook.trim().endsWith('?')).toBe(true);
      }
    }
  });

  it('결제 전 고지에 청약철회·참고용·인앱결제 안내가 들어 있다', () => {
    const all = PREMIUM_NOTICE.join(' ');
    expect(all).toContain('청약철회');
    expect(all).toContain('참고');
    expect(all).toContain('인앱결제');
    expect(all).toContain('결제가 이뤄지지 않아요');
    expect(all).toContain('4블록');
  });

  it('잠금 블록의 블러는 실제 리포트 첫 두 줄이다 (자리표시 문장 없음)', () => {
    for (const id of ['newyear', 'wealth', 'love', 'allinone'] as PremiumId[]) {
      const input = { chart: ME, partner: { name: '지인', chart: YOU } };
      const report = premiumReport(input, id);
      const blur = gateBlurLines(input, id);
      for (const section of report.sections) {
        const lines = blur[section.no];
        expect(lines.length).toBeGreaterThanOrEqual(2);
        const real = [...section.paragraphs, ...section.bullets].join(' ');
        for (const line of lines) {
          // 블러 한 줄은 실제 본문에서 그대로 가져온 문장이어야 합니다.
          expect(real.includes(line.trim())).toBe(true);
          expect(line).not.toContain('이 자리에');
        }
      }
      // 파트마다 블러 모양이 달라야 합니다(같은 문단 반복 금지).
      expect(new Set(Object.values(blur).map((l) => l.join(' '))).size).toBe(report.sections.length);
    }
  });

  it('카피에 금지어(적중·100%·보장 등)가 없다', () => {
    const texts = [
      ...PREMIUM_PRODUCTS.flatMap((p) => [p.title, p.hook, p.partLabel, ...p.includes, ...p.parts.flatMap((x) => [x.hook, x.title])]),
      ...PREMIUM_NOTICE,
      ...PREVIEW_NOTE.split(' '),
      ...(['newyear', 'wealth', 'love', 'allinone'] as const).flatMap((id) => {
        const r = premiumReport({ chart: ME, partner: { name: '지인', chart: YOU } }, id);
        return [
          r.title,
          r.subtitle,
          r.closing,
          ...r.sections.flatMap((s) => [s.heading, ...s.paragraphs, ...s.bullets]),
        ];
      }),
    ].join(' ');
    for (const banned of BANNED_COPY) {
      expect(texts).not.toContain(banned);
    }
  });
});

describe('v3.1.1 — 실명·자리표시·문구 오류 제거', () => {
  const ROOT = process.cwd();
  function walk(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p, out);
      else if (/\.(ts|tsx)$/.test(name) && !name.endsWith('.test.ts')) out.push(p);
    }
    return out;
  }
  const sources = walk(join(ROOT, 'src')).map((p) => ({ p, text: readFileSync(p, 'utf8') }));

  it('앱 UI 소스에 운영자 실명이 남아 있지 않다 (법적 고지는 public/*.html에서만)', () => {
    const names = ['김' + '나윤'];
    for (const { p, text } of sources) {
      for (const n of names) expect(`${p}:${text.includes(n)}`).toBe(`${p}:false`);
    }
    expect(PREVIEW_LABEL).not.toMatch(/김|나윤/);
    expect(PREVIEW_NOTE).not.toMatch(/김|나윤/);
  });

  it('금지 문구(자리표시·날의 해·결을가진·1파트)가 소스에 없다', () => {
    const forbidden = ['이 자리에', '날의 해', '결을' + '가진', '1파트'];
    for (const { p, text } of sources) {
      for (const f of forbidden) expect(`${p}:${text.includes(f)}`).toBe(`${p}:false`);
    }
  });

  it('연간 테마는 언제나 자연스러운 "…해"로 만든다', () => {
    for (const y of [2026, 2027, 2028]) {
      const yf = yearFortune(ME, y);
      // v3.1.2: 관형형(…하는)에는 '의'를 붙이지 않습니다 — '…하는의 해' 금지.
      expect(yf.theme.endsWith('해')).toBe(true);
      expect(yf.theme).not.toContain('날');
      expect(yf.theme).not.toContain('하는의');
      expect(yf.theme).not.toContain('의의');
    }
    const r = premiumReport({ chart: ME }, 'wealth');
    expect(r.sections.flatMap((s) => s.paragraphs).join(' ')).not.toContain('날의 해');
  });
});

describe('v3.1 — 2027 신년 리포트', () => {
  it('월건이 만세력 규칙과 맞는다 (2027년 2월 = 임인)', () => {
    const months = monthlyOutlook(ME, 2027);
    expect(months).toHaveLength(12);
    expect(months[1].pillar.korean).toBe('임인');
    expect(months[1].pillar.hanja).toBe('壬寅');
  });

  it('열두 달 점수는 0~100 안에 있고 같은 입력이면 같은 값이다', () => {
    const a = monthlyOutlook(ME, 2027);
    const b = monthlyOutlook(ME, 2027);
    expect(a).toEqual(b);
    for (const m of a) {
      expect(m.score).toBeGreaterThanOrEqual(0);
      expect(m.score).toBeLessThanOrEqual(100);
      expect(m.headline.length).toBeGreaterThan(2);
      expect(m.advice.length).toBeGreaterThan(4);
    }
    expect(new Set(a.map((m) => m.score)).size).toBeGreaterThan(3);
  });

  it('12개월 문장이 서로 다르고 "오늘"이 남아 있지 않다', () => {
    const months = monthlyOutlook(ME, 2027);
    expect(months.some((m) => /오늘/.test(m.advice + m.plan))).toBe(false);
    // 같은 마무리 문장이 3회를 넘지 않아야 합니다.
    const tails = months.map((m) => m.advice.split('. ').slice(-1)[0]);
    const counts = new Map<string, number>();
    for (const t of tails) counts.set(t, (counts.get(t) ?? 0) + 1);
    for (const [, n] of counts) expect(n).toBeLessThanOrEqual(3);
    const advice = months.map((m) => m.advice);
    expect(new Set(advice).size).toBeGreaterThanOrEqual(10);
  });

  it('리포트에 12개월 목록·좋은 달 3·조심할 달 2가 들어 있고 목록이 계산과 같다', () => {
    const r = premiumReport({ chart: ME }, 'newyear');
    const map = r.sections.find((s) => s.heading === '열두 달 지도')!;
    expect(map.bullets).toHaveLength(12);
    expect(map.bullets[0]).toMatch(/^1월/);
    expect(map.bullets[11]).toMatch(/^12월/);
    const pick = r.sections.find((s) => s.heading.startsWith('좋은 달'))!;
    expect(pick.bullets).toHaveLength(5);

    // 화면 문장의 기준(상위 3·하위 2)과 목록이 같은 함수에서 나온다.
    const best = bestMonths(monthlyOutlook(ME, 2027), 3).sort((a, b) => a.month - b.month);
    const caution = cautionMonths(monthlyOutlook(ME, 2027), 2).sort((a, b) => a.month - b.month);
    for (const m of best) expect(pick.bullets.some((b) => b.startsWith(`${m.label} (`))).toBe(true);
    for (const m of caution) expect(pick.bullets.some((b) => b.startsWith(`${m.label} (`))).toBe(true);
    expect(pick.paragraphs[0]).toContain(best.map((m) => m.label).join(' · '));
    expect(pick.paragraphs[1]).toContain(caution.map((m) => m.label).join(' · '));
    expect(r.closing).toContain('2027');
  });

  it('신년 리포트는 기준 연도를 바꾸면 그 해로 계산한다', () => {
    const r = premiumReport({ chart: ME, year: 2028 }, 'newyear');
    expect(r.title).toBe('2028 신년 대운 리포트');
    expect(r.subtitle).toContain('2028');
  });
});

describe('v3.1 — 재물·직업 딥 리포트', () => {
  it('돈의 그릇 지수는 0~100이고 이름이 정해져 있다', () => {
    const v = wealthVessel(ME);
    expect(v.earn).toBeGreaterThanOrEqual(0);
    expect(v.earn).toBeLessThanOrEqual(100);
    expect(v.keep).toBeGreaterThanOrEqual(0);
    expect(v.share).toBeLessThanOrEqual(100);
    expect(['모으는 그릇', '만들어 버는 그릇', '나눠 쓰는 그릇', '쌓아 올리는 그릇']).toContain(v.name);
  });

  it('3파트 목차와 본문이 일치한다 (02 새는 구멍 · 03 일과 3년 로드맵)', () => {
    const r = premiumReport({ chart: ME }, 'wealth');
    expect(r.sections).toHaveLength(3);
    expect(r.sections.map((s) => s.heading)).toEqual(['내 돈의 그릇', '새는 구멍', '일과 3년 로드맵']);

    const leak = r.sections[1];
    expect(leak.badge).toBe('02파트 · 4문단');
    expect(leak.paragraphs).toHaveLength(4);
    // '잘 맞는 일'은 02가 아니라 03에 있어야 합니다.
    expect(leak.paragraphs.join(' ')).not.toContain('잘 맞는 일');
    const plan = r.sections[2];
    expect(plan.badge).toBe('03파트 · 3줄');
    expect(plan.bullets).toHaveLength(3);
    expect(plan.bullets[0]).toContain('잘 맞는 일');
    expect(plan.bullets[1]).toContain('3년 시기');
    expect(plan.bullets[2]).toContain('지금 할 일');
    expect(plan.bullets[1]).toContain(`${new Date().getFullYear()}년`);
  });

  it('재물 03 첫 문단이 같은 말을 두 번 하지 않는다', () => {
    const r = premiumReport({ chart: ME }, 'wealth');
    const intro = r.sections[2].paragraphs[0];
    expect(intro.endsWith('.')).toBe(true);
    expect(intro).not.toMatch(/올해\(.*\)는.*년은/);
  });
});

describe('v3.1 — 연애·궁합 심화 리포트', () => {
  it('혼자 볼 때는 연애 심화 3파트', () => {
    const r = premiumReport({ chart: ME }, 'love');
    expect(r.title).toBe('연애 심화 리포트');
    expect(r.sections).toHaveLength(3);
    expect(r.sections[0].heading).toBe('끌리는 사람과 반복되는 패턴');
  });

  it('두 사람을 넣으면 궁합 심화로 바뀌고 두 이름이 들어간다', () => {
    const r = premiumReport({ chart: ME, partner: { name: '지인', chart: YOU } }, 'love');
    expect(r.title).toBe('연애·궁합 심화 리포트');
    expect(r.subtitle).toContain('테스트');
    expect(r.subtitle).toContain('지인');
    expect(r.sections[0].heading).toBe('두 사람의 기질 지도');
    const result = compatibility(ME, YOU, '테스트', '지인');
    expect(r.subtitle).toContain(String(result.score));
    expect(r.sections[2].bullets).toHaveLength(3);
  });

  it('궁합 01은 무료 요약 문장을 그대로 쓰지 않는다', () => {
    const result = compatibility(ME, YOU, '테스트', '지인');
    const r = premiumReport({ chart: ME, partner: { name: '지인', chart: YOU } }, 'love');
    const text = r.sections[0].paragraphs.join(' ');
    expect(text).not.toContain(result.summary);
    for (const c of result.chemistry) expect(text).not.toContain(c.detail);
    // 02도 01의 문장을 다시 쓰지 않는다.
    expect(r.sections[1].paragraphs.join(' ')).not.toContain(r.sections[0].paragraphs[0]);
  });
});

describe('v3.1 — 인생 총운 올인원', () => {
  it('5파트 구성이고 2027 열두 달이 포함된다', () => {
    const r = premiumReport({ chart: ME }, 'allinone');
    expect(r.sections).toHaveLength(5);
    expect(r.sections.map((s) => s.no)).toEqual(['01', '02', '03', '04', '05']);
    expect(r.sections[4].bullets).toHaveLength(12);
    expect(r.sections[4].bullets[0]).toContain('2027');
    expect(r.sections.map((s) => s.badge)).toEqual([
      '01파트 · 5문단',
      '02파트 · 5문단',
      '03파트 · 4문단',
      '04파트 · 3줄',
      '05파트 · 12개월',
    ]);
  });

  it('같은 명식이면 언제나 같은 리포트가 나온다', () => {
    expect(premiumReport({ chart: ME }, 'allinone')).toEqual(premiumReport({ chart: ME }, 'allinone'));
  });
});

describe('v3.1.1 — 유료 본문은 무료 풀이 문장을 다시 쓰지 않는다', () => {
  const countOf = (s: string) => s.split(/\s+/).map((w) => w.replace(/[.,!?’'"()]/g, '')).filter(Boolean);
  const grams = (words: string[], n = 8) => {
    const out = new Set<string>();
    for (let i = 0; i + n <= words.length; i += 1) out.add(words.slice(i, i + n).join(' '));
    return out;
  };

  const freeTexts: string[] = [
    ...Object.values(DAY_MASTER).flatMap((d) => [d.summary, d.strength, d.shadow, d.relation, d.outside, d.inside, d.note]),
    ...Object.values(GROUP_READING).flatMap((g) => [g.title, g.body, g.money, g.leak, g.work]),
    ...Object.values(LOVE_READING).flatMap((l) => [l.attract, l.pattern, l.care]),
    ...Object.values(TEN_GOD_READING).flatMap((t) => [t.theme, t.advice, t.title]),
    personCard(ME).outside,
    personCard(ME).inside,
    personCard(ME).strength,
    personCard(ME).weakSpot,
    personCard(ME).note,
    moneyCard(ME).style,
    moneyCard(ME).leak,
    moneyCard(ME).work,
    loveCard(ME).attract,
    loveCard(ME).pattern,
    loveCard(ME).care,
    loveCard(ME).rhythm,
    ...yearFortune(ME, 2026).points,
  ];

  const freeGrams = new Set<string>();
  for (const t of freeTexts) for (const g of grams(countOf(t))) freeGrams.add(g);

  it('8어절 이상 겹치는 문장이 없다 (4종 전체 · 궁합/연애 단독 포함)', () => {
    const inputs = [
      { chart: ME },
      { chart: ME, partner: { name: '지인', chart: YOU } },
    ];
    const hits: string[] = [];
    for (const input of inputs) {
      for (const id of ['newyear', 'wealth', 'love', 'allinone'] as PremiumId[]) {
        const r = premiumReport(input, id);
        for (const s of r.sections) {
          for (const p of [...s.paragraphs, ...s.bullets]) {
            for (const g of grams(countOf(p))) if (freeGrams.has(g)) hits.push(`${id}/${s.no}: ${g}`);
          }
        }
      }
    }
    expect(hits).toEqual([]);
  });
});

describe('v3.1 — 일간 10 캐릭터와 미니 테스트 칩', () => {
  it('10개 일간 캐릭터가 모두 있다', () => {
    expect(Object.keys(DAY_CHARACTER)).toHaveLength(10);
    expect(DAY_CHARACTER['갑'].name).toBe('큰나무');
    expect(DAY_CHARACTER['계'].name).toBe('샘물');
    expect(characterHeadline(ME).oneLine.length).toBeGreaterThan(8);
  });

  it('칩 3개(재물그릇·매력·올해의 한 단어)가 결정적으로 나온다', () => {
    const a = characterChips(ME, 2027);
    const b = characterChips(ME, 2027);
    expect(a).toEqual(b);
    expect(a.map((c) => c.key)).toEqual(['wealth', 'charm', 'word']);
    for (const chip of a) {
      expect(chip.label.length).toBeGreaterThan(2);
      expect(chip.value.length).toBeGreaterThan(1);
      expect(chip.note.length).toBeGreaterThan(6);
    }
    expect(a[2].note).toContain('2027');
  });
});

describe('v3.1 — 공유 카드 3종', () => {
  it('규격은 오늘 1080×1920, 캐릭터·궁합 1080×1350', () => {
    expect(SHARE_SIZE.today).toEqual({ width: 1080, height: 1920 });
    expect(SHARE_SIZE.person).toEqual({ width: 1080, height: 1350 });
    expect(SHARE_SIZE.compat).toEqual({ width: 1080, height: 1350 });
    const model = todayCardModel(ME, FORTUNE);
    expect(model.width).toBe(1080);
    expect(model.height).toBe(1920);
    expect(model.kind).toBe('today');
    expect(model.score).toBe(FORTUNE.score);
    expect(model.footer).toBe(SHARE_FOOTER);
  });

  it('생년월일시는 카드에 남지 않는다 (마스킹)', () => {
    expect(maskBirth(base)).toBe('19••.••.•• · 시각 비공개');
    const models = [todayCardModel(ME, FORTUNE), personCardModel(ME)];
    for (const m of models) {
      expect(cardLeaksBirth(m, base)).toBe(false);
      expect(m.meta).toContain('••');
    }
    const result = compatibility(ME, YOU, '테스트', '지인');
    const compat = compatCardModel(
      { name: '테스트', chart: ME },
      { name: '지인', chart: YOU },
      result,
      compatHints(ME, YOU),
    );
    expect(cardLeaksBirth(compat, base)).toBe(false);
    expect(compat.badges).toEqual([ME.dayMaster, YOU.dayMaster]);
  });

  it('이름은 켤 때만 들어가고, 궁합 카드의 상대 이름은 기본으로 가린다', () => {
    expect(personCardModel(ME).name).toBeNull();
    expect(personCardModel(ME, { showName: true }).name).toBe('테스트');

    const result = compatibility(ME, YOU, '테스트', '지인');
    const masked = compatCardModel({ name: '테스트', chart: ME }, { name: '지인', chart: YOU }, result, compatHints(ME, YOU));
    expect(masked.title).toBe(`나 × ${PARTNER_MASK}`);
    const maskedAll = [masked.title, masked.subtitle, ...masked.lines, ...masked.chips].join(' ');
    expect(maskedAll).not.toContain('지인');
    expect(maskedAll).not.toContain('테스트');
    const selfOnly = compatCardModel({ name: '테스트', chart: ME }, { name: '지인', chart: YOU }, result, compatHints(ME, YOU), { showName: true });
    expect(selfOnly.title).toBe(`테스트 × ${PARTNER_MASK}`);
    const both = compatCardModel(
      { name: '테스트', chart: ME },
      { name: '지인', chart: YOU },
      result,
      compatHints(ME, YOU),
      { showName: true, showPartnerName: true },
    );
    expect(both.title).toBe('테스트 × 지인');
  });

  it('카드 하단 문구와 인스타 핸들이 세 카드 모두 같다', () => {
    const result = compatibility(ME, YOU, '테스트', '지인');
    const models = [
      todayCardModel(ME, FORTUNE),
      personCardModel(ME),
      compatCardModel({ name: '테스트', chart: ME }, { name: '지인', chart: YOU }, result, compatHints(ME, YOU)),
    ];
    for (const m of models) {
      expect(m.footer).toBe('해무리 · @haemuri.saju · 같은 사주엔 같은 답');
      expect(m.handle).toBe(SHARE_HANDLE);
    }
    expect(SHARE_HANDLE.startsWith('@')).toBe(true);
  });

  it('궁합 카드에는 판정 단어를 넣지 않는다', () => {
    const result = compatibility(ME, YOU, '테스트', '지인');
    const model = compatCardModel({ name: '테스트', chart: ME }, { name: '지인', chart: YOU }, result, compatHints(ME, YOU));
    const all = [model.title, model.subtitle, ...model.lines, ...model.chips].join(' ');
    for (const tier of ['잘 맞춰 가는 편', '노력이 필요한 편', '결이 다른 편']) expect(all).not.toContain(tier);
  });

  it('파일 이름은 카드 종류와 날짜로 만든다', () => {
    expect(shareFileName('today', new Date('2026-11-30T01:00:00Z'))).toBe('haemuri-today-20261130.png');
    expect(shareFileName('compat', new Date('2026-11-30T01:00:00Z'))).toBe('haemuri-compat-20261130.png');
  });

  it('같은 입력이면 같은 카드가 나온다', () => {
    expect(personCardModel(ME)).toEqual(personCardModel(ME));
    expect(todayCardModel(ME, FORTUNE)).toEqual(todayCardModel(ME, FORTUNE));
  });
});
