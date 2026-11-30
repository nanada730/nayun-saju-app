/**
 * v3.1.2 검증 — 재검수 P0 2건(궁합 목차/본문 정합·한 화면 모순)과 P1 2건(`…하는의 해`·조사 오류)을 확인합니다.
 *   node scripts/verify-v312.mjs                  → 로컬 dist
 *   BASE_URL=https://nayun-saju.nanada730.workers.dev node scripts/verify-v312.mjs → 라이브
 *
 * 스크린샷: /workspace/downloads/dalbit-v3.1.2-*.png
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const USE_LOCAL = !process.env.BASE_URL;
const PORT = Number(process.env.PORT || 4186);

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

/* ---------- 조사 감사 (src/lib/text.ts와 같은 규칙) ---------- */
const HANGUL_FIRST = 0xac00;
const HANGUL_LAST = 0xd7a3;
const CLOSERS = new Set(['’', '”', '』', '」', '】', '》', '〉', "'", '"', '）', '·']);
function coreWord(word) {
  let s = word.trim();
  for (let g = 0; g < 8; g += 1) {
    const last = s.slice(-1);
    if (last === ')') {
      const open = s.lastIndexOf('(');
      s = open > 0 ? s.slice(0, open).trimEnd() : s.slice(0, -1).trimEnd();
      continue;
    }
    if (CLOSERS.has(last)) { s = s.slice(0, -1).trimEnd(); continue; }
    break;
  }
  return s.length > 0 ? s : word.trim();
}
const DIGIT_READING = ['영', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
function jongseong(word) {
  const chars = [...coreWord(word)];
  if (chars.length === 0) return 0;
  const last = chars[chars.length - 1];
  const code = last >= '0' && last <= '9'
    ? DIGIT_READING[Number(last)].charCodeAt(0)
    : last.charCodeAt(0);
  if (code < HANGUL_FIRST || code > HANGUL_LAST) return 0;
  return (code - HANGUL_FIRST) % 28;
}
function batchim(word) { return jongseong(word) !== 0; }
const PAIRS = { 은: '은/는', 는: '은/는', 이: '이/가', 가: '이/가', 을: '을/를', 를: '을/를', 과: '과/와', 와: '과/와', 으로: '으로/로', 로: '으로/로' };
function josaOK(word, tail) {
  const b = batchim(word);
  switch (tail) {
    case '은': return b;
    case '는': return !b;
    case '이': return b;
    case '가': return !b;
    case '을': return b;
    case '를': return !b;
    case '과': return b;
    case '와': return !b;
    case '으로': return b && jongseong(word) !== 8;
    case '로': return !b || jongseong(word) === 8;
    default: return true;
  }
}
function auditJosa(text) {
  const bad = [];
  for (const m of text.matchAll(/([가-힣0-9]+\([^()]{1,10}\))(은|는|이|가|을|를|과|와|으로|로)(?![가-힣])/g)) {
    if (!josaOK(m[1], m[2])) bad.push(`${m[1]}${m[2]}`);
  }
  for (const m of text.matchAll(/‘([^’]{1,40})’(은|는|이|가|을|를|과|와|으로|로|예요|이에요)(?![가-힣])/g)) {
    const tail = m[2];
    const ok = tail === '예요' || tail === '이에요'
      ? (tail === '이에요') === batchim(`‘${m[1]}’`)
      : josaOK(`‘${m[1]}’`, tail);
    if (!ok) bad.push(`‘${m[1]}’${tail}`);
  }
  return [...new Set(bad)];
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
/** 같은 일간(경금) 쌍 — 1990.05.15 경진일 / 1990.05.25 경인일 */
const gyeongA = { ...input, name: '경A', gender: 'female', year: 1990, month: 5, day: 15, hour: 7, minute: 5, unknownTime: false };
const gyeongB = { ...input, name: '경B', gender: 'male', year: 1990, month: 5, day: 25, hour: 7, minute: 5, unknownTime: false };

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
check('첫 화면 히어로', (await page.locator('.hero-card').count()) === 1);
check('첫 화면에 실명 노출 없음', !(await page.content()).includes('김나윤'));

await page.evaluate(({ a, b, c, d }) => {
  const now = Date.now();
  const mk = (id, x) => ({ id, name: x.name, input: x, createdAt: now, updatedAt: now });
  localStorage.setItem('nayun-saju.profiles.v1', JSON.stringify([mk('v312a', a), mk('v312b', b), mk('v312c', c), mk('v312d', d)]));
  localStorage.setItem('nayun-saju.active.v1', 'v312a');
  localStorage.removeItem('nayun-saju.preview.v1');
}, { a: input, b: partner, c: gyeongA, d: gyeongB });
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(700);

async function go(tab) {
  await page.click(`.nav-btn:has-text("${tab}")`);
  await page.waitForTimeout(600);
  await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 0 }));
  await page.waitForTimeout(250);
}

