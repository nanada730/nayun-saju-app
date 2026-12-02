/** 모든 화면을 눌러 보고 콘솔 오류가 없는지 확인 (v3 회귀 스모크) */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { mkdirSync } from 'node:fs';
const BASE = process.env.BASE_URL || 'https://haemuri-studio.nanada730.workers.dev';
const OUT = '/workspace/browser/v3-smoke';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--autoplay-policy=no-user-gesture-required'],
});
const errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(1400);
const views = ['터진 영상 복제기', '릴스 편집기', '딸각! 원클릭 스튜디오', 'AI 컨셉 만들기', '바이럴 사례 뱅크', '인물 보관함', '자동 업로드 연동', '계정 · AI 설정'];
for (const [i, name] of views.entries()) {
  await page.getByRole('button', { name: new RegExp(name) }).first().click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${i + 1}-${name.replace(/\s+/g, '')}.png` });
}
// 컨셉 빌더 6단계 펼쳐 보기
await page.getByRole('button', { name: /AI 컨셉 만들기/ }).first().click();
await page.waitForTimeout(500);
for (const label of ['01', '02', '03', '04', '05', '06']) {
  await page.locator(`.pdot`).nth(Number(label) - 1).click();
  await page.waitForTimeout(400);
}
await page.screenshot({ path: `${OUT}/9-steps.png`, fullPage: true });
// 딸각 패키지 생성
await page.getByRole('button', { name: /딸각! 원클릭 스튜디오/ }).first().click();
await page.waitForTimeout(400);
await page.getByRole('button', { name: /전체 패키지 한 번에 만들기|이 인물로 다시 만들기/ }).click();
await page.waitForTimeout(1200);
const pkgTitle = await page.locator('.oneclick__resultHead h3').first().innerText().catch(() => '');
await page.screenshot({ path: `${OUT}/10-package.png`, fullPage: true });
console.log('package:', pkgTitle);
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
