/** main.tsx — 사주의점 Seller 앱 진입점. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { asset } from '../lib/base';
import App from './App';
import { StoreProvider } from './store';
import './app.css';

async function loadFonts() {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const faces: [string, string, string][] = [
    ['SellerSans', asset('fonts/PretendardVariable.woff2'), '100 900'],
    ['SellerSerif', asset('fonts/NanumMyeongjo-Regular.woff2'), '400'],
    ['SellerSerif', asset('fonts/NanumMyeongjo-Bold.woff2'), '700'],
  ];
  await Promise.all(
    faces.map(async ([family, url, weight]) => {
      try {
        const face = new FontFace(family, `url(${url})`, { weight, display: 'swap' });
        await face.load();
        document.fonts.add(face);
      } catch {
        /* 폰트가 없으면 시스템 폰트로 그립니다. */
      }
    }),
  );
}

const container = document.getElementById('root');
if (!container) throw new Error('#root를 찾지 못했습니다.');

void loadFonts();

createRoot(container).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
);