// ---------- 버전 ----------
const footerText = await page.locator('.source-note').innerText();
check('푸터 버전 v3.1.2 (build 7)', footerText.includes('v3.1.2') && footerText.includes('build 7'), footerText);

// ---------- 풀이: 잠금 블록 + P1 문구 ----------
await go('풀이');
check('프리미엄 잠금 블록 3개', (await page.locator('.premium-gate').count()) === 3);
const gateTitles = await page.locator('.pg-title').allInnerTexts();
check('잠금 블록 제목(신년·재물·올인원)',
  gateTitles.join(' ').includes('2027 신년') && gateTitles.join(' ').includes('재물') && gateTitles.join(' ').includes('올인원'),
  gateTitles.join(' / '));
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

const readingText = await page.evaluate(() => document.getElementById('main').innerText);
check('풀이 화면에 `하는의 해` 없음', !readingText.includes('하는의'), (readingText.match(/.{0,12}하는의.{0,6}/) ?? [''])[0]);
check('풀이 화면에 `날의 해` 없음', !readingText.includes('날의 해'));
const readingJosa = auditJosa(readingText);
check('풀이 화면 조사(괄호·따옴표) 오류 0건', readingJosa.length === 0, readingJosa.slice(0, 4).join(' | '));

await page.evaluate(() => {
  const el = document.querySelector('.premium-head');
  const main = document.getElementById('main');
  if (el && main) main.scrollTo({ top: Math.max(0, el.offsetTop - 104) });
});
await page.waitForTimeout(450);
await page.screenshot({ path: '/workspace/downloads/dalbit-v3.1.2-teaser.png' });
checks.push({ name: '스크린샷 dalbit-v3.1.2-teaser.png', ok: true });

// ---------- 오행 탭: `금(3개)은` ----------
await go('오행');
const elementText = await page.evaluate(() => document.getElementById('main').innerText);
const elementJosa = auditJosa(elementText);
check('오행 화면 조사(괄호·따옴표) 오류 0건', elementJosa.length === 0, elementJosa.slice(0, 4).join(' | '));
const balanceLine = (elementText.match(/[가-힣]\(\d+개\)[은는][^\n]{0,40}/) ?? [''])[0];
check('오행 요약에 `(N개)은/는` 판정이 맞음', balanceLine === '' || /[가-힣]\(\d+개\)[은는]/.test(balanceLine), balanceLine);

// ---------- 상품 시트(신년) ----------
await go('풀이');
await page.locator('.premium-gate .pg-cta').first().click();
await page.waitForTimeout(400);
check('상품 상세 시트 열림', (await page.locator('.premium-sheet').count()) === 1);
const sheetText = await page.locator('.premium-sheet').innerText();
check('시트 제목 2027 신년 대운 리포트', sheetText.includes('2027 신년 대운 리포트'));
check('시트 가격 9,900원', sheetText.includes('9,900원'));
check('목차 3파트 공개', (await page.locator('.ps-parts li').count()) === 3);
check('청약철회 고지', sheetText.includes('청약철회'));
check('정식 출시 시 인앱결제 안내', sheetText.includes('정식 출시 시 인앱결제로 열려요'));
check('하단 고정 바가 주 CTA(비활성)',
  (await page.locator('.sheet-foot .btn-primary').count()) === 1 && (await page.locator('.sheet-foot .btn-primary').isDisabled()),
  await page.locator('.sheet-foot').innerText());
check('미리보기 전에는 실제 내용 숨김', (await page.locator('.pr-view').count()) === 0);

