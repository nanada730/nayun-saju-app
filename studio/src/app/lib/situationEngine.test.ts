import { describe, expect, it } from 'vitest';
import { ASKS, GROUPS, SITUATIONS, situationsOf } from '../data/situations';
import {
  BANNED_WORDS,
  composeKit,
  estimateSeconds,
  inferGroup,
  lintKit,
  matchSituations,
  toCaption,
} from './situationEngine';

describe('상황 라이브러리', () => {
  it('상황 id는 겹치지 않고, 모든 묶음에 4개 이상 있다', () => {
    const ids = SITUATIONS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const g of GROUPS) {
      expect(situationsOf(g.id).length).toBeGreaterThanOrEqual(4);
    }
    expect(SITUATIONS.length).toBeGreaterThanOrEqual(60);
  });

  it('모든 묶음에 상황 질문이 2개씩 있고, 답마다 문장이 있다', () => {
    for (const g of GROUPS) {
      const asks = ASKS[g.id];
      expect(asks.length).toBeGreaterThanOrEqual(2);
      for (const q of asks) {
        expect(q.options.length).toBeGreaterThanOrEqual(3);
        for (const o of q.options) {
          expect(o.line.trim().length).toBeGreaterThan(5);
          expect(o.line.length).toBeLessThanOrEqual(26);
        }
      }
    }
  });

  it('모든 문구가 비어 있지 않고 금지어가 없다', () => {
    for (const s of SITUATIONS) {
      const all = [s.label, s.target, s.worry, ...s.hooks, s.empathy, ...s.reads, s.signal, s.tip, ...s.titles];
      for (const text of all) {
        expect(text.trim().length).toBeGreaterThan(0);
      }
      for (const word of BANNED_WORDS) {
        expect(all.join(' ').includes(word)).toBe(false);
      }
    }
  });
});

describe('자동 조합', () => {
  it('상황 하나가 6컷·카드 5장·제목 3안으로 조합된다', () => {
    const kit = composeKit({ situationId: 'reunion-01', name: '재회 보살' });
    expect(kit.cuts).toHaveLength(6);
    expect(kit.script).toHaveLength(6);
    expect(kit.captions).toHaveLength(6);
    expect(kit.cards).toHaveLength(5);
    expect(kit.cards[0].kind).toBe('cover');
    expect(kit.cards[4].kind).toBe('cta');
    expect(kit.titles).toHaveLength(3);
    expect(kit.seconds).toBeGreaterThan(8);
    expect(kit.chars).toBeGreaterThan(40);
    expect(kit.hashtags.length).toBeGreaterThanOrEqual(6);
    expect(kit.cuts[0].kind).toBe('hook');
    expect(kit.cuts[5].kind).toBe('cta');
  });

  it('같은 입력은 같은 결과, 다른 변형은 다른 조합', () => {
    const a = composeKit({ situationId: 'work-01', variant: 0 });
    const b = composeKit({ situationId: 'work-01', variant: 0 });
    expect(a.script).toEqual(b.script);
    const c = composeKit({ situationId: 'work-01', variant: 1 });
    const d = composeKit({ situationId: 'work-01', variant: 2 });
    expect(c.script[0]).not.toBe(a.script[0]);
    expect(d.script[5]).not.toBe(a.script[5]);
  });

  it('상황 질문에 답하면 두 번째 컷이 그 문장으로 바뀐다', () => {
    const base = composeKit({ situationId: 'reunion-01' });
    const asked = composeKit({
      situationId: 'reunion-01',
      asks: { since: '석 달 안' },
    });
    expect(asked.script[1]).toBe('석 달쯤 지났어요');
    expect(asked.script[1]).not.toBe(base.script[1]);
    expect(asked.askLines).toHaveLength(1);
  });

  it('말투를 바꾸면 CTA가 바뀐다', () => {
    const bosal = composeKit({ situationId: 'self-01', tone: 'bosal' });
    const doryeong = composeKit({ situationId: 'self-01', tone: 'doryeong' });
    expect(bosal.script[5]).not.toBe(doryeong.script[5]);
    expect(doryeong.voice.rate).toBeGreaterThan(bosal.voice.rate);
  });

  it('카드·게시 문구에 이름과 handle이 들어간다', () => {
    const kit = composeKit({ situationId: 'money-01', name: '돈 보살', handle: '@haemuri.saju' });
    expect(kit.cards[4].title).toBe('돈 보살');
    expect(kit.post).toContain('@haemuri.saju');
    expect(kit.post).toContain('여덟 글자');
  });

  it('자막은 나레이션을 14자 안쪽으로 줄인다', () => {
    const cap = toCaption('일지에 인연의 자리가 있으면 먼저 다가가요');
    expect(cap.length).toBeLessThanOrEqual(14);
    expect('일지에 인연의 자리가 있으면 먼저 다가가요'.startsWith(cap)).toBe(true);
    expect(toCaption('짧아요')).toBe('짧아요');
    expect(toCaption('')).toBe('');
    for (const s of SITUATIONS) {
      const kit = composeKit({ situationId: s.id });
      for (const c of kit.captions) {
        expect(c.length).toBeLessThanOrEqual(14);
      }
    }
  });

  it('예상 길이는 줄이 많을수록 길다', () => {
    expect(estimateSeconds(['짧은 문장'])) .toBeLessThan(4);
    expect(estimateSeconds(['가'.repeat(20), '나'.repeat(20)])).toBeGreaterThan(
      estimateSeconds(['가'.repeat(20)]),
    );
  });
});

