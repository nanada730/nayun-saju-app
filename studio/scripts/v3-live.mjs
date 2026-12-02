/**
 * v3 라이브 검증 — 실제 배포본에서 복제기 → 대사 로드 → 자막 드래그·크기 조절 → 5표정 → 영상 생성까지.
 *   BASE_URL=https://haemuri-studio.nanada730.workers.dev node scripts/v3-live.mjs
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { mkdirSync, statSync } from 'node:fs';

const BASE = process.env.BASE_URL || 'https://haemuri-studio.nanada730.workers.dev';
const OUT = '/workspace/browser/v3-live';
const DL = '/workspace/downloads';
mkdirSync(OUT, { recursive: true });
mkdirSync(DL, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--autoplay-policy=no-user-gesture-required'],
});
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1040 }, acceptDownloads: true, locale: 'ko-KR' });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));

const steps = [];
const step = (name, detail = '') => steps.push(`${name}${detail ? ` — ${detail}` : ''}`);

await page.goto(BASE, { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(1500);
step('라이브 접속', await page.title());

// 1. 복제기
await page.getByRole('button', { name: /터진 영상 복제기/ }).first().click();
await page.waitForTimeout(600);
await page.locator('.cloner__urlRow input').fill('https://www.youtube.com/watch?v=iG9CE55wbtY');
await page.getByRole('button', { name: '대사 뽑기' }).click();
await page.waitForSelector('.cloner__result', { timeout: 30000 });
await page.waitForTimeout(1200);
const resultText = await page.locator('.cloner__result').innerText();
step('URL 대사 추출', resultText.replace(/\s+/g, ' ').slice(0, 160));

// 프리셋으로 확실히 대사 채우기 (인스타·틱톡처럼 막힌 경우의 경로)
await page.locator('.presetCard').first().click();
await page.waitForTimeout(600);
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(400);
await page.screenshot({ path: `${DL}/haemuri-studio-v3-cloner.png`, fullPage: false });
step('복제기 화면 캡처', `${DL}/haemuri-studio-v3-cloner.png`);

// 2. 대사 로드
await page.getByRole('button', { name: /이 대사로 바로 영상 만들기/ }).click();
await page.waitForSelector('.reelEditor__canvas', { timeout: 15000 });
await page.waitForTimeout(1200);
step('릴스 편집기 로드', await page.locator('.reelEditor__cuts .cutCard').count() + '컷');

// 3. 자막 드래그
const sub = page.locator('.dragBox').nth(1);
const b = await sub.boundingBox();
if (b) {
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 - 20, b.y + b.height / 2 - 150, { steps: 14 });
  await page.mouse.up();
  await page.waitForTimeout(500);
}
const posAfter = await page.evaluate(() => JSON.parse(localStorage.getItem('haemuri.studio.v3.edit') || '{}').sub);

// 4. 크기 조절 + 폰트
await page.locator('.reelCtl__row input[type="range"]').first().fill('74');
await page.getByRole('button', { name: '손글씨풍' }).click();
await page.waitForTimeout(400);

// 5. 컷별 표정
await page.locator('.editSection').nth(1).locator('.exprChip').filter({ hasText: '찡그림' }).nth(1).click();
await page.waitForTimeout(300);
await page.locator('.editSection').nth(1).locator('.exprChip').filter({ hasText: '웃음' }).nth(2).click();
await page.waitForTimeout(600);
await page.screenshot({ path: `${DL}/haemuri-studio-v3-editor.png`, fullPage: false });
await page.locator('.reelEditor__canvas').screenshot({ path: `${OUT}/editor-frame.png` });
step('편집기 화면 캡처', `${DL}/haemuri-studio-v3-editor.png`);
step('자막 위치 저장', JSON.stringify(posAfter));

// 6. 영상 생성
const downloadPromise = page.waitForEvent('download', { timeout: 240000 });
await page.getByRole('button', { name: /영상 저장 \(MP4\/WebM\)/ }).click();
const download = await downloadPromise;
const videoPath = `${OUT}/live-${download.suggestedFilename()}`;
await download.saveAs(videoPath);
const size = statSync(videoPath).size;
step('영상 생성', `${download.suggestedFilename()} ${Math.round(size / 1024)}KB`);
await page.waitForTimeout(800);
await page.screenshot({ path: `${OUT}/after-render.png`, fullPage: false });

// 7. 모바일
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
mobile.on('pageerror', (e) => errors.push(`mobile: ${String(e).slice(0, 200)}`));
mobile.on('console', (m) => { if (m.type() === 'error') errors.push(`mobile: ${m.text().slice(0, 200)}`); });
await mobile.goto(BASE, { waitUntil: 'networkidle', timeout: 60000 });
await mobile.waitForTimeout(1500);
await mobile.getByRole('button', { name: /터진 영상 복제기/ }).first().click();
await mobile.waitForTimeout(700);
await mobile.screenshot({ path: `${OUT}/mobile-cloner.png`, fullPage: false });
await mobile.getByRole('button', { name: /릴스 편집기/ }).first().click();
await mobile.waitForTimeout(1400);
const mb = await mobile.locator('.dragBox').nth(1).boundingBox();
if (mb) {
  await mobile.touchscreen.tap(mb.x + mb.width / 2, mb.y + mb.height / 2);
  await mobile.waitForTimeout(300);
}
await mobile.screenshot({ path: `${OUT}/mobile-editor.png`, fullPage: false });
step('모바일 캡처', `${OUT}/mobile-editor.png`);

console.log(steps.join('\n'));
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
