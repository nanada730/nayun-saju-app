// 라이브 화면을 탭별로 캡처합니다 (안내용 보너스 스크린샷)
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';

const BASE = process.env.BASE_URL || 'https://nayun-saju.nanada730.workers.dev';
const input = {
  name: '테스트', gender: 'female', calendar: 'solar', isLeapMonth: false,
  year: 1990, month: 5, day: 15, hour: 14, minute: 30, unknownTime: false,
  placeId: 'seoul', trueSolarTime: true, dayBoundary: 'midnight',
};
const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const ctx = await browser.newContext({ locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.evaluate((inp) => {
  const profile = { id: 'p_shot', name: inp.name, input: inp, createdAt: Date.now(), updatedAt: Date.now() };
  localStorage.setItem('nayun-saju.profiles.v1', JSON.stringify([profile]));
  localStorage.setItem('nayun-saju.active.v1', profile.id);
}, input);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(700);
await page.click('.nav-btn:has-text("오늘")');
await page.waitForTimeout(600);
await page.screenshot({ path: '/workspace/downloads/nayun-saju-today.png' });
await page.click('.nav-btn:has-text("풀이")');
await page.waitForTimeout(600);
await page.screenshot({ path: '/workspace/downloads/nayun-saju-reading.png' });
await page.click('.nav-btn:has-text("오행")');
await page.waitForTimeout(600);
await page.screenshot({ path: '/workspace/downloads/nayun-saju-element.png' });
await browser.close();
console.log('saved bonus screenshots');
