/**
 * fonts.ts — 릴스·카드뉴스 렌더링에 쓰는 폰트 로더.
 * public/fonts의 해무리 폰트(나눔명조 · Pretendard · 나눔펜)를 쓰고, 없으면 시스템 폰트로 내려갑니다.
 */
export const SERIF = 'HaemuriSerif';
export const SANS = 'HaemuriSans';
export const PEN = 'HaemuriPen';

export const FALLBACK_SERIF = '"Nanum Myeongjo", "Apple SD Gothic Neo", serif';
export const FALLBACK_SANS = 'Pretendard, "Apple SD Gothic Neo", system-ui, sans-serif';

let pending: Promise<void> | null = null;
let penPending: Promise<boolean> | null = null;

async function loadFace(family: string, url: string, weight: string): Promise<boolean> {
  try {
    const face = new FontFace(family, `url(${url})`, { weight, display: 'swap' });
    await face.load();
    document.fonts.add(face);
    return true;
  } catch {
    return false;
  }
}

export function ensureFonts(): Promise<void> {
  if (pending) return pending;
  pending = (async () => {
    if (typeof document === 'undefined' || !('fonts' in document)) return;
    await Promise.all([
      loadFace(SERIF, '/fonts/NanumMyeongjo-Regular.woff2', '400'),
      loadFace(SERIF, '/fonts/NanumMyeongjo-Bold.woff2', '700'),
      loadFace(SANS, '/fonts/PretendardVariable.woff2', '100 900'),
    ]);
    try {
      await document.fonts.ready;
    } catch {
      /* noop */
    }
  })();
  return pending;
}

/** 손글씨 폰트는 쓸 때만 받아 옵니다 (459KB). */
export function ensurePenFont(): Promise<boolean> {
  if (penPending) return penPending;
  if (typeof document === 'undefined' || !('fonts' in document)) {
    penPending = Promise.resolve(false);
    return penPending;
  }
  penPending = loadFace(PEN, '/fonts/NanumPenScript.woff2', '400').then(async (ok) => {
    try {
      await document.fonts.ready;
    } catch {
      /* noop */
    }
    return ok;
  });
  return penPending;
}

export function serifStack(available: boolean): string {
  return available ? `${SERIF}, ${FALLBACK_SERIF}` : FALLBACK_SERIF;
}

export function sansStack(available: boolean): string {
  return available ? `${SANS}, ${FALLBACK_SANS}` : FALLBACK_SANS;
}
