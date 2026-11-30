/**
 * v2.0 기능 5종 클릭 검증 — 로컬(dist) 또는 라이브 URL.
 *   node scripts/verify-v2.mjs
 *   BASE_URL=https://nayun-saju.nanada730.workers.dev node scripts/verify-v2.mjs
 * 스크린샷: downloads/nayun-saju-v2-today.png / -elements.png / -compat.png / -reading.png
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const USE_LOCAL = !process.env.BASE_URL;
const PORT = Number(process.env.PORT || 4179);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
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

const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const ctx = await browser.newContext({
  locale: 'ko-KR',
  timezoneId: 'Asia/Seoul',
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
});
const page = await ctx.newPage();

const consoleErrors = [];
const pageErrors = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300));
});
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));

const checks = [];
const issues = [];
function check(name, ok, detail = '') {
  checks.push({ name, ok, detail });
  if (!ok) issues.push(`${name}${detail ? ` — ${detail}` : ''}`);
}
const shot = async (name) => {
  await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 0 }));
  await page.waitForTimeout(400);
  const path = `/workspace/downloads/${name}`;
  await page.screenshot({ path });
  checks.push({ name: `스크린샷 ${name}`, ok: true, detail: path });
  return path;
};

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(700);

// ---------- 신뢰 배지 (기능 5) ----------
check('첫 화면 시각 몰라도 OK 배지', (await page.locator('.hero-badge').innerText()).includes('시각 몰라도 OK'));
check('하단 고정 신뢰 배지 3개', (await page.locator('.trust-bar .trust-chip').count()) === 3, (await page.locator('.trust-bar').innerText()).replace(/\n/g, ' | '));
const trustText = await page.locator('.trust-bar').innerText();
check('신뢰 배지 문구', trustText.includes('광고 없음') && trustText.includes('시각 몰라도 OK') && trustText.includes('계산 규칙표 v2.2'));

// ---------- 프로필 2명 만들기 ----------
async function addProfile({ name, year, month, day, hour, minute, unknown }) {
  if ((await page.locator('button:has-text("프로필 추가하기")').count()) > 0) {
    await page.click('button:has-text("프로필 추가하기")');
  } else if ((await page.locator('.profile-chip.add').count()) > 0) {
    await page.click('.profile-chip.add');
  }
  await page.waitForTimeout(400);
  await page.fill('#f-name', name);
  await page.selectOption('select[aria-label="출생 연도"]', String(year));
  await page.selectOption('select[aria-label="출생 월"]', String(month));
  await page.selectOption('select[aria-label="출생 일"]', String(day));
  if (unknown) {
    await page.click('input[aria-label="태어난 시각 모름"]');
  } else {
    await page.selectOption('select[aria-label="출생 시"]', String(hour));
    await page.selectOption('select[aria-label="출생 분"]', String(minute));
  }
  await page.click('button:has-text("사주 보기")');
  await page.waitForTimeout(600);
}

await addProfile({ name: '나', year: 1990, month: 5, day: 15, hour: 14, minute: 30, unknown: false });
await page.click('.nav-btn:has-text("프로필")');
await page.waitForTimeout(300);
await addProfile({ name: '엄마', year: 1965, month: 3, day: 2, unknown: true });
check('프로필 2명 저장', (await page.locator('.profile-chip:not(.add)').count()) === 2);

// ---------- 1. 오늘 100점 카드 + 시간대 그래프 + 30일 캘린더 ----------
await page.click('.nav-btn:has-text("오늘")');
await page.waitForTimeout(700);
const score = Number((await page.locator('.big-score b').textContent()) ?? '');
check('1) 100점 카드 노출', Number.isFinite(score) && score >= 0 && score <= 100, `score=${score}`);
check('1) 어제 대비 변화량', (await page.locator('.score-delta').innerText()).includes('어제보다'));
check('1) 한 줄 결론', ((await page.locator('.conclusion').innerText()).length) > 8, await page.locator('.conclusion').innerText());
check('1) 근거 3단 배지', (await page.locator('.basis-step').count()) === 3, (await page.locator('.basis-chain').innerText()).replace(/\n/g, ' | '));
check('1) 6구간 시간대 그래프', (await page.locator('.flow-label').count()) === 6, `labels=${await page.locator('.flow-label').count()}`);
check('1) 시간대 그래프 점 6개', (await page.locator('.flow-chart circle').count()) === 6);
check('1) 30일 캘린더 칩', (await page.locator('.cal-cell').count()) === 30, `cells=${await page.locator('.cal-cell').count()}`);
const detailBefore = await page.locator('.cal-detail-head b').innerText();
await page.locator('.cal-cell').nth(7).click();
await page.waitForTimeout(300);
const detailAfter = await page.locator('.cal-detail-head b').innerText();
check('1) 캘린더 날짜 탭 → 그날 운세', detailBefore !== detailAfter, `${detailBefore} → ${detailAfter}`);
check('1) 캘린더 상세 점수', /점/.test(await page.locator('.cal-detail .chip').innerText()), await page.locator('.cal-detail .chip').innerText());
await shot('nayun-saju-v2-today.png');

// ---------- 2. 오행 도넛 + 오각 레이더 ----------
await page.click('.nav-btn:has-text("오행")');
await page.waitForTimeout(700);
check('2) 오행 도넛 차트', (await page.locator('.donut circle[stroke-dasharray]').count()) >= 3, `segments=${await page.locator('.donut circle[stroke-dasharray]').count()}`);
check('2) 오각 레이더 차트', (await page.locator('.radar polygon').count()) >= 5, `polygons=${await page.locator('.radar polygon').count()}`);
check('2) 레이더 5축 라벨', (await page.locator('.radar-label').count()) === 5);
check('2) 오행별 많음/적음 + 비유', (await page.locator('.el-poem').count()) === 5 && (await page.locator('.el-poem .metaphor').count()) === 5);
const poemText = await page.locator('.el-poem').first().innerText();
check('2) 오행 한 마디·보완 문장', /많아요|적어요|딱 좋아요|많음|적음|균형/.test(poemText) && poemText.includes('보완:'), poemText.replace(/\n/g, ' | ').slice(0, 120));
await shot('nayun-saju-v2-elements.png');

// ---------- 3. 대운 D-day + 타임라인 + 올해 세운 ----------
await page.click('.nav-btn:has-text("풀이")');
await page.waitForTimeout(700);
check('3) 풀이 상단 한 줄 결론', ((await page.locator('.conclusion-title').innerText()).length) > 10);
check('3) 왜? 접기 토글(카드마다)', (await page.locator('.why-toggle').count()) >= 3, `toggles=${await page.locator('.why-toggle').count()}`);
await page.click('.why-toggle');
await page.waitForTimeout(300);
check('3) 왜? 근거 펼침', await page.locator('.why-body').isVisible());
check('3) 다음 대운 D-day 카드', /^D[-+]/.test(await page.locator('.dday-num').innerText()), await page.locator('.dday-num').innerText());
check('3) 대운 타임라인 구간', (await page.locator('.tl-item').count()) >= 9, `items=${await page.locator('.tl-item').count()}`);
check('3) 올해 세운 카드', (await page.locator('.year-hanja').innerText()).length === 2 && /\d{4}년/.test(await page.locator('.year-title').innerText()), await page.locator('.year-title').innerText());
await shot('nayun-saju-v2-reading.png');

// ---------- 4. 저장 프로필 2명 궁합 ----------
await page.click('.nav-btn:has-text("궁합")');
await page.waitForTimeout(700);
check('4) 궁합 메뉴 진입', (await page.locator('.compat-pickers').count()) === 1);
check('4) 프로필 선택 2개', (await page.locator('.compat-pickers select').count()) === 2);
const opts = await page.locator('.compat-pickers select').first().locator('option').allTextContents();
check('4) 저장 프로필 선택지', opts.includes('나') && opts.includes('엄마'), opts.join(','));
const compatScore = Number(await page.locator('.compat-score b').innerText());
check('4) 100점 궁합 점수', compatScore >= 5 && compatScore <= 99, `score=${compatScore}`);
check('4) 궁합 구간 3버튼', (await page.locator('.tier-btn').count()) === 3);
const computedTier = await page.locator('.tier-btn.computed').innerText();
check('4) 구간 표시', /잘 맞춰 가는 편|노력이 필요한 편|결이 다른 편/.test(computedTier), computedTier.replace(/\n/g, ' '));
await shot('nayun-saju-v2-compat.png');
await page.locator('.tier-btn', { hasText: '노력이 필요한 편' }).click();
await page.waitForTimeout(250);
check('4) 3버튼 클릭 반응', (await page.locator('.tier-btn.active').innerText()).includes('노력이 필요한 편'));
check('4) 케미 포인트', (await page.locator('.compat-list.chem li').count()) >= 1, `chem=${await page.locator('.compat-list.chem li').count()}`);
check('4) 부딪히는 지점 영역', (await page.locator('.section-title:has-text("부딪히는 지점")').count()) === 1);
check('4) 한 줄 판정 + 참고 고지', (await page.locator('.compat-verdict').innerText()).length > 10 && (await page.locator('.app-main').innerText()).includes('참고 자료'));

// 직접 입력 모드
await page.selectOption('select[aria-label="궁합 첫 번째 사람"]', 'direct');
await page.waitForTimeout(300);
check('4) 직접 입력 폼', await page.locator('#ca-name').isVisible());
await page.fill('#ca-name', '지수');
await page.selectOption('select[aria-label="첫 번째 사람 출생 연도"]', '1995');
await page.selectOption('select[aria-label="첫 번째 사람 출생 월"]', '8');
await page.selectOption('select[aria-label="첫 번째 사람 출생 일"]', '20');
await page.waitForTimeout(400);
check('4) 직접 입력으로도 궁합 계산', (await page.locator('.compat-score b').count()) === 1, await page.locator('.compat-score b').innerText());

// ---------- 5. 콘솔/에러 ----------
check('콘솔 에러 0건', consoleErrors.length === 0, consoleErrors.join(' | '));
check('페이지 에러 0건', pageErrors.length === 0, pageErrors.join(' | '));

await ctx.close();
await browser.close();
if (server) await new Promise((resolve) => server.close(resolve));

const passed = checks.filter((c) => c.ok).length;
console.log(`\n=== ${USE_LOCAL ? '로컬(dist)' : '라이브'} v2.0 검증: ${passed}/${checks.length} 통과 ===`);
for (const c of checks) console.log(`${c.ok ? '✓' : '✗'} ${c.name}${c.detail ? ` — ${c.detail}` : ''}`);
if (issues.length) {
  console.log('\n문제:');
  for (const i of issues) console.log(' -', i);
  process.exit(1);
}
console.log('\n모든 v2.0 검증 통과');
