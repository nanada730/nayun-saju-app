/** 제출용 스크린샷 — 복제기·편집기 (라이브) */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { mkdirSync } from 'node:fs';
const BASE = process.env.BASE_URL || 'https://haemuri-studio.nanada730.workers.dev';
const DL = '/workspace/downloads';
mkdirSync(DL, { recursive: true });
const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--autoplay-policy=no-user-gesture-required'],
});
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1750 }, locale: 'ko-KR' });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(1400);

await page.getByRole('button', { name: /터진 영상 복제기/ }).first().click();
await page.waitForTimeout(500);
await page.locator('.cloner__urlRow input').fill('https://www.youtube.com/watch?v=iG9CE55wbtY');
await page.getByRole('button', { name: '대사 뽑기' }).click();
await page.waitForSelector('.cloner__result', { timeout: 30000 });
await page.waitForTimeout(600);
await page.locator('.presetCard').first().click();
await page.waitForTimeout(700);
await page.evaluate(() => {
  document.querySelector('.main')?.scrollTo(0, 0);
  window.scrollTo(0, 0);
});
await page.waitForTimeout(400);
await page.screenshot({ path: `${DL}/haemuri-studio-v3-cloner.png` });

// 편집기
await page.setViewportSize({ width: 1500, height: 1040 });
await page.getByRole('button', { name: /이 대사로 바로 영상 만들기/ }).click();
await page.waitForSelector('.reelEditor__canvas');
await page.waitForTimeout(900);
const sub = page.locator('.dragBox').nth(1);
const b = await sub.boundingBox();
if (b) {
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 - 10, b.y + b.height / 2 - 60, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(300);
}
await page.locator('.editSection').nth(1).locator('.exprChip').filter({ hasText: '찡그림' }).nth(1).click();
await page.waitForTimeout(500);
await page.evaluate(() => document.querySelector('.main')?.scrollTo(0, 0));
await page.waitForTimeout(500);
await page.screenshot({ path: `${DL}/haemuri-studio-v3-editor.png` });
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
