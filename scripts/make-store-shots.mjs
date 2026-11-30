/**
 * 스토어 등록용 스크린샷·그래픽을 만듭니다.
 *   node scripts/make-store-shots.mjs            → 라이브 URL 사용
 *   BASE_URL=http://127.0.0.1:4178 node scripts/make-store-shots.mjs
 *
 * 결과: downloads/store-screenshots/
 *   appstore-6.9-1..6.png (1320x2868, App Store 6.9인치)
 *   play-1..6.png         (1080x1920, Google Play 휴대폰)
 *   play-feature-graphic.png (1024x500, Play 기능 그래픽)
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE_URL || 'https://nayun-saju.nanada730.workers.dev';
const OUT = '/workspace/downloads/store-screenshots';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-color-profile=srgb'],
});

const SAMPLES = [
  { name: '온보딩', path: '/', setup: null },
  { name: '명식', path: '/', setup: 'chart' },
  { name: '풀이', path: '/', setup: 'reading' },
  { name: '오행', path: '/', setup: 'element' },
  { name: '오늘', path: '/', setup: 'today' },
  { name: '프로필', path: '/', setup: 'profile' },
];

async function capture({ width, height, prefix }) {
  const ctx = await browser.newContext({
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    viewport: { width, height },
    deviceScaleFactor: prefix === 'appstore' ? 3 : 3,
    isMobile: true,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));

  // 온보딩 첫 화면
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${prefix}-1-${SAMPLES[0].name}.png` });

  // 샘플 사주 입력 (개인정보 아닌 예시 값)
  await page.fill('#f-name', '지우');
  await page.selectOption('select[aria-label="출생 연도"]', '1993');
  await page.selectOption('select[aria-label="출생 월"]', '3');
  await page.selectOption('select[aria-label="출생 일"]', '21');
  await page.selectOption('select[aria-label="출생 시"]', '7');
  await page.selectOption('select[aria-label="출생 분"]', '40');
  await page.click('button:has-text("사주 보기")');
  await page.waitForTimeout(600);

  const tabs = [
    ['명식', null],
    ['풀이', '풀이'],
    ['오행', '오행'],
    ['오늘', '오늘'],
    ['프로필', '프로필'],
  ];
  let i = 2;
  for (const [label, tab] of tabs) {
    if (tab) {
      await page.click(`.nav-btn:has-text("${tab}")`);
      await page.waitForTimeout(550);
    }
    await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 0 }));
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${OUT}/${prefix}-${i}-${label}.png` });
    i += 1;
  }

  if (errors.length) console.log(`  ! ${prefix} 콘솔 에러:`, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

await capture({ width: 440, height: 956, prefix: 'appstore-6.9' });
await capture({ width: 360, height: 640, prefix: 'play' });

// ---------- Play 기능 그래픽 1024x500 ----------
{
  const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  await page.setContent(`
    <body style="margin:0;width:1024px;height:500px;overflow:hidden;
      background:linear-gradient(135deg,#FDFAF3 0%,#FBF8F1 55%,#EFE5D0 100%);
      font-family:-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;
      display:flex;align-items:center;gap:46px;padding:0 74px;box-sizing:border-box;position:relative">
      <div style="position:absolute;right:-90px;top:-120px;width:520px;height:520px;border-radius:50%;
        background:radial-gradient(circle,rgba(232,201,127,0.35),rgba(232,201,127,0) 70%)"></div>
      <svg width="196" height="196" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="m" x1="180" y1="120" x2="360" y2="400" gradientUnits="userSpaceOnUse">
          <stop stop-color="#F2DFAF"/><stop offset="1" stop-color="#C9A24D"/></linearGradient></defs>
        <g transform="translate(256 256) scale(1.2) translate(-256 -256)">
          <path d="M318 116c-58 12-101 63-101 124 0 69 56 125 125 125 15 0 30-3 43-8-26 31-65 51-109 51-78 0-141-63-141-141 0-78 63-141 141-141 15 0 29 2 42 7Z"
            fill="url(#m)" stroke="#B8860B" stroke-opacity="0.55" stroke-width="3"/>
          <circle cx="352" cy="146" r="13" fill="#C9A24D"/>
          <circle cx="388" cy="206" r="6.5" fill="#C9A24D" fill-opacity="0.8"/>
        </g>
      </svg>
      <div>
        <div style="font-size:15px;letter-spacing:0.34em;color:#B8860B;font-weight:600;margin-bottom:10px">DALBIT SAJU</div>
        <div style="font-size:64px;font-weight:800;color:#1F1C18;letter-spacing:-0.03em;line-height:1.1">달빛사주</div>
        <div style="margin-top:14px;font-size:20px;color:#57514a;line-height:1.5">
          만세력 4기둥 · 오행 · 오늘의 일진을<br/>근거와 함께 읽는 사주 앱
        </div>
        <div style="margin-top:16px;font-size:15px;color:#8a8175">입력한 생년월일시는 기기에만 저장 · 서버 전송 없음</div>
      </div>
    </body>`);
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT}/play-feature-graphic.png` });
  await page.close();
}

await browser.close();
console.log('스토어 스크린샷 생성 완료 →', OUT);
