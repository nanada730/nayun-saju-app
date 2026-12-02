/** v3 기능 확인용 캡처 — 토킹 프레임 · 복제기 · 릴스 편집기 (개발 도구) */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { serve } from './serve.mjs';
import { mkdirSync } from 'node:fs';

const PORT = 4391;
const OUT = '/workspace/browser/v3';
mkdirSync(OUT, { recursive: true });
const server = await serve(new URL('../dist/', import.meta.url).pathname, PORT);
const base = `http://127.0.0.1:${PORT}/`;
const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--autoplay-policy=no-user-gesture-required'],
});
const errors = [];
const page = await browser.newPage({ viewport: { width: 1500, height: 1040 }, deviceScaleFactor: 1 });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));

await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await page.screenshot({ path: `${OUT}/01-home.png`, fullPage: false });

// 우측 미리보기 — 토킹 프레임 (여러 컷)
const canvas = page.locator('.stage__canvas');
await page.locator('.stage__play button').first().click(); // 일시정지
await page.waitForTimeout(500);
for (let i = 0; i < 4; i += 1) {
  await canvas.screenshot({ path: `${OUT}/02-stage-cut${i + 1}.png` });
  await page.getByRole('button', { name: '다음 컷' }).click();
  await page.waitForTimeout(420);
}

// 복제기
await page.getByRole('button', { name: /터진 영상 복제기/ }).first().click();
await page.waitForTimeout(700);
await page.screenshot({ path: `${OUT}/03-cloner.png`, fullPage: true });
await page.locator('.presetCard').nth(1).click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/04-cloner-parts.png`, fullPage: true });

// 대사 → 편집기
await page.getByRole('button', { name: /이 대사로 바로 영상 만들기/ }).click();
await page.waitForTimeout(900);
await page.screenshot({ path: `${OUT}/05-editor.png`, fullPage: false });
await page.locator('.reelEditor__canvas').screenshot({ path: `${OUT}/06-editor-frame.png` });

// 자막 드래그
const box = page.locator('.dragBox').nth(1);
const b = await box.boundingBox();
if (b) {
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 - 40, b.y + b.height / 2 - 130, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(500);
}
await page.locator('.reelEditor__canvas').screenshot({ path: `${OUT}/07-editor-dragged.png` });

// 컷별 표정 바꾸기
await page.locator('.exprChip').filter({ hasText: '찡그림' }).first().click();
await page.waitForTimeout(400);
await page.locator('.reelEditor__canvas').screenshot({ path: `${OUT}/08-editor-warn.png` });

// 모바일
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
mobile.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
await mobile.goto(base, { waitUntil: 'networkidle' });
await mobile.waitForTimeout(1200);
await mobile.screenshot({ path: `${OUT}/09-mobile.png`, fullPage: true });

console.log('errors:', errors.length ? errors : 'none');
await browser.close();
server.close();