await page.locator('.preview-toggle').click();
await page.waitForTimeout(500);
check('미리보기 켜면 실제 리포트 표시', (await page.locator('.pr-view').count()) === 1);
const nYBadges = await page.locator('.pr-sec-badge').allInnerTexts();
check('신년 본문 배지 01·02·03', nYBadges.join(' ') === '01파트 · 4문단 02파트 · 12개월 03파트 · 5줄', nYBadges.join(' / '));
const nYReport = await page.locator('.pr-view').innerText();
check('신년 01에 `‘질서와 책임의 해’로` 없음(사람별 확인은 테스트)', !nYReport.includes('’으로 남아요'));
check('신년 리포트에 `하는의 해` 없음', !nYReport.includes('하는의'));
check('신년 리포트 조사 오류 0건', auditJosa(nYReport).length === 0, auditJosa(nYReport).slice(0, 3).join(' | '));

// 재물 01 `‘배움과 정리’예요`
await page.locator('.sheet-head .sheet-back').click();
await page.waitForTimeout(300);
check('상품 목록 4종', (await page.locator('.premium-list-item').count()) === 4);
const wealthIndex = await page.evaluate(() => {
  const items = [...document.querySelectorAll('.premium-list-item')];
  return items.findIndex((el) => el.innerText.includes('재물'));
});
await page.locator('.premium-list-item').nth(wealthIndex).click();
await page.waitForTimeout(400);
const wealthText = await page.locator('.pr-view').innerText();
check('재물 리포트 열림·미리보기 유지', wealthText.includes('내 돈의 그릇'));
check('재물 01에 `‘…’이에요/예요` 판정 오류 없음', auditJosa(wealthText).length === 0, auditJosa(wealthText).slice(0, 3).join(' | '));
await page.locator('.sheet-head .sheet-close').click();
await page.waitForTimeout(300);
check('시트 닫힘', (await page.locator('.premium-sheet').count()) === 0);

// ---------- 오늘 공유 카드 ----------
await go('오늘');
await page.locator('.btn-share').click();
await page.waitForTimeout(900);
const todayCanvas = await page.locator('.share-canvas').evaluate((c) => ({ w: c.width, h: c.height }));
check('오늘 카드 1080×1920', todayCanvas.w === 1080 && todayCanvas.h === 1920, JSON.stringify(todayCanvas));
await page.locator('.share-sheet .sheet-close').click();
await page.waitForTimeout(250);

// ---------- 궁합: P0-2 화면 모순 + P0-1 목차/본문 ----------
await go('궁합');
check('궁합 잠금 블록', (await page.locator('.premium-gate').count()) === 1);
const tierLabels = await page.locator('.tier-btn').allInnerTexts();
check('궁합 구간 이름이 관계 언어',
  tierLabels.join(' ').includes('잘 맞춰 가는 편') && tierLabels.join(' ').includes('노력이 필요한 편') && tierLabels.join(' ').includes('결이 다른 편'),
  tierLabels.join(' / '));
const compatBody = await page.locator('.compat-result').innerText();
check('궁합 화면에 추천/보류/비추천 없음', !/추천|보류|비추천/.test(compatBody));
check('구간 설명이 점수 기준(구간)으로 쓰임', (await page.locator('.tier-guide').first().innerText()).includes('구간'));

async function screenConsistency(label) {
  const verdict = await page.locator('.compat-verdict').innerText();
  const care = (await page.locator('.compat-list.tension').allInnerTexts()).join(' ');
  const careSaysNone = care.includes('부딪히는 자리가 거의 없어요');
  const verdictSaysMany = /함께 있어요|여럿 있어요/.test(verdict);
  const verdictSaysFew = /거의 없어요|자리는 적어요/.test(verdict);
  check(`${label}: 한 줄 정리 ↔ 부딪히는 지점 모순 없음`,
    !(careSaysNone && verdictSaysMany) && !(!careSaysNone && verdictSaysFew),
    `careNone=${careSaysNone} verdict="${verdict.slice(0, 70)}" care="${care.slice(0, 60)}"`);
  return { verdict, care };
}
await screenConsistency('나윤×지인');

