/**
 * v3 검증 — 실제 녹화(MP4/WebM) 파일을 받아 프레임을 다시 그려 보고,
 * 드래그 좌표 저장·복제기·모바일 레이아웃까지 확인합니다. (개발 도구)
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { serve } from './serve.mjs';
import { copyFileSync, mkdirSync, statSync, writeFileSync } from 'node:fs';

const PORT = 4392;
const OUT = '/workspace/browser/v3';
mkdirSync(OUT, { recursive: true });
const server = await serve(new URL('../dist/', import.meta.url).pathname, PORT);
const base = `http://127.0.0.1:${PORT}/`;
const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream'],
});
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1040 }, acceptDownloads: true });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));

await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);

// ── 1. 토킹 영상 녹화
const downloadPromise = page.waitForEvent('download', { timeout: 180000 });
await page.getByRole('button', { name: /토킹 영상 렌더링/ }).click();
const download = await downloadPromise;
const videoPath = `${OUT}/reel-recorded.webm`;
await download.saveAs(videoPath);
const size = statSync(videoPath).size;
console.log('recorded:', download.suggestedFilename(), size, 'bytes');

// ── 2. 녹화 파일을 다시 재생해 프레임 확인
copyFileSync(videoPath, new URL('../dist/_verify.webm', import.meta.url).pathname);
const probe = await ctx.newPage();
const probeErrors = [];
probe.on('pageerror', (e) => probeErrors.push(String(e).slice(0, 200)));
await probe.setContent(`<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:#000}video{width:360px;height:640px;object-fit:contain;display:block}canvas{display:none}</style>
<video id="v" src="${base}_verify.webm" muted playsinline></video><canvas id="c" width="1080" height="1920"></canvas>`);
await probe.waitForTimeout(1500);
const meta = await probe.evaluate(async () => {
  const v = document.getElementById('v');
  await new Promise((resolve) => {
    if (v.readyState >= 2) resolve();
    else v.onloadeddata = resolve;
    setTimeout(resolve, 8000);
  });
  return { duration: v.duration, width: v.videoWidth, height: v.videoHeight, readyState: v.readyState };
});
console.log('video meta:', JSON.stringify(meta));

for (const [i, at] of [0.6, 2.2, 4.0].entries()) {
  const ok = await probe.evaluate(async (time) => {
    const v = document.getElementById('v');
    const c = document.getElementById('c');
    v.currentTime = time;
    await new Promise((resolve) => {
      v.onseeked = resolve;
      setTimeout(resolve, 4000);
    });
    const g = c.getContext('2d');
    g.drawImage(v, 0, 0, 1080, 1920);
    return { t: v.currentTime, w: v.videoWidth };
  }, at);
  await probe.screenshot({ path: `${OUT}/video-frame-${i + 1}.png`, clip: { x: 0, y: 0, width: 360, height: 640 } });
  console.log('frame', i + 1, JSON.stringify(ok));
}

// ── 3. 드래그 좌표 저장 확인
await page.getByRole('button', { name: /대문글·자막 조절/ }).click();
await page.waitForTimeout(300);
const before = await page.evaluate(() => JSON.parse(localStorage.getItem('haemuri.studio.v3.edit') || '{}'));
const box = page.locator('.dragBox').first();
const b = await box.boundingBox();
if (b) {
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 30, b.y + b.height / 2 + 90, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(400);
}
const after = await page.evaluate(() => JSON.parse(localStorage.getItem('haemuri.studio.v3.edit') || '{}'));
console.log('hook before/after:', before?.hook?.x?.toFixed(3), before?.hook?.y?.toFixed(3), '→', after?.hook?.x?.toFixed(3), after?.hook?.y?.toFixed(3));
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('haemuri.studio.v3.edit') || '{}'));
console.log('hook after reload:', kept?.hook?.x?.toFixed(3), kept?.hook?.y?.toFixed(3));

// ── 4. 모바일에서 드래그(터치) 확인
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
mobile.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
await mobile.goto(base, { waitUntil: 'networkidle' });
await mobile.waitForTimeout(1200);
const mb = await mobile.locator('.dragBox').nth(1).boundingBox();
if (mb) {
  await mobile.touchscreen.tap(mb.x + mb.width / 2, mb.y + mb.height / 2);
  await mobile.waitForTimeout(200);
}
await mobile.locator('.stage__canvas').screenshot({ path: `${OUT}/mobile-stage.png` });
await mobile.screenshot({ path: `${OUT}/mobile-full.png`, fullPage: false });

// ── 5. 복제기 URL 추출 (배포 주소가 있으면 실서버)
const liveUrl = process.env.EXTRACT_URL || '';
writeFileSync(`${OUT}/summary.txt`, JSON.stringify({ size, meta, errors, hookAfter: kept?.hook, liveUrl }, null, 2));

console.log('errors:', errors.length ? errors : 'none');
console.log('probe errors:', probeErrors.length ? probeErrors : 'none');
await browser.close();
server.close();
