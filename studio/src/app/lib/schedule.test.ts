import { describe, expect, it } from 'vitest';
import { situationOf } from '../data/situations';
import { planWeek, planWeekFromToday } from './schedule';

describe('7일 자동 편성', () => {
  it('7일치를 만들고 날짜가 하루씩 이어진다', () => {
    const plan = planWeek('2026-12-01');
    expect(plan).toHaveLength(7);
    expect(plan[0].date).toBe('2026-12-01');
    expect(plan[6].date).toBe('2026-12-07');
    expect(plan[0].weekday).toBe('화');
    for (const day of plan) {
      expect(situationOf(day.situationId).id).toBe(day.situationId);
      expect(day.reason.length).toBeGreaterThan(4);
    }
  });

  it('같은 날짜면 같은 편성, 다른 주면 다른 편성', () => {
    const a = planWeek('2026-12-01').map((d) => d.situationId);
    const b = planWeek('2026-12-01').map((d) => d.situationId);
    const c = planWeek('2026-12-08').map((d) => d.situationId);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('한 주에 같은 상황을 두 번 넣지 않는다', () => {
    const ids = planWeekFromToday(new Date('2026-12-01T09:00:00')).map((d) => d.situationId);
    expect(new Set(ids).size).toBe(7);
  });

  it('12월 편성에는 2027 신년 콘텐츠가 들어간다', () => {
    const plan = planWeek('2026-12-01');
    expect(plan.some((d) => d.group === 'newyear')).toBe(true);
    expect(plan.some((d) => d.reason.includes('신년'))).toBe(true);
  });

  it('잘못된 날짜는 빈 배열', () => {
    expect(planWeek('2026-13-40')).toEqual([]);
  });
});
