/**
 * 출시 알림(오픈 특가) 대기자 신청 — 이 기기에만 저장합니다.
 *
 * 서버가 없으므로 실제 알림은 보내지 않습니다. 화면에서도 그 사실을 숨기지 않고,
 * 정식 출시 소식은 인스타 @haemuri.saju에서 가장 먼저 알려 드린다고 안내합니다.
 */
export type WaitlistProduct = 'newyear' | 'wealth' | 'love' | 'allinone' | 'all';

export interface WaitlistEntry {
  product: WaitlistProduct;
  nickname: string;
  at: number;
}

const KEY = 'haemuri.waitlist.v1';

function safeGet(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function loadWaitlist(): WaitlistEntry[] {
  const raw = safeGet();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is WaitlistEntry =>
        !!e && typeof e.at === 'number' && typeof e.product === 'string' && typeof e.nickname === 'string',
    );
  } catch {
    return [];
  }
}

export function saveWaitlistEntry(entry: WaitlistEntry): WaitlistEntry[] {
  const list = loadWaitlist().filter((e) => !(e.product === entry.product && e.nickname === entry.nickname));
  const next = [...list, entry].slice(-20);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* 저장 공간이 막혀도 화면은 완료 상태를 보여 줍니다. */
  }
  return next;
}

export function hasWaitlist(product: WaitlistProduct): boolean {
  return loadWaitlist().some((e) => e.product === product || e.product === 'all');
}

export const WAITLIST_PRODUCT_LABEL: Record<WaitlistProduct, string> = {
  newyear: '2027 신년 대운 리포트',
  wealth: '재물·직업 딥 리포트',
  love: '연애·궁합 심화 리포트',
  allinone: '인생 총운 올인원 3종',
  all: '전체 리포트',
};
