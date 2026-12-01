/** 캔버스를 원본 해상도(1080)로 저장 — 디자인 검수용 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { serve } from './serve.mjs';
import { writeFile } from 'node:fs/promises';

const PORT = Number(process.env.PORT || 4311);
const OUT = '/workspace/browser';
const server = await serve(new URL('../dist/', import.meta.url).pathname, PORT);
const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);

const grab = async (sel, out) => {
    const data = await page.evaluate((s) => document.querySelector(s).toDataURL('image/png'), sel);
  await writeFile(out, Buffer.from(data.split(',')[1], 'base64'));
};

await grab('.video__canvas', `${OUT}/full-video-hook.png`);
await page.getByRole('tab', { name: /카드뉴스/ }).click();
await page.waitForTimeout(600);
await grab('.cards__big', `${OUT}/full-card-cover.png`);
await page.locator('.cards__thumb').nth(1).click();
await page.waitForTimeout(300);
await grab('.cards__big', `${OUT}/full-card-body.png`);
await page.locator('.cards__thumb').nth(4).click();
await page.waitForTimeout(300);
await grab('.cards__big', `${OUT}/full-card-cta.png`);
await browser.close();
server.close();
