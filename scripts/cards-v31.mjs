/**
 * v3.1 공유 카드 3종을 실제 PNG로 뽑아 눈으로 검수합니다.
 *   node scripts/cards-v31.mjs  → /workspace/downloads/dalbit-card-{today,person,compat}.png
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const PORT = Number(process.env.PORT || 4192);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
};
const server = createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let filePath = join(ROOT, normalize(urlPath).replace(/^(\.\.[/\\])+/, ''));
    try {
      const s = await stat(filePath);
      if (s.isDirectory()) filePath = join(filePath, 'index.html');
    } catch {
      filePath = join(ROOT, 'index.html');
    }
    res.writeHead(200, { 'content-type': MIME[extname(filePath)] || 'application/octet-stream' });
    res.end(await readFile(filePath));
  } catch (e) {
    res.writeHead(500).end(String(e));
  }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const ctx = await browser.newContext({
  locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2, isMobile: true, hasTouch: true,
});
const page = await ctx.newPage();
const input = {
  name: '나윤', gender: 'female', calendar: 'solar', isLeapMonth: false,
  year: 1991, month: 7, day: 30, hour: 8, minute: 20, unknownTime: false,
  placeId: 'seoul', trueSolarTime: true, dayBoundary: 'midnight',
};
const partner = {
  name: '지인', gender: 'male', calendar: 'solar', isLeapMonth: false,
  year: 1989, month: 4, day: 12, hour: 12, minute: 0, unknownTime: true,
  placeId: 'seoul', trueSolarTime: true, dayBoundary: 'midnight',
};
await page.goto(`http://127.0.0.1:${PORT}`, { waitUntil: 'networkidle' });
await page.evaluate(({ a, b }) => {
  const now = Date.now();
  localStorage.setItem('nayun-saju.profiles.v1', JSON.stringify([
    { id: 'c1', name: a.name, input: a, createdAt: now, updatedAt: now },
    { id: 'c2', name: b.name, input: b, createdAt: now, updatedAt: now },
  ]));
  localStorage.setItem('nayun-saju.active.v1', 'c1');
}, { a: input, b: partner });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(500);

async function save(kind, tab, file) {
  await page.click(`.nav-btn:has-text("${tab}")`);
  await page.waitForTimeout(600);
  await page.locator('.btn-share').first().click();
  await page.waitForTimeout(1000);
  const data = await page.locator('.share-canvas').evaluate((c) => c.toDataURL('image/png'));
  await writeFile(file, Buffer.from(data.split(',')[1], 'base64'));
  await page.locator('.share-sheet .sheet-close').click();
  await page.waitForTimeout(250);
  console.log('saved', file);
}

await save('today', '오늘', '/workspace/downloads/dalbit-card-today.png');
await save('person', '풀이', '/workspace/downloads/dalbit-card-person.png');
await save('compat', '궁합', '/workspace/downloads/dalbit-card-compat.png');

await browser.close();
server.close();