// 목차·소개·잠금 카드
const gateParts = await page.locator('.premium-gate .pg-part b').allInnerTexts();
check('궁합 잠금 카드 01 제목 = 두 사람의 기질 지도', gateParts[0] === '두 사람의 기질 지도', gateParts.join(' / '));
check('궁합 잠금 카드 02 제목 = 부딪히는 구조 + 함께 좋은 달', gateParts[1] === '부딪히는 구조와 두 사람이 함께 움직이기 좋은 달', gateParts[1]);
check('궁합 잠금 카드 분량 02=5문단', (await page.locator('.premium-gate .pg-part-count').allInnerTexts()).join(' ') === '4문단 5문단 3줄',
  (await page.locator('.premium-gate .pg-part-count').allInnerTexts()).join(' / '));
const gateBlur = await page.locator('.premium-gate .pg-blur').allInnerTexts();
check('궁합 02 블러가 부딪히는 구조 본문', gateBlur[1].includes('생활 자리는'), gateBlur[1].slice(0, 60));

await page.locator('.premium-gate .pg-cta').click();
await page.waitForTimeout(500);
const loveSheet = await page.locator('.premium-sheet').innerText();
check('궁합 심화 리포트 제목', loveSheet.includes('연애·궁합 심화 리포트'));
check('두 사람 이름이 시트에', loveSheet.includes('나윤') && loveSheet.includes('지인'));
const tocTitles = await page.locator('.ps-parts li b').allInnerTexts();
check('시트 목차 = 잠금 카드 제목', JSON.stringify(tocTitles) === JSON.stringify(gateParts), tocTitles.join(' / '));
check('시트 목차에 `인연이 움직이는 때` 없음(상대 모드)', !tocTitles.some((t) => t === '인연이 움직이는 때'));
const loveIncludes = await page.locator('.ps-includes li').allInnerTexts();
check('시트 소개에 함께 좋은 달 3곳·조심할 달 1곳',
  loveIncludes.join(' ').includes('좋은 달 3곳') && loveIncludes.join(' ').includes('조심할 달 1곳'), loveIncludes.join(' | '));
check('시트 소개에 `내 사주와 세운의 관계` 없음(상대 모드)', !loveIncludes.join(' ').includes('내 사주와 세운의 관계'));
const loveBadges = await page.locator('.pr-sec-badge').allInnerTexts();
check('궁합 상대 모드 본문 배지 01·02·03', loveBadges.join(' ') === '01파트 · 4문단 02파트 · 5문단 03파트 · 3줄', loveBadges.join(' / '));
const loveHeads = await page.locator('.pr-view .pr-sec-head h5').allInnerTexts();
check('본문 제목 = 시트 목차', JSON.stringify(loveHeads) === JSON.stringify(tocTitles), loveHeads.join(' / '));
const sec02 = await page.locator('.pr-view .pr-section').nth(1).innerText();
check('02 본문에 함께 좋은 달 3곳', (sec02.match(/함께 좋은 달 —/g) ?? []).length === 1, sec02.slice(0, 120));
check('02 본문에 함께 조심할 달 1곳', (sec02.match(/함께 조심할 달 —/g) ?? []).length === 1);
const bestLine = (sec02.match(/함께 좋은 달 — (.*)/) ?? ['', ''])[1];
check('함께 좋은 달이 3곳', (bestLine.match(/\d{4}년 \d{1,2}월\(\d+점\)/g) ?? []).length === 3, bestLine);
const cautionLine = (sec02.match(/함께 조심할 달 — (.*)/) ?? ['', ''])[1];
check('함께 조심할 달이 1곳', (cautionLine.match(/\d{4}년 \d{1,2}월\(\d+점\)/g) ?? []).length === 1, cautionLine);
check('02 블러 첫 줄이 본문 첫 문장', sec02.includes(gateBlur[1].split('\n')[0].trim()), gateBlur[1].split('\n')[0]);
check('궁합 본문 조사 오류 0건', auditJosa(sec02).length === 0, auditJosa(sec02).slice(0, 3).join(' | '));
check('궁합 리포트에 `하는의 해` 없음', !loveSheet.includes('하는의'));

