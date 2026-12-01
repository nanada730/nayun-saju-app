import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// 배포 위치에 따라 base를 바꿉니다.
//   기본(Cloudflare Workers 루트 /):                    npm run build
//   GitHub Pages 서브패스(/nayun-saju-app/):            PAGES_BASE=/nayun-saju-app/ npm run build
const base = process.env.PAGES_BASE ?? '/';

export default defineConfig({
  base,
  plugins: [react()],
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  build: {
    target: 'es2019',
    outDir: 'dist',
    assetsInlineLimit: 4096,
    rollupOptions: {
      // 한 배포에 두 화면
      //   index.html  — 해무리 콘텐츠 스튜디오(v2, AI 컨셉 빌더)  · src/
      //   studio.html — 기존 5대 카테고리 20주제 스튜디오(+맞춤 사주) · src/studio/
      input: {
        main: 'index.html',
        studio: 'studio.html',
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
