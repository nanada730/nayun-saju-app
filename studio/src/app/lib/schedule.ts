/**
 * schedule.ts — 「이번 주 자동 편성」.
 *
 * 요일과 계절에 맞춰 7일치 상황을 자동으로 배치합니다.
 * (12월이면 2027 신년, 월요일은 직장, 주말은 관계·마음 쪽으로 기웁니다)
 * 같은 날짜로 다시 부르면 같은 편성이 나옵니다.
 */
import { SITUATIONS, situationOf, type GroupId, type Situation } from '../data/situations';

export type PlanDay = {
  /** YYYY-MM-DD */
  date: string;
  /** 월 화 수 목 금 토 일 */
  weekday: string;
  situationId: string;
  label: string;
  group: GroupId;
  reason: string;
  hook: string;
};

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];

const SEASON_GROUPS: Record<number, { group: GroupId; reason: string }> = {
  0: { group: 'newyear', reason: '1월엔 신년·계절 콘텐츠가 가장 잘 봐요' },
  1: { group: 'newyear', reason: '2월엔 신년 흐름과 계절 이야기가 잘 붙어요' },
  3: { group: 'self', reason: '3월엔 시작과 마음 정리 콘텐츠가 잘 봐요' },
  5: { group: 'love', reason: '5월엔 연애·만남 콘텐츠 반응이 커요' },
  6: { group: 'money', reason: '6월엔 생활비·재물 이야기가 많이 봐요' },
  8: { group: 'family', reason: '9월엔 가족·명절 콘텐츠가 미리 붙어요' },
  11: { group: 'newyear', reason: '12월엔 2027 신년 콘텐츠 반응이 커요' },
};

const WEEKDAY_GROUPS: Record<number, { group: GroupId; reason: string }> = {
  0: { group: 'self', reason: '일요일 저녁엔 마음·회복 콘텐츠가 잘 봐요' },
  1: { group: 'work', reason: '월요일은 직장·이직 고민이 몰려요' },
  2: { group: 'money', reason: '화요일엔 돈·생활 이야기가 잘 붙어요' },
  3: { group: 'relation', reason: '수요일엔 사람 사이 이야기가 잘 봐요' },
  4: { group: 'work', reason: '목요일엔 커리어 고민이 다시 올라와요' },
  5: { group: 'love', reason: '금요일엔 연애·약속 콘텐츠가 잘 봐요' },
  6: { group: 'reunion', reason: '토요일 밤엔 재회·그리움 콘텐츠가 잘 봐요' },
};

function addDays(base: Date, n: number): Date {
  const d = new Date(base.getTime());
  d.setDate(d.getDate() + n);
  return d;
}

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** 그날 가장 잘 맞는 상황 후보 — 배지·묶음·최근 사용 여부로 점수를 냅니다. */
function scoreOf(
  s: Situation,
  group: GroupId,
  used: Set<string>,
  dayIndex: number,
  seed: number,
): number {
  let score = 0;
  if (s.group === group) score += 8;
  if (s.badge === 'BEST') score += 2;
  if (s.badge === 'HOT') score += 1;
  if (s.badge === 'NEW') score += 1;
  if (used.has(s.id)) score -= 12;
  // 같은 상황이 매번 1번으로만 나오지 않게 주(seed)와 요일로 한 번 더 흔듭니다.
  // (seed를 그냥 더하면 모든 후보가 같이 밀려 순서가 그대로라, 글자 코드와 섞습니다)
  const jitter =
    (s.id.charCodeAt(s.id.length - 1) * 31 + s.id.charCodeAt(0) * 17 + seed * 37 + dayIndex) % 97;
  score += jitter / 100;
  return score;
}

/**
 * startDate부터 7일 편성.
 * @param start 기준 날짜 (YYYY-MM-DD)
 */
export function planWeek(start: string, days = 7): PlanDay[] {
  const base = new Date(`${start}T00:00:00`);
  if (Number.isNaN(base.getTime())) return [];
  const seed = Math.floor(base.getTime() / 86_400_000);
  const used = new Set<string>();
  const out: PlanDay[] = [];

  for (let i = 0; i < days; i += 1) {
    const date = addDays(base, i);
    const wd = date.getDay();
    const month = date.getMonth();
    const season = SEASON_GROUPS[month];
    const weekday = WEEKDAY_GROUPS[wd];
    // 계절 테마는 주 2회, 나머지는 요일 테마를 따릅니다.
    const pickSeason = !!season && (i === 1 || i === 4);
    const theme = pickSeason ? season : weekday;
    const reason = theme.reason;

    const ranked = [...SITUATIONS].sort(
      (a, b) => scoreOf(b, theme.group, used, i, seed) - scoreOf(a, theme.group, used, i, seed),
    );
    const chosen = ranked[0];
    used.add(chosen.id);

    out.push({
      date: iso(date),
      weekday: WEEKDAY[wd],
      situationId: chosen.id,
      label: chosen.label,
      group: chosen.group,
      reason,
      hook: chosen.hooks[0],
    });
  }
  return out;
}

export function planWeekFromToday(now = new Date(), days = 7): PlanDay[] {
  return planWeek(iso(now), days);
}

/** 편성 한 줄을 사람이 읽는 문장으로 */
export function planLine(day: PlanDay): string {
  return `${day.date} (${day.weekday}) · ${situationOf(day.situationId).label} — ${day.reason}`;
}
