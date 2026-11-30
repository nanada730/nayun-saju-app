/**
 * v3.1 회귀 테스트 — 수익화 상품 구조·잠금 티저 규칙·심화 리포트 정확도·공유 카드 마스킹.
 */
import { describe, expect, it } from 'vitest';
import { computeChart, computeDailyFortune, type BirthInput } from './engine';
import { compatibility } from './forecast';
import { compatHints } from './voice';
import {
  BANNED_COPY,
  PREMIUM_NOTICE,
  PREMIUM_PRODUCTS,
  blurPreviewLines,
  bestMonths,
  cautionMonths,
  monthlyOutlook,
  premiumById,
  premiumReport,
  wealthVessel,
} from './premium';
import { DAY_CHARACTER, characterChips, characterHeadline } from './character';
import {
  SHARE_FOOTER,
  SHARE_SIZE,
  cardLeaksBirth,
  compatCardModel,
  maskBirth,
  personCardModel,
  shareFileName,
  todayCardModel,
} from './shareCard';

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
      }
    }
  });

  it('결제 전 고지에 청약철회·참고용·인앱결제 안내가 들어 있다', () => {
    const all = PREMIUM_NOTICE.join(' ');
    expect(all).toContain('청약철회');
    expect(all).toContain('참고');
    expect(all).toContain('인앱결제');
    expect(all).toContain('결제가 이뤄지지 않아요');
  });

  it('블러 미리보기는 실제 리포트 문장이 아니라 장식용 자리표시자다', () => {
    const report = premiumReport({ chart: ME }, 'wealth');
    const real = report.sections.flatMap((s) => s.paragraphs).join(' ');
    for (const p of PREMIUM_PRODUCTS) {
      for (const part of p.parts) {
        const lines = blurPreviewLines(part);
        expect(lines.length).toBeGreaterThanOrEqual(2);
        for (const line of lines) {
          expect(real.includes(line)).toBe(false);
        }
      }
    }
  });

  it('카피에 금지어(적중·100%·보장 등)가 없다', () => {
    const texts = [
      ...PREMIUM_PRODUCTS.flatMap((p) => [p.title, p.hook, p.partLabel, ...p.includes, ...p.parts.map((x) => x.hook)]),
      ...PREMIUM_NOTICE,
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

  it('리포트에 12개월 목록·좋은 달 3·조심할 달 2가 들어 있다', () => {
    const r = premiumReport({ chart: ME }, 'newyear');
    const map = r.sections.find((s) => s.heading === '열두 달 지도')!;
    expect(map.bullets).toHaveLength(12);
    expect(map.bullets[0]).toMatch(/^1월/);
    expect(map.bullets[11]).toMatch(/^12월/);
    const pick = r.sections.find((s) => s.heading.startsWith('좋은 달'))!;
    expect(pick.bullets).toHaveLength(5);
    const best = bestMonths(monthlyOutlook(ME, 2027), 3);
    const worst = cautionMonths(monthlyOutlook(ME, 2027), 2);
    expect(best[0].score).toBeGreaterThanOrEqual(best[2].score);
    expect(worst[0].score).toBeLessThanOrEqual(worst[1].score);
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

  it('3파트에 그릇·새는 구멍·3년 로드맵이 있다', () => {
    const r = premiumReport({ chart: ME }, 'wealth');
    expect(r.sections).toHaveLength(3);
    expect(r.sections.map((s) => s.heading)).toEqual(['내 돈의 그릇', '새는 구멍', '일과 3년 로드맵']);
    expect(r.sections[2].bullets).toHaveLength(3);
    expect(r.sections[2].bullets[0]).toContain(`${new Date().getFullYear()}년`);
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
});

describe('v3.1 — 인생 총운 올인원', () => {
  it('5파트 구성이고 2027 열두 달이 포함된다', () => {
    const r = premiumReport({ chart: ME }, 'allinone');
    expect(r.sections).toHaveLength(5);
    expect(r.sections.map((s) => s.no)).toEqual(['01', '02', '03', '04', '05']);
    expect(r.sections[4].bullets).toHaveLength(12);
    expect(r.sections[4].bullets[0]).toContain('2027');
  });

  it('같은 명식이면 언제나 같은 리포트가 나온다', () => {
    expect(premiumReport({ chart: ME }, 'allinone')).toEqual(premiumReport({ chart: ME }, 'allinone'));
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
    const models = [
      todayCardModel(ME, FORTUNE),
      personCardModel(ME),
    ];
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

  it('이름은 켤 때만 들어간다', () => {
    expect(personCardModel(ME).name).toBeNull();
    expect(personCardModel(ME, { showName: true }).name).toBe('테스트');
  });

  it('하단 문구는 세 카드 모두 같다', () => {
    const result = compatibility(ME, YOU, '테스트', '지인');
    const models = [
      todayCardModel(ME, FORTUNE),
      personCardModel(ME),
      compatCardModel({ name: '테스트', chart: ME }, { name: '지인', chart: YOU }, result, compatHints(ME, YOU)),
    ];
    for (const m of models) expect(m.footer).toBe('달빛사주 · 같은 사주엔 같은 답 · 광고 없음');
  });

  it('파일 이름은 카드 종류와 날짜로 만든다', () => {
    expect(shareFileName('today', new Date('2026-11-30T01:00:00Z'))).toBe('dalbit-today-20261130.png');
    expect(shareFileName('compat', new Date('2026-11-30T01:00:00Z'))).toBe('dalbit-compat-20261130.png');
  });

  it('같은 입력이면 같은 카드가 나온다', () => {
    expect(personCardModel(ME)).toEqual(personCardModel(ME));
    expect(todayCardModel(ME, FORTUNE)).toEqual(todayCardModel(ME, FORTUNE));
  });
});
