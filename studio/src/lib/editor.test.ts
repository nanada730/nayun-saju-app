/**
 * editor.test.ts — 릴스 편집 상태(대문글·자막·컷별 표정·CTA)의 기본값과 저장 정규화.
 */
import { describe, expect, it } from 'vitest';
import {
  CTA_TEMPLATES,
  DEFAULT_EDIT,
  clampCard,
  ctaLine,
  defaultExpressions,
  fitExpressions,
  hookOf,
  linesWithCta,
  normalizeEdit,
  setCutExpression,
} from './editor';

describe('defaultExpressions', () => {
  it('첫 컷은 강조, 마지막은 행복', () => {
    const list = defaultExpressions(5);
    expect(list[0]).toBe('emphasis');
    expect(list[4]).toBe('happy');
    expect(list).toHaveLength(5);
    expect(defaultExpressions(1)).toEqual(['emphasis']);
  });
});

describe('fitExpressions', () => {
  it('컷 수에 맞춰 늘리고 줄인다', () => {
    const fitted = fitExpressions(['frown', 'smile'], 4);
    expect(fitted.slice(0, 2)).toEqual(['frown', 'smile']);
    expect(fitted).toHaveLength(4);
    expect(fitted[3]).toBe('happy');
    expect(fitExpressions(['frown', 'smile', 'happy'], 2)).toEqual(['frown', 'smile']);
  });
});

describe('ctaLine / linesWithCta', () => {
  it('템플릿과 키워드로 CTA 문장을 만든다', () => {
    expect(ctaLine({ enabled: true, keyword: '복권', templateId: 'link' })).toBe("댓글에 '복권' 남기면 링크 보내드려요");
    expect(CTA_TEMPLATES.map((t) => t.build('운세')).every((line) => line.includes('운세'))).toBe(true);
  });

  it('마지막 컷에 CTA를 붙이고 중복은 만들지 않는다', () => {
    const lines = ['첫 대사', '둘째 대사'];
    const withCta = linesWithCta(lines, DEFAULT_EDIT);
    expect(withCta).toHaveLength(3);
    expect(withCta[2]).toContain('복권');
    expect(linesWithCta(withCta, DEFAULT_EDIT)).toHaveLength(3);
  });

  it('CTA를 끄면 그대로 둔다', () => {
    const edit = { ...DEFAULT_EDIT, cta: { ...DEFAULT_EDIT.cta, enabled: false } };
    expect(linesWithCta(['한 줄'], edit)).toEqual(['한 줄']);
  });
});

describe('hookOf', () => {
  it('직접 쓴 대문글이 먼저, 없으면 컨셉 제목', () => {
    expect(hookOf({ ...DEFAULT_EDIT, hookText: '내가 쓴 훅' }, '컨셉')).toBe('내가 쓴 훅');
    expect(hookOf({ ...DEFAULT_EDIT, hookText: '  ' }, '컨셉')).toBe('컨셉');
    expect(hookOf({ ...DEFAULT_EDIT, hookText: '' }, '')).toBe('오늘의 사주 한 컷');
  });
});

describe('normalizeEdit', () => {
  it('깨진 저장값도 안전한 기본값으로 돌려놓는다', () => {
    const edit = normalizeEdit({
      hookText: 'x'.repeat(500),
      hook: { x: 9, y: -3, size: 4000, font: 'nope', skin: 'nope' },
      cutExpressions: ['smile', 'bogus'],
      cta: { enabled: 'yes', keyword: 42, templateId: 'nope' },
      scene: 'moon',
      motion: 'fast',
      mouthOffset: 4,
    });
    expect(edit.hookText).toHaveLength(120);
    expect(edit.hook.x).toBe(1);
    expect(edit.hook.y).toBe(0);
    expect(edit.hook.size).toBe(170);
    expect(edit.hook.font).toBe(DEFAULT_EDIT.hook.font);
    expect(edit.cutExpressions).toEqual(['smile', 'neutral']);
    expect(edit.cta.enabled).toBe(true);
    expect(edit.cta.keyword).toBe(DEFAULT_EDIT.cta.keyword);
    expect(edit.scene).toBe(DEFAULT_EDIT.scene);
    expect(edit.motion).toBe(DEFAULT_EDIT.motion);
    expect(edit.mouthOffset).toBe(0.08);
  });

  it('빈 값은 기본 편집 상태', () => {
    expect(normalizeEdit(null)).toEqual(DEFAULT_EDIT);
  });
});

describe('clampCard / setCutExpression', () => {
  it('글자 덩어리가 화면 밖으로 나가지 않는다', () => {
    const card = clampCard({ ...DEFAULT_EDIT.hook, x: -1, y: 2 });
    expect(card.x).toBe(0.04);
    expect(card.y).toBe(0.97);
  });

  it('컷 표정을 하나만 바꾼다', () => {
    const edit = setCutExpression({ ...DEFAULT_EDIT, cutExpressions: ['neutral', 'neutral'] }, 1, 'frown');
    expect(edit.cutExpressions).toEqual(['neutral', 'frown']);
  });
});