describe('발행 전 검수', () => {
  it('66개 상황 전부 검수를 통과한다', () => {
    const failures: string[] = [];
    for (const s of SITUATIONS) {
      const kit = composeKit({ situationId: s.id });
      const lint = lintKit(kit);
      for (const item of lint.items) {
        if (item.level === 'fail') failures.push(`${s.id} · ${item.where} · ${item.note} · ${item.text}`);
      }
      expect(kit.cuts).toHaveLength(6);
    }
    expect(failures).toEqual([]);
  });

  it('나레이션 길이가 20초 분량에 가깝다', () => {
    const kit = composeKit({ situationId: 'breakup-01' });
    expect(kit.seconds).toBeGreaterThan(15);
    expect(kit.seconds).toBeLessThan(45);
  });

  it('금지어가 들어오면 실패로 잡는다', () => {
    const kit = composeKit({ situationId: 'love-01' });
    const bad = { ...kit, script: [...kit.script.slice(0, 5), '이건 무조건 대박이에요'] };
    const lint = lintKit(bad);
    expect(lint.ok).toBe(false);
    expect(lint.items.some((i) => i.note.includes('무조건'))).toBe(true);
  });
});

describe('자유 입력 → 상황 찾기', () => {
  it('재회 이야기를 넣으면 재회 상황이 나온다', () => {
    const m = matchSituations('요즘 재회하고 싶은데 연락을 못 하겠어요');
    expect(m.length).toBeGreaterThan(0);
    expect(m[0].situationId.startsWith('reunion')).toBe(true);
  });

  it('직장 이야기를 넣으면 직장 상황이 나온다', () => {
    const m = matchSituations('회사에서 이직할까 고민이에요');
    expect(m.some((x) => x.situationId.startsWith('work'))).toBe(true);
  });

  it('묶음 추정', () => {
    expect(inferGroup('시댁과의 거리 때문에 힘들어요')).toBe('marriage');
    expect(inferGroup('2027년 신년운세 보고 싶어요')).toBe('newyear');
    expect(inferGroup('그냥 심심해요')).toBeNull();
  });

  it('추천은 3개까지만, 점수가 0이면 없다', () => {
    expect(matchSituations('재회 연락', 3).length).toBeLessThanOrEqual(3);
    expect(matchSituations('가나다라')).toEqual([]);
  });
});
