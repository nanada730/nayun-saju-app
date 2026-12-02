/** 모바일 터치 드래그 검증 (CDP 실제 터치 이벤트) */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { serve } from './serve.mjs';
const PORT = 4398;
const server = await serve(new URL('../dist/', import.meta.url).pathname, PORT);
const base = `http://127.0.0.1:${PORT}/`;
const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--autoplay-policy=no-user-gesture-required'],
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(1400);
await page.getByRole('button', { name: /릴스 편집기/ }).first().click();
await page.waitForTimeout(1200);
await page.locator('.reelEditor__canvas').scrollIntoViewIfNeeded();
await page.waitForTimeout(500);
const before = await page.evaluate(() => JSON.parse(localStorage.getItem('haemuri.studio.v3.edit') || '{}').sub);
const box = await page.locator('.dragBox').nth(1).boundingBox();
const client = await ctx.newCDPSession(page);
const x = box.x + box.width / 2, y = box.y + box.height / 2;
await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
for (let i = 1; i <= 10; i += 1) {
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 12, id: 1 }] });
  await page.waitForTimeout(30);
}
await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
await page.waitForTimeout(600);
const after = await page.evaluate(() => JSON.parse(localStorage.getItem('haemuri.studio.v3.edit') || '{}').sub);
console.log('sub y before/after touch:', before?.y?.toFixed(3), '→', after?.y?.toFixed(3));
await page.locator('.reelEditor__canvas').screenshot({ path: '/workspace/browser/v3-live/mobile-touch-drag.png' });
console.log('errors:', errs.length ? errs : 'none');
await browser.close();
server.close();
