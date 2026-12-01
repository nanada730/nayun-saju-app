/** 로컬 dist 캡처 — 사주의점 Seller 화면 확인용 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { serve } from './serve.mjs';

const PORT = Number(process.env.PORT || 4320);
const server = await serve(new URL('../dist/', import.meta.url).pathname, PORT);
const base = `http://127.0.0.1:${PORT}/`;
const out = '/workspace/browser/';
const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(base, { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
await page.screenshot({ path: out + 'app-01-studio.png' });

// 콘셉트 카드 클릭
await page.getByRole('button', { name: /소개팅 인연풀이 도사/ }).first().click();
await page.waitForTimeout(500);
await page.screenshot({ path: out + 'app-02-concept-picked.png' });

// 03 스타일로 스크롤
await page.evaluate(() => document.getElementById('step-03')?.scrollIntoView({ block: 'start' }));
await page.waitForTimeout(500);
await page.screenshot({ path: out + 'app-03-style.png' });

// 생성
await page.getByRole('button', { name: /AI 인물 사진 생성/ }).click();
await page.waitForTimeout(1200);
await page.evaluate(() => document.getElementById('step-05')?.scrollIntoView({ block: 'center' }));
await page.waitForTimeout(600);
await page.screenshot({ path: out + 'app-04-generating.png' });
await page.waitForTimeout(5200);
await page.screenshot({ path: out + 'app-05-generated.png' });

// 자막 모달
await page.getByRole('button', { name: /자막 넣기 보기/ }).click();
await page.waitForTimeout(600);
await page.screenshot({ path: out + 'app-06-subtitle.png' });
await page.keyboard.press('Escape');

// 릴스 모달
await page.getByRole('button', { name: /^릴스 만들기/ }).first().click();
await page.waitForTimeout(700);
await page.screenshot({ path: out + 'app-07-reels.png' });
await page.keyboard.press('Escape');

// 다른 탭들
const tabs = [
  ['내 상품', 'app-10-products'],
  ['상품조합생성기', 'app-11-combo'],
  ['사연 비교 검수', 'app-12-review'],
  ['주문 관리', 'app-13-orders'],
  ['정산 관리', 'app-14-settle'],
  ['페이스북 광고', 'app-15-ads'],
  ['마케팅·Meta 설정', 'app-16-meta'],
  ['계정·AI 설정', 'app-17-account'],
];
for (const [name, file] of tabs) {
  await page.locator('.rail-item', { hasText: name }).first().click();
  await page.waitForTimeout(450);
  await page.screenshot({ path: out + file + '.png' });
}

// 좁은 화면
await page.setViewportSize({ width: 1024, height: 820 });
await page.locator('.rail-item', { hasText: 'AI 컨셉 만들기' }).first().click();
await page.waitForTimeout(500);
await page.screenshot({ path: out + 'app-20-narrow.png' });

// 기존 studio.html
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(base + 'studio.html', { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
await page.screenshot({ path: out + 'app-21-studio-html.png' });

console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
await browser.close();
server.close();
