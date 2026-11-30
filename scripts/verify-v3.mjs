/**
 * v3.0 검증 — 캐릭터·카드 UI, 네 가지 질문 카드, 오늘 딱 이것만, 궁합 관계 예시.
 *   node scripts/verify-shots.mjs → 로컬 dist
 *   BASE_URL=https://nayun-saju.nanada730.workers.dev node scripts/verify-v3.mjs → 라이브
 *
 * 스크린샷: downloads/dalbit-v3-today.png / -reading.png / -compat.png
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const USE_LOCAL = !process.env.BASE_URL;
const PORT = Number(process.env.PORT || 4182);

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

const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
const ctx = await browser.newContext({
  locale: 'ko-KR', timezoneId: 'Asia/Seoul', viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
});
const page = await ctx.newPage();

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
page.on('requestfailed', (r) => { if (!r.url().includes('favicon')) failedRequests.push(`${r.url()} ${r.failure()?.errorText}`); });

const checks = [];
const issues = [];
function check(name, ok, detail = '') {
  checks.push({ name, ok, detail });
  if (!ok) issues.push(`${name}${detail ? ` — ${detail}` : ''}`);
}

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

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(700);

// ---------- 첫 화면 ----------
const heroImg = page.locator('.hero-card .hero-photo img');
check('첫 화면 히어로 캐릭터', (await heroImg.count()) === 1 && (await heroImg.evaluate((el) => el.naturalWidth > 0)));
check('첫 화면 말풍선', (await page.locator('.hero-card .hero-bubble').innerText()).length > 3, await page.locator('.hero-card .hero-bubble').innerText());
check('히어로 배경이 딥네이비', (await page.locator('.hero-card').evaluate((el) => getComputedStyle(el).backgroundImage)).includes('gradient'));
check('오행 배지 팔레트(목 에메랄드)', (await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--el-mok').trim())) === '#2e9e7a');
check('하단 내비 숨김(첫 화면)', (await page.locator('.bottom-nav').count()) === 0);

// ---------- 프로필 2명 심기 ----------
await page.evaluate(({ a, b }) => {
  const now = Date.now();
  localStorage.setItem('nayun-saju.profiles.v1', JSON.stringify([
    { id: 'v3a', name: a.name, input: a, createdAt: now, updatedAt: now },
    { id: 'v3b', name: b.name, input: b, createdAt: now, updatedAt: now },
  ]));
  localStorage.setItem('nayun-saju.active.v1', 'v3a');
}, { a: input, b: partner });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(700);

const TERMS = /비견|겁재|식신|상관|편재|정재|편관|정관|편인|정인|신살/;

/** 열려 있지 않은 접기(근거) 안을 뺀 본문 글자 */
async function mainText() {
  return page.evaluate(() => {
    const main = document.getElementById('main');
    const clone = main.cloneNode(true);
    // 잠금 티저(.premium-gate)의 블러는 v3.1부터 '실제 유료 본문 첫 두 줄'이라 십성 이름이 들어갑니다.
    // 무료 본문 검사에서는 잠금 티저를 뺍니다 (aria-hidden · user-select:none · 복사 차단).
    clone.querySelectorAll('details:not([open]), .why-body, .rule-list, .premium-gate').forEach((n) => n.remove());
    return clone.innerText.replace(/\s+/g, ' ');
  });
}

async function go(tab) {
  await page.click(`.nav-btn:has-text("${tab}")`);
  await page.waitForTimeout(650);
  await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 0 }));
  await page.waitForTimeout(300);
}

// ---------- 명식 ----------
await go('명식');
check('명식 히어로 캐릭터', (await page.locator('.hero .hero-photo img').count()) === 1);
check('명식 4기둥', (await page.locator('.pillar').count()) === 4);
check('기본 명식에는 십성 이름 없음', (await page.locator('.pillar-god').count()) === 0);
check('오행 배지 표시', (await page.locator('.pillar .el-badge').count()) === 8);
check('전문 용어 접기', (await page.locator('.tech-toggle').count()) === 1);
check('명식 본문에 명리 용어 없음', !TERMS.test(await mainText()));
await page.click('.tech-toggle');
await page.waitForTimeout(250);
check('접기 열면 지장간·12운성 표시', (await page.locator('.pillar-hidden .hrow').count()) >= 6 && (await page.locator('.pillar-stage').count()) === 4);
await page.click('.tech-toggle');
await page.waitForTimeout(200);

