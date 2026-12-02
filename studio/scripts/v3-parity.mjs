/** 화면에서 맞춘 자막 위치가 실제 MP4 프레임에도 그대로인지 확인 (개발 도구) */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { serve } from './serve.mjs';
import { copyFileSync, mkdirSync, statSync } from 'node:fs';

const PORT = 4397;
const OUT = '/workspace/browser/v3-parity';
mkdirSync(OUT, { recursive: true });
const server = await serve(new URL('../dist/', import.meta.url).pathname, PORT);
const base = `http://127.0.0.1:${PORT}/`;
const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--autoplay-policy=no-user-gesture-required'],
});
const ctx = await browser.newContext({ viewport: { width: 1500, height: 1040 }, acceptDownloads: true });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e)));
await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await page.getByRole('button', { name: /릴스 편집기/ }).first().click();
await page.waitForTimeout(900);

// 자막을 화면 위쪽으로 확 빼기
const sub = page.locator('.dragBox').nth(1);
const b = await sub.boundingBox();
if (b) {
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 - Math.round(b.height * 3.2), { steps: 16 });
  await page.mouse.up();
}
await page.waitForTimeout(500);
const pos = await page.evaluate(() => JSON.parse(localStorage.getItem('haemuri.studio.v3.edit') || '{}').sub);
await page.locator('.reelEditor__canvas').screenshot({ path: `${OUT}/preview-after-drag.png` });

const dl = page.waitForEvent('download', { timeout: 240000 });
await page.getByRole('button', { name: /영상 저장 \(MP4\/WebM\)/ }).click();
const download = await dl;
const file = `${OUT}/parity.mp4`;
await download.saveAs(file);
console.log('sub y:', pos?.y?.toFixed(3), 'file:', Math.round(statSync(file).size / 1024) + 'KB');

copyFileSync(file, new URL('../dist/_parity.webm', import.meta.url).pathname);
const probe = await ctx.newPage();
await probe.setContent(`<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:#000}canvas{width:540px;height:960px;display:block}</style>
<video id="v" src="${base}_parity.webm" muted playsinline style="display:none"></video><canvas id="c" width="1080" height="1920"></canvas>
<script>const v=document.getElementById('v'),c=document.getElementById('c'),g=c.getContext('2d');function loop(){if(v.readyState>=2)g.drawImage(v,0,0,1080,1920);requestAnimationFrame(loop);}loop();v.play().catch(()=>{});</script>`);
await probe.waitForTimeout(2600);
await probe.screenshot({ path: `${OUT}/video-frame.png` });
console.log('errors:', errs.length ? errs : 'none');
await browser.close();
server.close();