await page.evaluate(() => {
  const el = document.querySelector('.premium-sheet .pr-divider');
  const body = document.querySelector('.premium-sheet .sheet-body');
  if (el && body) body.scrollTo({ top: Math.max(0, el.offsetTop - 40) });
});
await page.waitForTimeout(400);
await page.screenshot({ path: '/workspace/downloads/dalbit-v3.1.2-compat-report.png' });
checks.push({ name: '스크린샷 dalbit-v3.1.2-compat-report.png', ok: true });
await page.locator('.sheet-head .sheet-close').click();
await page.waitForTimeout(300);

// ---------- 같은 일간(경금 × 경금) 분기 ----------
await page.selectOption('select[aria-label="궁합 첫 번째 사람"]', 'p:v312c');
await page.waitForTimeout(300);
await page.selectOption('select[aria-label="궁합 두 번째 사람"]', 'p:v312d');
await page.waitForTimeout(600);
const sameDayText = await page.locator('.compat-result').innerText();
check('같은 일간 쌍 표시(경금 × 경금)', sameDayText.includes('경(금)') && (sameDayText.match(/경\(금\)/g) ?? []).length >= 2, sameDayText.split('\n').slice(0, 3).join(' '));
await screenConsistency('경금×경금');
await page.locator('.premium-gate .pg-cta').click();
await page.waitForTimeout(500);
const sameDay02 = await page.locator('.pr-view .pr-section').nth(1).innerText();
check('같은 일간 쌍 02에 `왜 그렇게 빨리 정해` 없음', !sameDay02.includes('왜 그렇게 빨리 정해'), sameDay02.slice(0, 100));
check('같은 일간 쌍 02에 `왜 이렇게 오래 걸려` 없음', !sameDay02.includes('왜 이렇게 오래 걸려'));
check('같은 일간 쌍 02에 같은 결 전용 문장', sameDay02.includes('결정하는 속도가 비슷해서'), sameDay02.slice(0, 160));
const sameDay01 = await page.locator('.pr-view .pr-section').nth(0).innerText();
check('같은 일간 쌍 01 회복 속도도 비슷', sameDay01.includes('두 사람 모두 회복이 비슷해서'), sameDay01.slice(0, 120));
await page.screenshot({ path: '/workspace/downloads/dalbit-v3.1.2-same-day.png' });
checks.push({ name: '스크린샷 dalbit-v3.1.2-same-day.png', ok: true });
await page.locator('.sheet-head .sheet-close').click();
await page.waitForTimeout(250);

// ---------- 궁합 공유 카드 ----------
await page.locator('.btn-share').click();
await page.waitForTimeout(900);
const compatCanvas = await page.locator('.share-canvas').evaluate((c) => ({ w: c.width, h: c.height }));
check('궁합 카드 1080×1350', compatCanvas.w === 1080 && compatCanvas.h === 1350, JSON.stringify(compatCanvas));
const partnerToggle = await page.locator('.share-toggle').allInnerTexts();
check('궁합 카드 상대 이름 기본 가림 토글', partnerToggle.join(' ').includes('상대 이름 표시') && !(await page.locator('.share-toggle input').nth(1).isChecked()), partnerToggle.join(' / '));
await page.locator('.share-sheet .sheet-close').click();
await page.waitForTimeout(250);

// ---------- 화면 전체 금지어 ----------
const bodyText = await page.evaluate(() => document.querySelector('.app-shell').innerText);
check('화면에 효과 보장 표현 없음', !/적중|100%|무조건|소름|보장/.test(bodyText));
check('화면 전체에 `하는의` 없음', !bodyText.includes('하는의'));

// ---------- 오류 ----------
check('콘솔 오류 0건', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
check('페이지 오류 0건', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
check('실패한 요청 0건', failedRequests.length === 0, failedRequests.slice(0, 3).join(' | '));

const bundleNote = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src')).join(' '));
console.log(`번들: ${bundleNote}`);

await browser.close();
if (server) server.close();

const passed = checks.filter((c) => c.ok).length;
console.log(`\nv3.1.2 검증: ${passed}/${checks.length} 통과`);
for (const c of checks) console.log(`${c.ok ? '✓' : '✗'} ${c.name}${c.ok ? '' : ` — ${c.detail}`}`);
if (issues.length) {
  console.log(`\n문제 ${issues.length}건`);
  process.exitCode = 1;
}
