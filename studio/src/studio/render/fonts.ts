/** 폰트 — 나눔명조(제목·브랜드)와 프리텐다드(본문)를 앱 시작 때 미리 불러옵니다. */
import { asset } from '../../lib/base';
export const SERIF = 'HaemuriSerif';
export const SANS = 'HaemuriSans';

let ready: Promise<void> | null = null;

async function loadOne(family: string, url: string, weight: string) {
  try {
    const face = new FontFace(family, `url(${url})`, { weight, display: 'swap' });
    await face.load();
    (document.fonts as unknown as { add: (f: FontFace) => void }).add(face);
  } catch {
    // 폰트가 없어도 시스템 폰트로 그립니다
  }
}

export function loadFonts(): Promise<void> {
  if (ready) return ready;
  ready = (async () => {
    await Promise.all([
      loadOne(SERIF, asset('/fonts/NanumMyeongjo-Regular.woff2'), '400'),
      loadOne(SERIF, asset('/fonts/NanumMyeongjo-Bold.woff2'), '700'),
      loadOne(SANS, asset('/fonts/PretendardVariable.woff2'), '100 900'),
    ]);
    await document.fonts.ready;
  })();
  return ready;
}
