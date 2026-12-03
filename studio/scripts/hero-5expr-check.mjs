/** 대표 캐릭터 5표정 연동 확인 — 로컬 dist 캡처 (개발 도구) */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { serve } from './serve.mjs';
import { mkdirSync } from 'node:fs';

const PORT = 4397;
const OUT = '/workspace/browser/hero-5expr';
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

const assets = [
  'haemuri-neutral.webp',
  'haemuri-talking.webp',
  'haemuri-smile.webp',
  'haemuri-warning.webp',
  'haemuri-sharp.webp',
  'haemuri-profile.webp',
];
const assetCheck = {};
for (const name of assets) {
  const res = await page.request.get(`${base}avatars/${name}`);
  assetCheck[name] = `${res.status()} ${res.headers()['content-type'] || ''} ${(await res.body()).length}B`;
}
console.log('assets', assetCheck);

await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(1600);
await page.screenshot({ path: `${OUT}/01-home.png` });

// 우측 미리보기에서 표정이 실제로 바뀌는지 — 기본 대본 5컷
const canvas = page.locator('.stage__canvas');
await page.locator('.stage__play button').first().click();
await page.waitForTimeout(400);
const cutLabels = [];
for (let i = 0; i < 5; i += 1) {
  const label = (await page.locator('.stage__subsLabel').innerText()).replace(/\s+/g, ' ').trim();
  cutLabels.push(label);
  await canvas.screenshot({ path: `${OUT}/02-stage-cut${i + 1}.png` });
  await page.getByRole('button', { name: '다음 컷' }).click();
  await page.waitForTimeout(360);
}
console.log('cuts', cutLabels);

// 컨셉 빌더 04 스텝 — 아바타·표정 썸네일
await page.getByRole('button', { name: /AI 컨셉 만들기/ }).first().click();
await page.waitForTimeout(700);
await page.getByRole('button', { name: /AI 인물 이미지 & 장면/ }).first().click();
await page.waitForTimeout(900);
const box = await page.locator('section:has(> header:has-text("04"))').first().boundingBox().catch(() => null);
if (box) {
  await page.screenshot({ path: `${OUT}/03-step04.png`, clip: box });
}
const avatarRow = page.locator('.avatarRow').first();
const exprRow = page.locator('.exprRow').first();
if (await avatarRow.count()) await avatarRow.screenshot({ path: `${OUT}/04-avatar-row.png` });
if (await exprRow.count()) await exprRow.screenshot({ path: `${OUT}/05-expression-row.png` });
await page.screenshot({ path: `${OUT}/06-concept-tab.png` });

// 말하는 중 프레임 고정 — QA용 mouthTest
await page.goto(`${base}?mouthTest=0.9`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await page.locator('.stage__play button').first().click();
await page.waitForTimeout(500);
await canvas.screenshot({ path: `${OUT}/07-stage-talking.png` });

// 모바일 화면
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await mobile.goto(base, { waitUntil: 'networkidle' });
await mobile.waitForTimeout(1500);
await mobile.screenshot({ path: `${OUT}/08-mobile.png`, fullPage: false });
await mobile.getByRole('button', { name: /AI 컨셉 만들기/ }).first().click();
await mobile.waitForTimeout(600);
await mobile.getByRole('button', { name: /AI 인물 이미지 & 장면/ }).first().click();
await mobile.waitForTimeout(900);
await mobile.locator('.exprRow').first().screenshot({ path: `${OUT}/09-mobile-expressions.png` });
const overflow = await mobile.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

console.log('mobile overflow', overflow);
console.log('errors', errors.slice(0, 10));
await browser.close();
server.close();
