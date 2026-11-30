/**
 * QA(P0·P1) 수정 검증 — 로컬 dist 또는 라이브 URL.
 *   node scripts/verify-qa.mjs
 *   BASE_URL=https://nayun-saju.nanada730.workers.dev node scripts/verify-qa.mjs
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const USE_LOCAL = !process.env.BASE_URL;
const PORT = Number(process.env.PORT || 4181);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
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
      res.writeHead(404).end(String(e));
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
const failedRequests = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300));
});
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
page.on('requestfailed', (r) => failedRequests.push(`${r.url()} ${r.failure()?.errorText ?? ''}`.slice(0, 200)));
page.on('response', (r) => {
  if (r.status() >= 400) failedRequests.push(`${r.status()} ${r.url()}`.slice(0, 200));
});

const checks = [];
const issues = [];
function check(name, ok, detail = '') {
  checks.push({ name, ok, detail });
  if (!ok) issues.push(`${name}${detail ? ` — ${detail}` : ''}`);
}
const text = async (sel) => (await page.locator(sel).first().innerText()).replace(/\n/g, ' | ');

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(500);

// ---------- 프로필 2명 심기 ----------
const profiles = [
  {
    id: 'p_qa_a',
    name: '테스트',
    input: { name: '테스트', gender: 'female', calendar: 'solar', isLeapMonth: false, year: 1990, month: 5, day: 15, hour: 14, minute: 30, unknownTime: false, placeId: 'seoul', trueSolarTime: true, dayBoundary: 'midnight' },
  },
  {
    id: 'p_qa_b',
    name: '지인',
    input: { name: '지인', gender: 'male', calendar: 'solar', isLeapMonth: false, year: 1988, month: 9, day: 3, hour: 12, minute: 0, unknownTime: true, placeId: 'seoul', trueSolarTime: true, dayBoundary: 'midnight' },
  },
].map((p) => ({ ...p, createdAt: Date.now(), updatedAt: Date.now() }));
await page.evaluate((list) => {
  localStorage.setItem('nayun-saju.profiles.v1', JSON.stringify(list));
  localStorage.setItem('nayun-saju.active.v1', list[0].id);
}, profiles);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(700);

// ---------- P1-6 글꼴 ----------
const fontsOk = await page.evaluate(async () => {
  await document.fonts.ready;
  // 번들 글꼴은 쓰는 글자가 화면에 나오기 전까지 'unloaded'라, 직접 불러온 뒤 확인합니다.
  await document.fonts.load('700 16px "Nanum Myeongjo"', '달빛사주');
  await document.fonts.load('16px "Dalbit Hanja Serif"', '庚');
  await document.fonts.ready;
  return {
    serif: document.fonts.check('700 16px "Nanum Myeongjo"', '달빛사주'),
    sans: document.fonts.check('16px "Pretendard Variable"', '달빛사주'),
    hanja: document.fonts.check('16px "Dalbit Hanja Serif"', '庚'),
    files: [...document.fonts].map((f) => `${f.family}/${f.status}`),
  };
});
check('P1-6 나눔명조·Pretendard·한자 보조 글꼴이 앱 안에서 로드된다', fontsOk.serif && fontsOk.sans && fontsOk.hanja, JSON.stringify(fontsOk.files));

// ---------- P1-7 버전 표기 ----------
const footer = await text('.disclaimer');
const versionSrc = await readFile(new URL('../src/lib/version.ts', import.meta.url), 'utf8');
const appVersion = (versionSrc.match(/APP_VERSION = '([^']+)'/) ?? [])[1];
check(`P1-7 푸터 버전 v${appVersion}`, footer.includes(`v${appVersion}`), footer);
const trust = await text('.trust-bar');
check('P1-7 안심 배지 계산 규칙표 v2.2 (앱 버전과 분리)', trust.includes('계산 규칙표 v2.2'), trust);

// ---------- 오늘 탭 ----------
await page.click('.nav-btn:has-text("오늘")');
await page.waitForTimeout(700);

const dateLine = await text('.today-date');
const weekday = await text('.today-weekday');
check('P2 오늘 날짜와 요일이 붙어 보이지 않는다', /일$/.test(dateLine) && /요일$/.test(weekday), `${dateLine} / ${weekday}`);

const delta = await text('.score-delta');
check('P2 어제보다 0 은 "변화 없음"으로 표시', !/–\s*0/.test(delta), delta);

const svgTexts = async (sel) => page.locator(sel).evaluateAll((els) => els.map((e) => e.textContent ?? ''));
const ranges = await svgTexts('.flow-range');
check('P1-4 시간대 6구간 시간이 지지와 맞는다', JSON.stringify(ranges) === JSON.stringify(['03–07', '07–11', '11–15', '15–19', '19–23', '23–03']), ranges.join(','));

const monthHeads = await page.locator('.cal-month-head').allInnerTexts();
check('P1-3 캘린더에 월 구분이 있다', monthHeads.length >= 2 && monthHeads[0].includes('11월') && monthHeads.some((m) => m.includes('12월')), monthHeads.join(' / '));

const adviceToday = await page.locator('.advice-list li').allInnerTexts();
check('P0-2 오늘의 조언은 최대 2개', adviceToday.length >= 1 && adviceToday.length <= 2, adviceToday.join(' || '));
check(
  'P0-2 사람 만나기 줄이기·먼저 다가가기 동시 노출 없음',
  !(adviceToday.join(' ').includes('약속은 줄이고') && adviceToday.join(' ').includes('먼저 다가가')),
  adviceToday.join(' || '),
);

// 캘린더에서 12월 날짜 고르기
const flowBefore = await svgTexts('.flow-score');
const luckyBefore = await text('.lucky-grid');
const adviceBefore = await page.locator('.advice-list li').allInnerTexts();
const decCell = page.locator('.cal-month').nth(1).locator('.cal-cell').nth(10);
const decLabel = await decCell.getAttribute('aria-label');
await decCell.click();
await page.waitForTimeout(500);

const flowAfter = await svgTexts('.flow-score');
const luckyAfter = await text('.lucky-grid');
const adviceAfter = await page.locator('.advice-list li').allInnerTexts();
const headings = await page.locator('.section-title h2').allInnerTexts();
check('P1-2 고른 날짜에 흐름 점수가 바뀐다', JSON.stringify(flowBefore) !== JSON.stringify(flowAfter), `${flowBefore.join(',')} → ${flowAfter.join(',')}`);
check('P1-2 행운의 색·방향은 내 사주 기준임을 밝힌다', (await text('.app-main')).includes('날짜를 바꿔도 같'), decLabel ?? '');
check('P1-2 고른 날짜에 조언이 바뀐다', JSON.stringify(adviceBefore) !== JSON.stringify(adviceAfter), adviceAfter.join(' || '));
check('P1-2 섹션 제목이 고른 날짜를 가리킨다', headings.some((h) => /12월 \d+일의 시간대별 흐름/.test(h)), headings.join(' / '));
check('P1-2 아래 문구가 그날 기준임을 알린다', (await page.locator('.selection-note').count()) === 1, await text('.selection-note'));
check('P2-11 미래 날짜에 "오늘" 표현이 남지 않는다', !(await page.locator('.rel-list').innerText()).split('\n').some((l) => l.trim().startsWith('오늘 ')), '');
await page.screenshot({ path: '/workspace/downloads/dalbit-qa-fixed-today.png' });

await page.click('.selection-note .link-btn');
await page.waitForTimeout(300);
check('P1-2 오늘로 돌아가기', (await page.locator('.selection-note').count()) === 0);

// ---------- 궁합 ----------
await page.click('.nav-btn:has-text("궁합")');
await page.waitForTimeout(700);
const score = Number(await page.locator('.compat-score b').innerText());
const badgeCount = await page.locator('.compat-verdict-badge').count();
const badgeText = await text('.compat-verdict-badge');
const tier = badgeText.split(' | ')[1] ?? '';
check('P0-1 판정 배지는 한 곳에만 있다', badgeCount === 1, `${badgeCount}개 · ${badgeText}`);
const expectTier = score >= 66 ? '잘 맞춰 가는 편' : score >= 52 ? '노력이 필요한 편' : '결이 다른 편';
check('P0-1 배지 판정이 점수 구간과 같다', badgeText.includes(expectTier), `${score}점 → ${badgeText}`);

await page.locator('.tier-btn', { hasText: '결이 다른 편' }).click();
await page.waitForTimeout(300);
const alt = (await page.locator('.tier-alt').count()) === 1 ? await text('.tier-alt') : '';
check('P0-1 다른 구간 설명은 이 궁합의 판정을 함께 밝힌다', alt.includes(`이 궁합의 참고 지수는 ${expectTier} ${score}점`), alt.slice(0, 160));
const computedBtns = await page.locator('.tier-btn.computed').allInnerTexts();
check('P0-1 판정 버튼은 점수 구간 하나로만 표시된다', computedBtns.length === 1 && computedBtns[0].includes(expectTier), computedBtns.join(','));
const allText = await page.locator('.app-main').innerText();
check('P1-10 궁합 화면에 삭제처럼 보이는 ✕ 가 없다', !allText.includes('✕'));
check('P1-8 내부 식별자가 화면에 없다', !/DAY_MASTER|GROUP_READING|midnight|splitJasi|jasi\(/.test(allText));
await page.screenshot({ path: '/workspace/downloads/dalbit-qa-fixed-compat.png' });

// ---------- P1-5 입력 오류 초기화 ----------
await page.click('.nav-btn:has-text("프로필")');
await page.waitForTimeout(500);
const appInfo = await page.locator('.card').filter({ hasText: '앱 버전' }).innerText();
check(`P1-7 앱 정보에 버전 ${appVersion}`, appInfo.includes(appVersion), appInfo.replace(/\n/g, ' | '));

await page.locator('button:has-text("프로필 추가하기")').click();
await page.waitForTimeout(400);
await page.fill('#f-name', '오류테스트');
await page.selectOption('select[aria-label="출생 연도"]', '2026');
await page.selectOption('select[aria-label="출생 월"]', '3');
await page.selectOption('select[aria-label="출생 일"]', '1');
await page.click('.segment button:has-text("음력")');
await page.click('label.checkbox-row input[type="checkbox"]');
await page.click('button:has-text("사주 보기")');
await page.waitForTimeout(400);
const errorShown = (await page.locator('.form-error').count()) === 1 ? await text('.form-error') : '';
check('P1-5 없는 음력 날짜는 오류로 막는다', errorShown.includes('음력'), errorShown);
await page.selectOption('select[aria-label="출생 연도"]', '2020');
await page.waitForTimeout(400);
check('P1-5 날짜를 고치면 오류 문구가 사라진다', (await page.locator('.form-error').count()) === 0);
await page.click('label.checkbox-row input[type="checkbox"]');
await page.waitForTimeout(400);
const preview = await text('.field-help >> nth=0');
const previewTexts = await page.locator('.field-help').allInnerTexts();
check('P1-1 변환 안내가 "기준으로 계산됩니다"로 끝난다', previewTexts.some((t) => t.includes('기준으로 계산됩니다')), preview || previewTexts.join(' / '));
check('P1-1 조사 오류 "…로 바뀌어" 없음', !previewTexts.some((t) => t.includes('로 바뀌어')));

// ---------- P1-11 방침·약관 모달 ----------
await page.click('button:has-text("취소")');
await page.waitForTimeout(300);
await page.locator('.disclaimer .link-btn', { hasText: '개인정보처리방침' }).click();
await page.waitForTimeout(600);
check('P1-11 방침이 앱 위 모달로 열린다', (await page.locator('.legal-overlay').count()) === 1);
check('P1-11 모달 안에 문서가 실제로 뜬다', (await page.locator('.legal-frame').count()) === 1);
const frame = page.frames().find((f) => f.url().includes('privacy.html'));
check('P1-11 방침 문서 로드', !!frame && (await frame.content()).includes('개인정보'));
check('P1-11 앱 화면이 방침으로 바뀌지 않는다', (await page.locator('.app-shell').count()) === 1);
await page.screenshot({ path: '/workspace/downloads/dalbit-qa-fixed-legal.png' });
await page.locator('.legal-actions .btn').click();
await page.waitForTimeout(300);
check('P1-11 모달 닫기', (await page.locator('.legal-overlay').count()) === 0);

// ---------- P1-9 다른 탭과 저장 동기화 ----------
const second = await ctx.newPage();
const errors2 = [];
second.on('pageerror', (e) => errors2.push(String(e)));
await second.goto(BASE, { waitUntil: 'networkidle' });
await second.waitForTimeout(600);
// 두 번째 탭에서 새 프로필 저장
await second.click('.nav-btn:has-text("프로필")');
await second.waitForTimeout(300);
await second.locator('button:has-text("프로필 추가하기")').click();
await second.waitForTimeout(300);
await second.fill('#f-name', '둘째탭');
await second.selectOption('select[aria-label="출생 연도"]', '1995');
await second.selectOption('select[aria-label="출생 월"]', '8');
await second.selectOption('select[aria-label="출생 일"]', '20');
await second.click('button:has-text("사주 보기")');
await second.waitForTimeout(600);
const secondCount = await second.locator('.profile-chip:not(.add)').count();
await page.waitForTimeout(600);
await page.click('.nav-btn:has-text("프로필")');
await page.waitForTimeout(400);
const firstCount = await page.locator('.profile-item').count();
check('P1-9 다른 탭에서 저장한 프로필이 이 탭에도 보인다', firstCount >= secondCount && firstCount === 3, `${firstCount} vs ${secondCount}`);
check('P1-9 두 번째 탭 오류 없음', errors2.length === 0, errors2.join(' | '));
await second.close();

// ---------- 콘솔/요청 ----------
check('콘솔 에러 0건', consoleErrors.length === 0, consoleErrors.join(' | '));
check('페이지 에러 0건', pageErrors.length === 0, pageErrors.join(' | '));
check('실패한 요청 0건 (글꼴 포함)', failedRequests.length === 0, failedRequests.join(' | '));

await ctx.close();
await browser.close();
if (server) await new Promise((resolve) => server.close(resolve));

const passed = checks.filter((c) => c.ok).length;
console.log(`\n=== ${USE_LOCAL ? '로컬(dist)' : '라이브'} QA 수정 검증: ${passed}/${checks.length} 통과 ===`);
for (const c of checks) console.log(`${c.ok ? '✓' : '✗'} ${c.name}${c.detail ? ` — ${c.detail}` : ''}`);
if (issues.length) {
  console.log('\n문제:');
  for (const i of issues) console.log(' -', i);
  process.exit(1);
}
console.log('\n모든 QA 검증 통과');
