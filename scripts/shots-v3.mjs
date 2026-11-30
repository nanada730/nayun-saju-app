/**
 * v3.0 화면 확인용 — 로컬 dist를 띄우고 탭별 스크린샷을 저장합니다.
 *   node scripts/shots-v3.mjs          → downloads/dalbit-v3-*.png
 *   BASE_URL=https://... node scripts/shots-v3.mjs → 라이브 확인
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const USE_LOCAL = !process.env.BASE_URL;
const PORT = Number(process.env.PORT || 4181);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

let server;
if (USE_LOCAL) {
  server = createServer(async (req, res) => {
    try {
      const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let filePath = join(ROOT, normalize(urlPath).replace(/^(\.\.[/\\])+/, ''));
      try {
        const s = await stat(filePath);
        if (s.isDirectory()) filePath = join(filePath, 'index.html');
      } catch {
        filePath = join(ROOT, 'index.html');
      }
      const body = await readFile(filePath);
      res.writeHead(200, { 'content-type': MIME[extname(filePath)] || 'application/octet-stream' });
      res.end(body);
    } catch (e) {
      res.writeHead(500).end(String(e));
    }
  });
  await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));
}
const BASE = process.env.BASE_URL || `http://127.0.0.1:${PORT}`;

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

const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const ctx = await browser.newContext({
  locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2, isMobile: true, hasTouch: true,
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.screenshot({ path: '/workspace/downloads/dalbit-v3-onboarding.png' });

await page.evaluate(({ a, b }) => {
  const now = Date.now();
  const profiles = [
    { id: 'p1', name: a.name, input: a, createdAt: now, updatedAt: now },
    { id: 'p2', name: b.name, input: b, createdAt: now, updatedAt: now },
  ];
  localStorage.setItem('nayun-saju.profiles.v1', JSON.stringify(profiles));
  localStorage.setItem('nayun-saju.active.v1', 'p1');
}, { a: input, b: partner });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(600);

const shot = async (tab, file) => {
  await page.click(`.nav-btn:has-text("${tab}")`);
  await page.waitForTimeout(700);
  await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 0 }));
  await page.waitForTimeout(350);
  await page.screenshot({ path: `/workspace/downloads/${file}` });
  console.log('saved', file);
};

await shot('명식', 'dalbit-v3-chart.png');
await shot('풀이', 'dalbit-v3-reading.png');
await shot('오행', 'dalbit-v3-element.png');
await shot('오늘', 'dalbit-v3-today.png');
await shot('궁합', 'dalbit-v3-compat.png');

// 스크롤 아래쪽도 한 장씩 (카드가 이어지는지 확인)
await page.click('.nav-btn:has-text("풀이")');
await page.waitForTimeout(500);
await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 700 }));
await page.waitForTimeout(400);
await page.screenshot({ path: '/workspace/downloads/dalbit-v3-reading-2.png' });
await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 1500 }));
await page.waitForTimeout(400);
await page.screenshot({ path: '/workspace/downloads/dalbit-v3-reading-3.png' });
await page.click('.nav-btn:has-text("오늘")');
await page.waitForTimeout(500);
await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 900 }));
await page.waitForTimeout(400);
await page.screenshot({ path: '/workspace/downloads/dalbit-v3-today-2.png' });
await page.click('.nav-btn:has-text("궁합")');
await page.waitForTimeout(500);
await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 800 }));
await page.waitForTimeout(400);
await page.screenshot({ path: '/workspace/downloads/dalbit-v3-compat-2.png' });

// 데스크톱
await page.setViewportSize({ width: 1440, height: 900 });
await page.click('.nav-btn:has-text("오늘")');
await page.waitForTimeout(700);
await page.screenshot({ path: '/workspace/downloads/dalbit-v3-desktop.png' });

console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console/page errors');
await browser.close();
if (server) await new Promise((resolve) => server.close(resolve));