// ---------- 풀이 ----------
await go('풀이');
const qTitles = await page.locator('.q-title').allInnerTexts();
check('풀이 네 가지 질문 카드', qTitles.length === 4, qTitles.join(' / '));
check('질문 1 나는 어떤 사람?', qTitles[0].includes('나는 어떤 사람'));
check('질문 2 돈과 일', qTitles[1].includes('돈과 일'));
check('질문 3 연애와 인간관계', qTitles[2].includes('연애와 인간관계'));
check('질문 4 대운 & 올해', qTitles[3].includes('대운') && qTitles[3].includes('올해'));
check('겉모습·속마음 두 칸', (await page.locator('.split-box').count()) === 2);
check('팩폭(솔직한 약점) 줄', (await page.locator('.q-line.weak').count()) >= 2);
check('다정한 한 마디', (await page.locator('.tender-note').count()) >= 1);
check('왜? 접기 버튼', (await page.locator('.why-toggle').count()) >= 3);
check('달릴 때/다질 때 한 줄 결론', /달릴 때|다질 때/.test(await page.locator('.season-card').innerText()), await page.locator('.season-card .season-badge').innerText());
check('풀이 본문에 명리 용어 없음', !TERMS.test(await mainText()), (await mainText()).slice(0, 160));
await page.screenshot({ path: '/workspace/downloads/dalbit-v3-reading.png' });
checks.push({ name: '스크린샷 dalbit-v3-reading.png', ok: true });

// 왜? 를 열면 근거가 보인다
await page.locator('.why-toggle').first().click();
await page.waitForTimeout(250);
check('왜? 근거 펼침(십성 표기)', (await page.locator('.why-body').first().innerText()).includes('일간'), (await page.locator('.why-body').first().innerText()).slice(0, 80));
await page.locator('.why-toggle').first().click();
await page.waitForTimeout(200);

// ---------- 오행 ----------
await go('오행');
check('오행 히어로 배지 5개', (await page.locator('.el-hero-badge').count()) === 5);
check('오행 막대 5개', (await page.locator('.el-row').count()) === 5);
check('오행 도넛', (await page.locator('.donut circle[stroke-dasharray]').count()) >= 2);
check('오행 본문에 명리 용어 없음', !TERMS.test(await mainText()));

// ---------- 오늘 ----------
await go('오늘');
check('오늘 히어로 캐릭터', (await page.locator('.hero .hero-photo img').count()) === 1);
const bubble = await page.locator('.hero-bubble').innerText();
check('오늘 말풍선 "오늘은 이런 날이에요"', bubble.includes('오늘은 이런 날이에요'), bubble);
check('오늘 점수 0~100', (await page.locator('.big-score b').count()) === 1, await page.locator('.big-score b').innerText());
check('해볼 1가지·피할 1가지 카드', (await page.locator('.action-row.do').count()) === 1 && (await page.locator('.action-row.avoid').count()) === 1);
check('피할 것은 피하는 말로', (await page.locator('.action-row.avoid p').innerText()).includes('피하세요'));
check('30일 캘린더 30칸', (await page.locator('.cal-cell').count()) === 30);
check('시간대 6구간', (await page.locator('.flow-label').count()) === 6);
check('오늘 조언 최대 2개', (await page.locator('.advice-list li').count()) <= 2 && (await page.locator('.advice-list li').count()) >= 1);
check('오늘 본문에 명리 용어 없음', !TERMS.test(await mainText()), (await mainText()).slice(0, 160));
await page.screenshot({ path: '/workspace/downloads/dalbit-v3-today.png' });
checks.push({ name: '스크린샷 dalbit-v3-today.png', ok: true });

