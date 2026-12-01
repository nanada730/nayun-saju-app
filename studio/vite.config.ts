import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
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
