/**
 * fonts.ts — 릴스·카드뉴스 렌더링에 쓰는 폰트 로더.
 * public/fonts의 해무리 폰트(나눔명조 · Pretendard)를 쓰고, 없으면 시스템 폰트로 내려갑니다.
 */
import { asset } from './base';

export const SERIF = 'HaemuriSerif';
export const SANS = 'HaemuriSans';

export const FALLBACK_SERIF = '"Nanum Myeongjo", "Apple SD Gothic Neo", serif';
export const FALLBACK_SANS = 'Pretendard, "Apple SD Gothic Neo", system-ui, sans-serif';

let pending: Promise<void> | null = null;

async function loadFace(family: string, url: string, weight: string): Promise<void> {
  try {
    const face = new FontFace(family, `url(${url})`, { weight, display: 'swap' });
    await face.load();
    document.fonts.add(face);
  } catch {
    /* 폰트가 없으면 대체 폰트로 그립니다. */
  }
}

export function ensureFonts(): Promise<void> {
  if (pending) return pending;
  pending = (async () => {
    if (typeof document === 'undefined' || !('fonts' in document)) return;
    await Promise.all([
      loadFace(SERIF, asset('/fonts/NanumMyeongjo-Regular.woff2'), '400'),
      loadFace(SERIF, asset('/fonts/NanumMyeongjo-Bold.woff2'), '700'),
      loadFace(SANS, asset('/fonts/PretendardVariable.woff2'), '100 900'),
    ]);
    try {
      await document.fonts.ready;
    } catch {
      /* noop */
    }
  })();
  return pending;
}

export function serifStack(available: boolean): string {
  return available ? `${SERIF}, ${FALLBACK_SERIF}` : FALLBACK_SERIF;
}

export function sansStack(available: boolean): string {
  return available ? `${SANS}, ${FALLBACK_SANS}` : FALLBACK_SANS;
}