// ---------- 궁합 ----------
await go('궁합');
check('궁합 히어로 캐릭터(두 마리)', (await page.locator('.hero .hero-photo img').count()) === 1);
check('궁합 점수', (await page.locator('.compat-score b').count()) === 1, await page.locator('.compat-score b').innerText());
check('판정 배지 하나', (await page.locator('.compat-verdict-badge').count()) === 1);
check('대화 템포', (await page.locator('.hint').count()) === 3);
const hintTitles = await page.locator('.hint b').allInnerTexts();
check('서운해지는 포인트·화해 팁', hintTitles.join(' ').includes('서운') && hintTitles.join(' ').includes('화해'), hintTitles.join(' / '));
check('잘 맞는 점/부딪히는 지점', (await page.locator('.compat-list.chem li').count()) >= 1 && (await page.locator('.compat-list.tension li').count()) >= 1);
const compatText = [
  await page.locator('.hint-card').innerText(),
  await page.locator('.compat-list.chem').innerText(),
  await page.locator('.compat-list.tension').innerText(),
  await page.locator('.compat-verdict').innerText(),
  await page.locator('.tier-guide').first().innerText(),
].join(' ');
check('단정·결혼 날짜 표현 없음(궁합 문장)', !/반드시|결혼 날짜/.test(compatText), compatText.slice(0, 120));
check('궁합 본문에 명리 용어 없음', !TERMS.test(await mainText()));
await page.screenshot({ path: '/workspace/downloads/dalbit-v3-compat.png' });
checks.push({ name: '스크린샷 dalbit-v3-compat.png', ok: true });

// ---------- 프로필 ----------
await go('프로필');
check('프로필 목록 2명', (await page.locator('.profile-item').count()) === 2);
const versionSrc = (await readFile(new URL('../src/lib/version.ts', import.meta.url), 'utf8'));
const appVersion = (versionSrc.match(/APP_VERSION = '([^']+)'/) ?? [])[1];
check(`앱 버전 ${appVersion}`, (await page.locator('.app-main').innerText()).includes(appVersion));

// ---------- 캐릭터 자산 ----------
for (const f of ['today', 'reading', 'compat']) {
  const r = await page.request.get(`${BASE}/illustrations/${f}.webp`);
  check(`캐릭터 ${f}.webp`, r.status() === 200, `status ${r.status()}`);
}

// ---------- 내비 도크 ----------
const navStyle = await page.locator('.bottom-nav').evaluate((el) => {
  const s = getComputedStyle(el);
  return { radius: parseFloat(s.borderTopLeftRadius), shadow: s.boxShadow, cols: s.gridTemplateColumns.split(' ').length };
});
check('내비가 둥근 독(dock) 형태', navStyle.radius >= 16 && navStyle.cols === 6 && navStyle.shadow !== 'none', JSON.stringify(navStyle));

// ---------- 데스크톱 ----------
await page.setViewportSize({ width: 1440, height: 900 });
await go('오늘');
check('데스크톱 소개 패널', await page.locator('.intro-panel').isVisible());
const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
check('가로 스크롤 없음(데스크톱)', overflow);
await page.screenshot({ path: '/workspace/downloads/dalbit-v3-desktop.png' });

check('콘솔 에러 0건', consoleErrors.length === 0, consoleErrors.join(' | '));
check('페이지 에러 0건', pageErrors.length === 0, pageErrors.join(' | '));
check('실패한 요청 0건', failedRequests.length === 0, failedRequests.join(' | '));

await ctx.close();
await browser.close();
if (server) await new Promise((resolve) => server.close(resolve));

const passed = checks.filter((c) => c.ok).length;
console.log(`\n=== ${USE_LOCAL ? '로컬(dist)' : '라이브'} v3 검증: ${passed}/${checks.length} 통과 ===`);
for (const c of checks) console.log(`${c.ok ? '✓' : '✗'} ${c.name}${c.detail ? ` — ${c.detail}` : ''}`);
if (issues.length) {
  console.log('\n문제:');
  for (const i of issues) console.log(' -', i);
  process.exit(1);
}
console.log('\n모든 v3 검증 통과');
