/** 로컬 dist 미리보기 캡처 (디자인 확인용) */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { serve } from './serve.mjs';

const PORT = Number(process.env.PORT || 4310);
const server = await serve(new URL('../dist/', import.meta.url).pathname, PORT);
const base = `http://127.0.0.1:${PORT}/`;
const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const errors = [];

const page = await browser.newPage({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 1 });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.screenshot({ path: '/workspace/browser/studio-desktop.png', fullPage: true });

await page.locator('.video__canvas').screenshot({ path: '/workspace/browser/studio-frame-hook.png' });
await page.getByRole('button', { name: /미리보기 재생/ }).click();
await page.waitForTimeout(4200);
await page.locator('.video__canvas').screenshot({ path: '/workspace/browser/studio-frame-body.png' });
await page.waitForTimeout(4200);
await page.locator('.video__canvas').screenshot({ path: '/workspace/browser/studio-frame-body2.png' });
await page.waitForTimeout(9000);
await page.locator('.video__canvas').screenshot({ path: '/workspace/browser/studio-frame-cta.png' });

await page.getByRole('tab', { name: /카드뉴스/ }).click();
await page.waitForTimeout(900);
await page.locator('.cards').screenshot({ path: '/workspace/browser/studio-cards.png' });
await page.locator('.cards__big').screenshot({ path: '/workspace/browser/studio-card-cover.png' });
await page.locator('.cards__thumb').nth(2).click();
await page.waitForTimeout(400);
await page.locator('.cards__big').screenshot({ path: '/workspace/browser/studio-card-body.png' });
await page.locator('.cards__thumb').nth(4).click();
await page.waitForTimeout(400);
await page.locator('.cards__big').screenshot({ path: '/workspace/browser/studio-card-cta.png' });

await page.getByRole('tab', { name: /글·캡션/ }).click();
await page.waitForTimeout(600);
await page.locator('.texts').screenshot({ path: '/workspace/browser/studio-texts.png' });

const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
mobile.on('pageerror', (e) => errors.push(String(e)));
await mobile.goto(base, { waitUntil: 'networkidle' });
await mobile.waitForTimeout(900);
await mobile.screenshot({ path: '/workspace/browser/studio-mobile.png', fullPage: true });
await mobile.locator('.video').screenshot({ path: '/workspace/browser/studio-mobile-video.png' });

console.log('errors:', errors.length ? errors : 'none');
await browser.close();
server.close();
