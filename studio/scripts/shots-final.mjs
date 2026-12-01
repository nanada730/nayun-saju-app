/** 대표 스크린샷 — 라이브 배포본에서 뽑습니다 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';

const BASE = process.env.BASE_URL || 'https://haemuri-studio.nanada730.workers.dev';
const OUT = '/workspace/downloads';

const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

const page = await browser.newPage({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 1.5, locale: 'ko-KR' });
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(1800);
await page.screenshot({ path: `${OUT}/haemuri-studio-main.png`, fullPage: true });
console.log('main ok');

// 카드뉴스 화면
await page.getByRole('tab', { name: /카드뉴스/ }).click();
await page.waitForTimeout(800);
await page.locator('.cards__thumb').nth(1).click();
await page.waitForTimeout(500);
await page.locator('.stage').screenshot({ path: `${OUT}/haemuri-studio-output.png` });
console.log('output ok');

// 글 화면 (보너스)
await page.getByRole('tab', { name: /글·캡션/ }).click();
await page.waitForTimeout(600);
await page.locator('.stage').screenshot({ path: `${OUT}/haemuri-studio-text.png` });
console.log('text ok');

// 모바일 (보너스)
const mob = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR' });
await mob.goto(BASE, { waitUntil: 'networkidle' });
await mob.waitForTimeout(1600);
await mob.screenshot({ path: `${OUT}/haemuri-studio-mobile.png`, fullPage: true });
console.log('mobile ok');

await browser.close();
