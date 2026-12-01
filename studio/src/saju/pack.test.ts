import { describe, expect, it } from 'vitest';
import { CONTENT_CATEGORIES as CATEGORIES, PACKS as TOPICS, packsOfCategory as topicsOf } from '../lib/catalog';
import { BANNED } from './text-rules';

describe('팩 프리셋 20주제', () => {
  it('5개 카테고리 × 4주제 = 20주제', () => {
    expect(CATEGORIES).toHaveLength(5);
    expect(TOPICS).toHaveLength(20);
    for (const c of CATEGORIES) expect(topicsOf(c.id).length).toBeGreaterThanOrEqual(4);
  });

  it('id는 유일하고 카테고리 접두사와 맞는다', () => {
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(20);
    const prefix: Record<string, string> = { love: 'LOVE', family: 'FAM', work: 'WORK', money: 'MONEY', newyear: 'YEAR' };
    for (const t of TOPICS) expect(t.id.startsWith(prefix[t.categoryId])).toBe(true);
  });

  it('모든 주제에 훅·컷3·CTA·카드5장·스레드·댓글 질문이 있다', () => {
    for (const t of TOPICS) {
      expect(t.reels.hook.length, t.id).toBeGreaterThan(0);
      expect(t.reels.cut1.length, t.id).toBeGreaterThan(0);
      expect(t.reels.cut2.length, t.id).toBeGreaterThan(0);
      expect(t.reels.cut3.length, t.id).toBeGreaterThan(0);
      expect(t.reels.cta.length, t.id).toBeGreaterThan(0);
      expect(t.cards, t.id).toHaveLength(5);
      expect(t.cards[0].body.length, t.id).toBeGreaterThan(0);
      expect(t.thread.length, t.id).toBeGreaterThan(250);
      expect(t.question.length, t.id).toBeGreaterThan(10);
      expect(t.keywords.length, t.id).toBeGreaterThan(0);
    }
  });

  it('팩 문구에 금지어가 0건', () => {
    const all = JSON.stringify(TOPICS);
    for (const w of BANNED) expect(all.includes(w), w).toBe(false);
  });

  it('릴스 나레이션은 TTS 규칙(괄호·화살표·별표 없음)을 지킨다', () => {
    for (const t of TOPICS) {
      const lines = [...t.reels.hook, ...t.reels.cut1, ...t.reels.cut2, ...t.reels.cut3, ...t.reels.cta];
      for (const line of lines) {
        expect(/[()[\]{}<>/*_~→←·:;"']/.test(line), `${t.id}: ${line}`).toBe(false);
        expect([...line.replace(/\s/g, '')].length, `${t.id} 한 줄 길이: ${line}`).toBeLessThanOrEqual(40);
      }
    }
  });
});
