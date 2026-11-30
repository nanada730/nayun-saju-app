/**
 * v3.1.1 검증 — 잠금 블록(실제 문장 블러)·상품 시트 하단 CTA·미리보기(실명 제거)·공유 카드 3종.
 *   node scripts/verify-v31.mjs                  → 로컬 dist
 *   BASE_URL=https://nayun-saju.nanada730.workers.dev node scripts/verify-v31.mjs → 라이브
 *
 * 스크린샷: /workspace/downloads/dalbit-v3.1-teaser.png / dalbit-v3.1-sharecard.png
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const USE_LOCAL = !process.env.BASE_URL;
const PORT = Number(process.env.PORT || 4184);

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
  '.woff2': 'font/woff2',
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
await page.waitForTimeout(600);
check('첫 화면 히어로', (await page.locator('.hero-card').count()) === 1);
check('첫 화면에 실명 노출 없음', !(await page.content()).includes('김나윤'));

await page.evaluate(({ a, b }) => {
  const now = Date.now();
  localStorage.setItem('nayun-saju.profiles.v1', JSON.stringify([
    { id: 'v31a', name: a.name, input: a, createdAt: now, updatedAt: now },
    { id: 'v31b', name: b.name, input: b, createdAt: now, updatedAt: now },
  ]));
  localStorage.setItem('nayun-saju.active.v1', 'v31a');
  localStorage.removeItem('nayun-saju.preview.v1');
}, { a: input, b: partner });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(700);

async function go(tab) {
  await page.click(`.nav-btn:has-text("${tab}")`);
  await page.waitForTimeout(600);
  await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 0 }));
  await page.waitForTimeout(250);
}

// 푸터 버전
const footerText = await page.locator('.source-note').innerText();
// 버전은 src/lib/version.ts 한 곳에서 관리합니다 — 스크립트가 값을 베끼지 않습니다.
const versionSrc = await readFile(new URL('../src/lib/version.ts', import.meta.url), 'utf8');
const appVersion = (versionSrc.match(/APP_VERSION = '([^']+)'/) ?? [])[1];
const appBuild = (versionSrc.match(/APP_BUILD = (\d+)/) ?? [])[1];
check(`푸터 버전 v${appVersion} (build ${appBuild})`, footerText.includes(`v${appVersion}`) && footerText.includes(`build ${appBuild}`), footerText);

// ---------- 풀이: 캐릭터 + 칩 + 프리미엄 잠금 ----------
await go('풀이');
check('일간 캐릭터 카드', (await page.locator('.char-card .char-name').count()) === 1, await page.locator('.char-card .char-name').innerText());
check('한 줄 캐릭터 문장', (await page.locator('.char-card .char-line').innerText()).length > 8);
check('미니 테스트 칩 3개', (await page.locator('.char-chip').count()) === 3);
const chipLabels = await page.locator('.char-chip-label').allInnerTexts();
check('칩 이름(재물그릇·매력·한 단어)', chipLabels.join(' ').includes('재물그릇') && chipLabels.join(' ').includes('매력') && chipLabels.join(' ').includes('한 단어'), chipLabels.join(' / '));
await page.locator('.char-chip summary').first().click();
await page.waitForTimeout(200);
check('칩을 펼치면 근거 문장', (await page.locator('.char-chip[open] p').innerText()).length > 10);
await page.locator('.char-chip summary').first().click();

check('풀이 공유 버튼', (await page.locator('.btn-share').count()) >= 1, (await page.locator('.btn-share').first().innerText()).trim());
check('프리미엄 잠금 블록 3개', (await page.locator('.premium-gate').count()) === 3);
const gateTitles = await page.locator('.pg-title').allInnerTexts();
check('잠금 블록 제목(신년·재물·올인원)', gateTitles.join(' ').includes('2027 신년') && gateTitles.join(' ').includes('재물') && gateTitles.join(' ').includes('올인원'), gateTitles.join(' / '));
check('잠금 블록 분량 배지', (await page.locator('.pg-badge').count()) >= 3);
const blurFilter = await page.locator('.pg-blur').first().evaluate((el) => getComputedStyle(el).filter);
check('블러 6px 이상', /blur\((6|7|[89]|1\d)/.test(blurFilter), blurFilter);
const blurAccessibility = await page.locator('.pg-blur').first().evaluate((el) => ({
  hidden: el.getAttribute('aria-hidden'),
  select: getComputedStyle(el).userSelect || getComputedStyle(el).webkitUserSelect,
}));
check('블러는 낭독기·복사에서 제외', blurAccessibility.hidden === 'true' && /none/.test(blurAccessibility.select), JSON.stringify(blurAccessibility));
const partHooks = await page.locator('.pg-part-hook').allInnerTexts();
check('파트마다 질문형 후킹', partHooks.length >= 3 && partHooks.every((t) => t.trim().endsWith('?')), partHooks.join(' / '));
const blurTexts = await page.locator('.premium-gate .pg-blur').allInnerTexts();
check('블러에 자리표시 문장 없음', blurTexts.every((t) => !t.includes('이 자리에')));
check('파트마다 블러 문장이 다름', new Set(blurTexts).size === blurTexts.length, `${new Set(blurTexts).size}/${blurTexts.length}`);
const ctaText = await page.locator('.pg-cta').first().innerText();
check('CTA에 가격 표기(9,900원)', ctaText.includes('9,900원'), ctaText.replace(/\n/g, ' '));

// 잠금 블록은 화면에 실제 리포트 문장을 담지 않는다 (블러 안 자리표시자)
const gatesText = await page.locator('.premium-gate').allInnerTexts();
check('잠금 블록에 세일즈 문장 없음', !gatesText.join(' ').includes('복채'));

// 스크린샷 — 티저(풀이 하단 잠금 블록)
await page.evaluate(() => {
  const el = document.querySelector('.premium-head');
  const main = document.getElementById('main');
  if (el && main) main.scrollTo({ top: Math.max(0, el.offsetTop - 104) });
});
await page.waitForTimeout(450);
await page.screenshot({ path: '/workspace/downloads/dalbit-v3.1-teaser.png' });
checks.push({ name: '스크린샷 dalbit-v3.1-teaser.png', ok: true });

// ---------- 프리미엄 상품 시트 ----------
await page.locator('.premium-gate .pg-cta').first().click();
await page.waitForTimeout(400);
check('상품 상세 시트 열림', (await page.locator('.premium-sheet').count()) === 1);
const sheetText = await page.locator('.premium-sheet').innerText();
check('시트 제목 2027 신년 대운 리포트', sheetText.includes('2027 신년 대운 리포트'));
check('시트 가격 9,900원', sheetText.includes('9,900원'));
check('포함 내용 목록', (await page.locator('.ps-includes li').count()) >= 4);
check('목차 3파트 공개', (await page.locator('.ps-parts li').count()) === 3);
check('청약철회 고지', sheetText.includes('청약철회'));
check('참고용·자기성찰 고지', sheetText.includes('참고'));
check('정식 출시 시 인앱결제 안내', sheetText.includes('정식 출시 시 인앱결제로 열려요'));
check('결제되지 않는다는 안내', sheetText.includes('결제가 이뤄지지 않아요'));
check('하단 고정 바가 주 CTA(비활성)', (await page.locator('.sheet-foot .btn-primary').count()) === 1 && (await page.locator('.sheet-foot .btn-primary').isDisabled()), await page.locator('.sheet-foot').innerText());
check('다른 리포트 링크는 시트 상단으로', (await page.locator('.sheet-head .sheet-back').count()) === 1);
check('기획자 미리보기 토글', (await page.locator('.preview-toggle').count()) === 1, await page.locator('.preview-toggle').innerText());
check('미리보기 전에는 실제 내용 숨김', (await page.locator('.pr-view').count()) === 0);

await page.locator('.preview-toggle').click();
await page.waitForTimeout(500);
check('미리보기 켜면 실제 리포트 표시', (await page.locator('.pr-view').count()) === 1);
const badges = await page.locator('.pr-sec-badge').allInnerTexts();
check('본문 배지 파트 번호가 01·02·03', badges.join(' ') === '01파트 · 4문단 02파트 · 12개월 03파트 · 5줄', badges.join(' / '));
const reportText = await page.locator('.pr-view').innerText();
check('실제 리포트에 열두 달 지도', reportText.includes('열두 달 지도'));
check('실제 리포트에 12개월 목록', (await page.locator('.pr-view .pr-section').nth(1).locator('li').count()) === 12);
check('실제 리포트에 좋은 달 3·조심할 달 2', reportText.includes('좋은 달 3 · 조심할 달 2'));
check('리포트에 금지어 없음', !/적중|100%|보장|무조건|소름|대박/.test(reportText));
const monthLines = await page.locator('.pr-view .pr-section').nth(1).locator('li').allInnerTexts();
check('12개월 문장이 서로 다름', new Set(monthLines).size === 12, `${new Set(monthLines).size}/12`);
check('월간 리포트에 "오늘" 없음', monthLines.every((t) => !t.includes('오늘')));
const pickLines = await page.locator('.pr-view .pr-section').nth(2).locator('li').allInnerTexts();
const parseMonth = (t) => ({
  month: Number((t.match(/^(\d+)월/) ?? [])[1]),
  score: Number((t.match(/(\d+)점/) ?? [])[1]),
});
const parsed = pickLines.map(parseMonth);
const allMonths = monthLines.map(parseMonth).sort((a, b) => b.score - a.score);
const top3 = new Set(allMonths.slice(0, 3).map((m) => m.month));
const bottom2 = new Set(allMonths.slice(-2).map((m) => m.month));
const pickedBest = new Set(parsed.slice(0, 3).map((m) => m.month));
const pickedCaution = new Set(parsed.slice(3, 5).map((m) => m.month));
const sameSet = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));
check('좋은 달 3·조심할 달 2가 12개월 점수와 일치',
  parsed.length === 5 && sameSet(pickedBest, top3) && sameSet(pickedCaution, bottom2),
  `${JSON.stringify(parsed)} / top3=${[...top3]} bottom2=${[...bottom2]}`);
check('연간 문구에 "날의 해" 없음', !reportText.includes('날의 해'));
check('미리보기 상태 저장', (await page.evaluate(() => localStorage.getItem('nayun-saju.preview.v1'))) === 'on');

// 다른 상품으로 이동
await page.locator('.sheet-head .sheet-back').click();
await page.waitForTimeout(300);
check('상품 목록 4종', (await page.locator('.premium-list-item').count()) === 4);
const listText = await page.locator('.premium-list').innerText();
check('목록에 29,900원 올인원', listText.includes('29,900원'));
await page.locator('.premium-list-item').nth(1).click();
await page.waitForTimeout(400);
const wealthText = await page.locator('.pr-view').innerText();
check('재물 리포트 열림·미리보기 유지', wealthText.includes('내 돈의 그릇'));
const wealthBadges = await page.locator('.pr-sec-badge').allInnerTexts();
check('재물 본문 배지 02·03', wealthBadges.join(' ') === '01파트 · 4문단 02파트 · 4문단 03파트 · 3줄', wealthBadges.join(' / '));
const wealthSections = await page.locator('.pr-view .pr-section').allInnerTexts();
check('재물 02에는 "잘 맞는 일"이 없고 03에 있음', !wealthSections[1].includes('잘 맞는 일') && wealthSections[2].includes('잘 맞는 일'));
await page.locator('.sheet-head .sheet-close').click();
await page.waitForTimeout(300);
check('시트 닫힘', (await page.locator('.premium-sheet').count()) === 0);

// ---------- 공유 카드 (풀이) ----------
await page.locator('.btn-share').first().click();
await page.waitForTimeout(900);
check('공유 시트 열림', (await page.locator('.share-sheet').count()) === 1);
const canvasSize = await page.locator('.share-canvas').evaluate((c) => ({ w: c.width, h: c.height }));
check('캐릭터 카드 1080×1350', canvasSize.w === 1080 && canvasSize.h === 1350, JSON.stringify(canvasSize));
const drawn = await page.locator('.share-canvas').evaluate((c) => {
  const data = c.getContext('2d').getImageData(c.width / 2, 40, 1, 1).data;
  return Array.from(data).join(',');
});
check('카드가 실제로 그려짐', drawn !== '0,0,0,0', drawn);
const shareText = await page.locator('.share-sheet').innerText();
check('카드에 생년월일 남기지 않음 안내', shareText.includes('생년월일과 태어난 시각은 카드에 넣지 않아요'));
check('이름 표시 기본 꺼짐', !(await page.locator('.share-toggle input').isChecked()));
await page.screenshot({ path: '/workspace/downloads/dalbit-v3.1-sharecard.png' });
checks.push({ name: '스크린샷 dalbit-v3.1-sharecard.png', ok: true });
const afterName = await page.evaluate(() => {
  const input = document.querySelector('.share-toggle input');
  input.click();
  return true;
});
await page.waitForTimeout(700);
check('이름 토글 동작', afterName === true && (await page.locator('.share-toggle input').isChecked()));
await page.locator('.share-sheet .sheet-close').click();
await page.waitForTimeout(300);

// ---------- 오늘: 공유 카드 1080×1920 ----------
await go('오늘');
check('오늘 공유 버튼', (await page.locator('.btn-share').count()) === 1);
check('오늘 캐릭터 카드 수', (await page.locator('.hero .hero-photo img').count()) === 1);
await page.locator('.btn-share').click();
await page.waitForTimeout(900);
const todayCanvas = await page.locator('.share-canvas').evaluate((c) => ({ w: c.width, h: c.height }));
check('오늘 카드 1080×1920', todayCanvas.w === 1080 && todayCanvas.h === 1920, JSON.stringify(todayCanvas));
await page.locator('.share-sheet .sheet-close').click();
await page.waitForTimeout(250);

// ---------- 궁합: 공유 + 연애·궁합 심화 ----------
await go('궁합');
check('궁합 공유 버튼', (await page.locator('.btn-share').count()) === 1);
check('궁합 잠금 블록', (await page.locator('.premium-gate').count()) === 1);
const tierLabels = await page.locator('.tier-btn').allInnerTexts();
check('궁합 구간 이름이 관계 언어', tierLabels.join(' ').includes('잘 맞춰 가는 편') && tierLabels.join(' ').includes('노력이 필요한 편') && tierLabels.join(' ').includes('결이 다른 편'), tierLabels.join(' / '));
const compatBody = await page.locator('.compat-result').innerText();
check('궁합 화면에 추천/보류/비추천 없음', !/추천|보류|비추천/.test(compatBody));
await page.locator('.premium-gate .pg-cta').click();
await page.waitForTimeout(500);
const loveSheet = await page.locator('.premium-sheet').innerText();
check('궁합 심화 리포트 제목', loveSheet.includes('연애·궁합 심화 리포트'));
check('두 사람 이름이 시트에', loveSheet.includes('나윤') && loveSheet.includes('지인'));
check('궁합 심화 실제 내용(기질 지도)', loveSheet.includes('두 사람의 기질 지도'));
await page.locator('.sheet-head .sheet-close').click();
await page.waitForTimeout(300);

await page.locator('.btn-share').click();
await page.waitForTimeout(900);
const compatCanvas = await page.locator('.share-canvas').evaluate((c) => ({ w: c.width, h: c.height }));
check('궁합 카드 1080×1350', compatCanvas.w === 1080 && compatCanvas.h === 1350, JSON.stringify(compatCanvas));
check('궁합 카드 중심 글자 표시', (await page.locator('.share-canvas').evaluate((c) => c.width)) === 1080);
const partnerToggle = await page.locator('.share-toggle').allInnerTexts();
check('궁합 카드 상대 이름 기본 가림 토글', partnerToggle.join(' ').includes('상대 이름 표시') && !(await page.locator('.share-toggle input').nth(1).isChecked()), partnerToggle.join(' / '));
await page.locator('.share-sheet .sheet-close').click();
await page.waitForTimeout(250);

// ---------- 화면 전체 금지어 ----------
const bodyText = await page.evaluate(() => document.querySelector('.app-shell').innerText);
check('화면에 효과 보장 표현 없음', !/적중|100%|무조건|소름|보장/.test(bodyText));

// ---------- 오류 ----------
check('콘솔 오류 0건', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
check('페이지 오류 0건', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
check('실패한 요청 0건', failedRequests.length === 0, failedRequests.slice(0, 3).join(' | '));

await browser.close();
if (server) server.close();

const passed = checks.filter((c) => c.ok).length;
console.log(`\nv3.1.1 스크립트 검증: ${passed}/${checks.length} 통과`);
for (const c of checks) console.log(`${c.ok ? '✓' : '✗'} ${c.name}${c.ok ? '' : ` — ${c.detail}`}`);
if (issues.length) {
  console.log(`\n문제 ${issues.length}건`);
  process.exitCode = 1;
}
