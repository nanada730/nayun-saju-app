// 화면 점검용 스크린샷 (개발 확인용)
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const PORT = 4179;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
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
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto(`http://127.0.0.1:${PORT}`, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await page.screenshot({ path: '/workspace/browser/saju-onboarding.png' });

const input = {
  name: '테스트', gender: 'female', calendar: 'solar', isLeapMonth: false,
  year: 1995, month: 3, day: 15, hour: 12, minute: 0, unknownTime: false,
  placeId: 'gyeonggi', trueSolarTime: true, dayBoundary: 'midnight',
};
await page.evaluate((inp) => {
  const profile = { id: 'p_demo', name: inp.name, input: inp, createdAt: Date.now(), updatedAt: Date.now() };
  localStorage.setItem('nayun-saju.profiles.v1', JSON.stringify([profile]));
  localStorage.setItem('nayun-saju.active.v1', profile.id);
}, input);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(600);
await page.screenshot({ path: '/workspace/browser/saju-chart.png' });
await page.evaluate(() => document.getElementById('main')?.scrollBy({ top: 900 }));
await page.waitForTimeout(300);
await page.screenshot({ path: '/workspace/browser/saju-chart2.png' });

await page.click('.nav-btn:has-text("풀이")');
await page.waitForTimeout(500);
await page.screenshot({ path: '/workspace/browser/saju-reading.png' });
await page.evaluate(() => document.getElementById('main')?.scrollBy({ top: 760 }));
await page.waitForTimeout(300);
await page.screenshot({ path: '/workspace/browser/saju-reading2.png' });

await page.click('.nav-btn:has-text("오행")');
await page.waitForTimeout(500);
await page.screenshot({ path: '/workspace/browser/saju-element.png' });

await page.click('.nav-btn:has-text("오늘")');
await page.waitForTimeout(500);
await page.screenshot({ path: '/workspace/browser/saju-today.png' });
await page.evaluate(() => document.getElementById('main')?.scrollBy({ top: 700 }));
await page.waitForTimeout(300);
await page.screenshot({ path: '/workspace/browser/saju-today2.png' });

await page.click('.nav-btn:has-text("프로필")');
await page.waitForTimeout(500);
await page.screenshot({ path: '/workspace/browser/saju-profile.png' });

await page.click('button:has-text("설정 바꾸기")');
await page.waitForTimeout(500);
await page.screenshot({ path: '/workspace/browser/saju-form.png' });

await browser.close();
await new Promise((r) => server.close(r));
console.log('done');
