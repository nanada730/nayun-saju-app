/**
 * 스토어 등록용 스크린샷·그래픽을 v2.0.1 라이브 화면에서 만듭니다.
 *   node scripts/make-store-shots.mjs            → 라이브 URL 사용
 *   BASE_URL=http://127.0.0.1:4178 node scripts/make-store-shots.mjs
 *
 * 결과: downloads/store-screenshots/
 *   appstore-6.9-1..6.png (1320x2868, App Store 6.9인치)
 *   play-1..6.png         (1080x1920, Google Play 휴대폰)
 *   bonus-오늘-시간대그래프.png · bonus-프로필-앱정보-약관.png · bonus-약관-모달.png (문서 첨부용)
 *   play-feature-graphic.png (1024x500, Play 기능 그래픽)
 *
 * 예시 데이터는 전부 가상 인물입니다(지우 1993-03-21 07:40, 도윤 1991-11-02 14:20).
 * 실제 사용자(김나윤 님)의 생년월일시는 절대 사용하지 않습니다.
 *
 * 실행 환경 주의: 헤드리스 크롬이 libnspr4 등을 찾도록 LD_LIBRARY_PATH 가 필요합니다.
 *   export LD_LIBRARY_PATH=/workspace/.tools/rootfs/usr/lib/x86_64-linux-gnu:/workspace/.tools/rootfs/lib/x86_64-linux-gnu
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

/** 가상 인물 A — 스크린샷의 주인공 */
const JIWOO = {
  name: '지우', gender: 'female', calendar: 'solar', isLeapMonth: false,
  year: 1993, month: 3, day: 21, hour: 7, minute: 40, unknownTime: false,
  placeId: 'seoul', trueSolarTime: true, dayBoundary: 'midnight',
};
/** 가상 인물 B — 궁합 상대 */
const DOYUN = {
  name: '도윤', gender: 'male', calendar: 'solar', isLeapMonth: false,
  year: 1991, month: 11, day: 2, hour: 14, minute: 20, unknownTime: false,
  placeId: 'seoul', trueSolarTime: true, dayBoundary: 'midnight',
};

async function openPage(opts) {
  const ctx = await browser.newContext({
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    ...opts,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(([a, b]) => {
    const now = Date.now();
    localStorage.setItem('nayun-saju.profiles.v1', JSON.stringify([
      { id: 'p_jiwoo', name: a.name, input: a, createdAt: now, updatedAt: now },
      { id: 'p_doyun', name: b.name, input: b, createdAt: now, updatedAt: now - 1000 },
    ]));
    localStorage.setItem('nayun-saju.active.v1', 'p_jiwoo');
  }, [JIWOO, DOYUN]);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  return { ctx, page, errors };
}

async function tab(page, label) {
  await page.click(`.nav-btn:has-text("${label}")`);
  await page.waitForTimeout(700);
  await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 0 }));
  await page.waitForTimeout(300);
}

/**
 * 문서 안의 요소를 화면 위에서 offset px 지점에 맞춥니다.
 * 웹폰트가 늦게 적용되면 위쪽 높이가 변해 위치가 밀리므로,
 * 폰트 로딩을 기다린 뒤 두 번 맞춥니다.
 */
async function place(page, finder, offset) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  for (let pass = 0; pass < 2; pass += 1) {
    await page.evaluate(([src, off]) => {
      const find = new Function('return (' + src + ')')();
      const el = find();
      const main = document.getElementById('main');
      if (!el || !main) return;
      const top = el.getBoundingClientRect().top - main.getBoundingClientRect().top + main.scrollTop;
      main.scrollTo({ top: Math.max(0, top - off) });
    }, [finder, offset]);
    await page.waitForTimeout(350);
  }
}

const heading = (text) => `() => Array.from(document.querySelectorAll('#main h2')).find((h) => h.textContent.includes(${JSON.stringify(text)}))`;
const cardWith = (text) => `() => Array.from(document.querySelectorAll('#main .card')).find((c) => c.textContent.includes(${JSON.stringify(text)}))`;

async function capture({ prefix, width, height, narrow }) {
  const { ctx, page, errors } = await openPage({ viewport: { width, height } });
  const shots = [];
  const shot = async (n, name) => {
    await page.screenshot({ path: `${OUT}/${prefix}-${n}-${name}.png` });
    shots.push(`${prefix}-${n}-${name}`);
  };

  // 1) 오늘 — 100점 점수판 + 어제 대비 + 점수 근거 3단
  await tab(page, '오늘');
  await shot(1, '오늘-100점');

  // 2) 명식 — 계산 기준 배지 + 사주 원국
  await tab(page, '명식');
  if (narrow) await place(page, heading('사주 원국'), 20);
  await shot(2, '명식');

  // 3) 오행 — 도넛/레이더
  await tab(page, '오행');
  await shot(3, '오행-도넛레이더');

  // 4) 풀이 — 대운 D-day + 대운 타임라인
  await tab(page, '풀이');
  await place(page, `() => document.querySelector('.dday-card')`, narrow ? 70 : 10);
  await shot(4, '풀이-대운Dday');

  // 5) 궁합 — 두 사람 참고 지수 + 판정 배지
  await tab(page, '궁합');
  if (narrow) await place(page, `() => document.querySelector('.compat-result')`, 8);
  await shot(5, '궁합');

  // 6) 프로필 — 저장 프로필 + 계산 설정 + 앱 정보
  await tab(page, '프로필');
  await shot(6, '프로필');

  // 보너스 컷(문서 첨부용)은 큰 화면에서만
  if (!narrow) {
    await place(page, cardWith('앱 버전'), 58);
    await page.screenshot({ path: `${OUT}/bonus-프로필-앱정보-약관.png` });

    await tab(page, '오늘');
    await place(page, heading('시간대별 흐름'), 58);
    await page.screenshot({ path: `${OUT}/bonus-오늘-시간대그래프.png` });

    await tab(page, '프로필');
    await place(page, cardWith('앱 버전'), 58);
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button.link-btn')).find((b) => b.textContent?.includes('이용약관'));
      if (btn) btn.click();
    });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/bonus-약관-모달.png` });
  }

  if (errors.length) console.log(`  ! ${prefix} 콘솔 에러:`, errors.slice(0, 3).join(' | '));
  await ctx.close();
  return shots;
}

const a = await capture({ prefix: 'appstore-6.9', width: 440, height: 956, narrow: false });
const p = await capture({ prefix: 'play', width: 360, height: 640, narrow: true });
console.log('appstore:', a.join(', '));
console.log('play:', p.join(', '));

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
        <div style="font-size:64px;font-weight:800;color:#1F1C18;letter-spacing:-0.03em;line-height:1.1">해무리</div>
        <div style="margin-top:14px;font-size:20px;color:#57514a;line-height:1.5">
          만세력 4기둥 · 오행 · 오늘 100점 · 궁합을<br/>근거와 함께 읽는 사주 앱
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
