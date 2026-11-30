/**
 * 해무리 v4.0 라이브/로컬 검증 — 홈 스토어프론트 전 구간 클릭 + 신규 방문 상태 + UTM 유입.
 *   node scripts/verify-v4.mjs                 → 로컬 dist
 *   BASE_URL=https://nayun-saju.nanada730.workers.dev node scripts/verify-v4.mjs → 라이브
 *
 * 스크린샷: /workspace/downloads/haemuri-v4-home.png · -tabs.png · -report.png
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const USE_LOCAL = !process.env.BASE_URL;
const PORT = Number(process.env.PORT || 4191);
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

const checks = [];
const issues = [];
const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
function check(name, ok, detail = '') {
  checks.push({ name, ok, detail });
  if (!ok) issues.push(`${name}${detail ? ` — ${detail}` : ''}`);
}

const ctx = await browser.newContext({
  locale: 'ko-KR',
  timezoneId: 'Asia/Seoul',
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  acceptDownloads: true,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
});
const page = await ctx.newPage();
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300));
});
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
page.on('requestfailed', (r) => {
  if (!r.url().includes('favicon')) failedRequests.push(`${r.url()} ${r.failure()?.errorText}`);
});

const text = () => page.locator('body').innerText();
const has = async (s) => (await text()).includes(s);

try {
  /* ---------- 1. 신규 방문 · 인스타 UTM 유입 ---------- */
  await page.goto(`${BASE}/?utm_source=instagram&utm_medium=social&utm_campaign=main&utm_content=20250625`, {
    waitUntil: 'networkidle',
  });
  await page.waitForSelector('.quick-grid', { timeout: 15000 });

  check('홈 스토어프론트가 첫 화면', await page.locator('.home').isVisible());
  check('브랜드 헤더가 해무리', await page.locator('.brand-name').innerText().then((t) => t.trim() === '해무리'));
  const storedProfiles = await page.evaluate(() => localStorage.getItem('nayun-saju.profiles.v1'));
  check('신규 방문 localStorage에 프로필 없음', storedProfiles === null || storedProfiles === '[]', String(storedProfiles));
  const bodyText = await text();
  check('테스트 프로필 이름이 보이지 않음', !/라이브테스트|테스트프로필/.test(bodyText));
  check('첫 방문 안내 카드', bodyText.includes('처음 오셨다면') || bodyText.includes('내 사주 등록하기'));
  check('프로필 칩이 입력 유도', bodyText.includes('사주 입력'));

  check('프로모션 배너 3장', (await page.locator('.promo-card').count()) === 3);
  check('배너 1 — 2027 정미년', bodyText.includes('2027 정미년'));
  check('배너 3 — 인스타 이벤트', bodyText.includes('@haemuri.saju'));
  check('퀵 메뉴 8종', (await page.locator('.quick-item').count()) === 8);
  check('고민 칩 4종', (await page.locator('.concern-tab').count()) === 4);
  await page.locator('.concern-tab', { hasText: '돈·일' }).click();
  await page.waitForTimeout(250);
  check('고민별 추천 전환', await has('내 재물·직업 딥 리포트'));
  await page.locator('.concern-tab', { hasText: '사랑·연애' }).click();
  check('BEST 랭킹 4줄', (await page.locator('.rank-row').count()) === 4);
  check('오늘만 무료 & 할인', bodyText.includes('오늘만 무료') && /자정이 지나면 바뀌어요/.test(bodyText));
  check('카운트다운 표시', /^\d{2}$/.test((await page.locator('.countdown-num').first().innerText()).trim()));
  check('운세백과 4편', (await page.locator('.wiki-card').count()) === 4);
  await page.locator('.wiki-card').first().click();
  await page.waitForSelector('.wiki-sheet');
  check('운세백과 열람', (await has('일주란?')) && (await has('한 줄로 남기면')));
  await page.locator('.wiki-sheet .sheet-close').click();
  await page.waitForSelector('.wiki-sheet', { state: 'detached' });
  check('브랜드 태그라인', bodyText.includes('하늘의 징조를 읽듯'));
  check('법적 고지 링크', bodyText.includes('개인정보처리방침') && bodyText.includes('이용약관'));

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('가로 넘침 없음', overflow <= 1, `+${overflow}px`);

  /* ---------- 2. 검색 ---------- */
  await page.getByRole('button', { name: '운세 검색' }).click();
  await page.waitForSelector('.search-sheet');
  await page.locator('.search-input').fill('연애');
  await page.waitForSelector('.search-result');
  const searchTitles = await page.locator('.search-result-body b').allInnerTexts();
  check('검색 — 연애 결과', searchTitles.length > 0 && searchTitles.some((t) => t.includes('연애')), searchTitles.join(' / '));
  await page.getByRole('button', { name: '검색 닫기' }).click();
  await page.waitForSelector('.search-sheet', { state: 'detached' });
  check('검색 닫힘', !(await page.locator('.search-sheet').isVisible().catch(() => false)));

  /* ---------- 3. 프로필 입력 ---------- */
  await page.locator('.profile-pill.empty').click();
  await page.waitForSelector('#f-name');
  await page.locator('#f-name').fill('나윤');
  await page.selectOption('#f-year', '1990');
  await page.selectOption('[aria-label="출생 월"]', '5');
  await page.selectOption('[aria-label="출생 일"]', '15');
  await page.selectOption('[aria-label="출생 시"]', '7');
  await page.selectOption('[aria-label="출생 분"]', '05');
  await page.getByRole('button', { name: '사주 보기' }).click();
  await page.waitForSelector('.saju-subnav', { timeout: 15000 });
  check('입력 후 명식 탭', await has('네 기둥') || (await page.locator('.pillar').count()) >= 3);
  check('버전 4.0.0 (build 6)', await has('v4.0.0 (build 6)'));
  check('이름 표시', await has('나윤'));

  /* ---------- 4. 홈 개인화 + 스크린샷 ---------- */
  await page.getByRole('button', { name: '홈', exact: true }).click();
  await page.waitForSelector('.home');
  await page.waitForTimeout(400);
  const greeting = await page.locator('.home-greeting').innerText();
  check('홈 인사에 이름·점수', /나윤님, 오늘은 \d{2,3}점/.test(greeting), greeting);
  check('오늘 점수 링', (await page.locator('.home-score-num').count()) === 1);

  // 검색 결과를 누르면 해당 화면으로 이동합니다.
  await page.getByRole('button', { name: '운세 검색' }).click();
  await page.locator('.search-input').fill('대운');
  await page.waitForSelector('.search-result');
  await page.locator('.search-result', { hasText: '대운 흐름' }).first().click();
  await page.waitForSelector('.saju-subnav', { timeout: 15000 });
  await page.waitForTimeout(600);
  check('검색 결과 이동 — 대운', (await page.locator('#luck-timeline').count()) === 1 || (await has('대운')));
  await page.getByRole('button', { name: '홈', exact: true }).click();
  await page.waitForSelector('.home');
  await page.screenshot({ path: '/workspace/downloads/haemuri-v4-home.png' });
  await page.locator('.concern').scrollIntoViewIfNeeded();
  await page.waitForTimeout(350);
  await page.screenshot({ path: '/workspace/browser/haemuri-v4-home-mid.png' });
  await page.locator('.deal-panel').scrollIntoViewIfNeeded();
  await page.waitForTimeout(350);
  await page.screenshot({ path: '/workspace/browser/haemuri-v4-home-deal.png' });
  await page.locator('.brand-card').scrollIntoViewIfNeeded();
  await page.waitForTimeout(350);
  await page.screenshot({ path: '/workspace/browser/haemuri-v4-home-bottom.png' });
  await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 0 }));
  await page.waitForTimeout(300);

  /* ---------- 5. 퀵 메뉴 · 오늘 ---------- */
  await page.locator('.quick-item', { hasText: '오늘의 운세' }).click();
  await page.waitForSelector('.flow-chart', { timeout: 15000 });
  check('오늘의 운세 — 시간대 그래프', (await page.locator('.flow-chart').count()) === 1);
  check('오늘의 운세 — 점수', await has('점'));
  check('오늘의 운세 — 30일 달력', (await page.locator('.cal-cell').count()) >= 28);
  await page.getByRole('button', { name: '인스타 공유 카드 저장' }).click();
  await page.waitForSelector('.share-sheet');
  const dToday = page.waitForEvent('download', { timeout: 12000 }).catch(() => null);
  await page.getByRole('button', { name: /이미지 저장 · 공유/ }).click();
  const todayDl = await dToday;
  check('오늘 카드 PNG 생성', !!todayDl && /^haemuri-today-\d{8}\.png$/.test(todayDl.suggestedFilename()), todayDl ? todayDl.suggestedFilename() : '');
  await page.locator('.share-sheet .sheet-close').click();
  await page.waitForSelector('.share-sheet', { state: 'detached' });

  /* ---------- 6. 유료 리포트 + 미리보기 + 대기자 신청 ---------- */
  await page.getByRole('button', { name: '홈', exact: true }).click();
  await page.locator('.quick-item', { hasText: '2027 신년운세' }).click();
  await page.waitForSelector('.premium-sheet');
  check('신년 리포트 시트', await has('2027 신년 대운 리포트'));
  check('결제 전 목차 공개', await has('목차') && await has('이런 내용이 들어 있어요'));
  await page.getByRole('button', { name: /개발자 검수용 미리보기/ }).click();
  await page.waitForSelector('.pr-view', { timeout: 15000 });
  check('미리보기 실제 본문', await has('실제 리포트 내용'));
  await page.evaluate(() => {
    const body = document.querySelector('.premium-sheet .sheet-body');
    const pr = document.querySelector('.pr-view');
    if (body && pr) {
      const delta = pr.getBoundingClientRect().top - body.getBoundingClientRect().top;
      body.scrollTop = body.scrollTop + delta - 14;
    }
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: '/workspace/downloads/haemuri-v4-report.png' });

  await page.getByRole('button', { name: /출시 알림 받기 \(오픈 특가\)/ }).click();
  await page.waitForSelector('.waitlist-sheet');
  check('대기자 신청 시트', await has('가장 먼저 알려 드릴게요'));
  await page.getByRole('button', { name: '출시 알림 신청하기' }).click();
  await page.waitForSelector('.waitlist-done');
  check('대기자 신청 완료', await has('신청을 이 기기에 저장했어요'));
  const waitlist = await page.evaluate(() => localStorage.getItem('haemuri.waitlist.v1'));
  check('대기자 신청 로컬 저장', typeof waitlist === 'string' && waitlist.includes('newyear'), String(waitlist));
  await page.getByRole('button', { name: '닫기' }).last().click();
  await page.waitForSelector('.waitlist-sheet', { state: 'detached' });
  await page.locator('.premium-sheet .sheet-close').click();
  await page.waitForSelector('.premium-sheet', { state: 'detached' });

  // 나머지 유료 상품 3종도 홈 고민 탭에서 열립니다.
  const otherProducts = [
    ['돈·일', '내 재물·직업 딥 리포트', '내 재물·직업 딥 리포트'],
    ['사랑·연애', '연애·궁합 심화 리포트', '연애·궁합 심화 리포트'],
    ['인생·미래', '인생 총운 올인원 3종', '인생 총운 올인원 3종'],
  ];
  for (const [concernLabel, cardText, sheetTitle] of otherProducts) {
    await page.getByRole('button', { name: '홈', exact: true }).click();
    await page.waitForSelector('.home');
    await page.locator('.concern-tab', { hasText: concernLabel }).click();
    await page.waitForTimeout(200);
    await page.locator('.concern-card', { hasText: cardText }).first().click();
    await page.waitForSelector('.premium-sheet');
    check(`유료 상품 — ${sheetTitle}`, await has(sheetTitle));
    await page.locator('.premium-sheet .sheet-close').click();
    await page.waitForSelector('.premium-sheet', { state: 'detached' });
  }

  /* ---------- 7. 사주 하위 탭 ---------- */
  await page.getByRole('button', { name: '사주', exact: true }).click();
  await page.waitForSelector('.saju-subnav');
  await page.locator('.saju-subbtn', { hasText: '풀이' }).click();
  await page.waitForSelector('.q-card', { timeout: 15000 });
  check('풀이 4블록', (await page.locator('.q-card').count()) >= 4);
  check('풀이 — 근거 접기', await has('왜? (명리 근거 보기)'));
  check('풀이 — 대운 타임라인', (await page.locator('#luck-timeline').count()) === 1);
  const blur = await page.locator('.pg-blur').first().evaluate((el) => getComputedStyle(el).filter);
  check('잠금 티저 6.5px 블러', blur.includes('blur(6.5px)'), blur);
  await page.getByRole('button', { name: '인스타 공유 카드 저장' }).click();
  await page.waitForSelector('.share-sheet');
  check('공유 카드 시트 — 새 푸터', await has('해무리 · @haemuri.saju · 같은 사주엔 같은 답'));
  const dlPromise = page.waitForEvent('download', { timeout: 12000 }).catch(() => null);
  await page.getByRole('button', { name: /이미지 저장 · 공유/ }).click();
  const dl = await dlPromise;
  check('공유 카드를 실제로 만든다', !!dl || (await has('이미지를 저장했어요')) || (await has('공유를 취소했어요')), dl ? dl.suggestedFilename() : '');
  if (dl) check('공유 카드 파일명 규칙', /^haemuri-person-\d{8}\.png$/.test(dl.suggestedFilename()), dl.suggestedFilename());
  await page.locator('.share-sheet .sheet-close').click();
  await page.waitForSelector('.share-sheet', { state: 'detached' });
  await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 0 }));
  await page.waitForTimeout(300);
  await page.screenshot({ path: '/workspace/downloads/haemuri-v4-tabs.png' });
  await page.locator('.saju-subbtn', { hasText: '오행' }).click();
  await page.waitForTimeout(500);
  check('오행 탭', await has('다섯 기운') || await has('오행'));
  await page.locator('.saju-subbtn', { hasText: '명식' }).click();
  await page.waitForTimeout(400);
  check('명식 탭 — 기둥', (await page.locator('.pillar').count()) >= 3);

  /* ---------- 8. 궁합 ---------- */
  await page.getByRole('button', { name: '궁합' }).click();
  await page.waitForSelector('.compat-pickers');
  await page.locator('#cb-name').fill('지인');
  await page.selectOption('[aria-label="두 번째 사람 출생 연도"]', '1992');
  await page.selectOption('[aria-label="두 번째 사람 출생 월"]', '9');
  await page.selectOption('[aria-label="두 번째 사람 출생 일"]', '8');
  await page.waitForSelector('.compat-score', { timeout: 15000 });
  check('궁합 점수', /\d{2}/.test(await page.locator('.compat-score b').innerText()));
  check('궁합 3구간 유지', await has('잘 맞춰 가는 편') && await has('노력이 필요한 편') && await has('결이 다른 편'));
  check('서운해지는 포인트 카드', await has('서운해지는 포인트'));
  await page.getByRole('button', { name: '인스타 공유 카드 저장' }).click();
  await page.waitForSelector('.share-sheet');
  const dCompat = page.waitForEvent('download', { timeout: 12000 }).catch(() => null);
  await page.getByRole('button', { name: /이미지 저장 · 공유/ }).click();
  const compatDl = await dCompat;
  check('궁합 카드 PNG 생성', !!compatDl && /^haemuri-compat-\d{8}\.png$/.test(compatDl.suggestedFilename()), compatDl ? compatDl.suggestedFilename() : '');
  await page.locator('.share-sheet .sheet-close').click();
  await page.waitForSelector('.share-sheet', { state: 'detached' });

  /* ---------- 9. 내 정보 · 법적 문서 ---------- */
  await page.getByRole('button', { name: '내 정보' }).click();
  await page.waitForTimeout(400);
  check('프로필 탭', await has('나윤'));
  check('만든 사람 표기 해무리', await has('만든 사람: 해무리'));
  await page.locator('footer').getByRole('button', { name: '개인정보처리방침' }).click();
  await page.waitForSelector('.legal-sheet');
  const legalFrame = page.frameLocator('.legal-frame');
  check('개인정보처리방침 해무리', (await legalFrame.locator('body').innerText()).includes('해무리'));
  await page.locator('.legal-head .btn').click();

  /* ---------- 10. 스레드 UTM 신규 방문 ---------- */
  const ctx2 = await browser.newContext({
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page2 = await ctx2.newPage();
  await page2.goto(`${BASE}/?utm_source=threads&utm_medium=social`, { waitUntil: 'networkidle' });
  await page2.waitForSelector('.quick-grid', { timeout: 15000 });
  const p2text = await page2.locator('body').innerText();
  check('스레드 UTM — 홈 노출', p2text.includes('무엇을 볼까요') && p2text.includes('해무리'));
  check('스레드 UTM — 프로필 입력 유도', p2text.includes('사주 입력'));
  const p2stored = await page2.evaluate(() => localStorage.getItem('nayun-saju.profiles.v1'));
  check('스레드 UTM — 저장소 비어 있음', p2stored === null || p2stored === '[]');
  await ctx2.close();

  /* ---------- 11. 콘솔/페이지 오류 ---------- */
  check('콘솔 오류 0건', consoleErrors.length === 0, consoleErrors.join(' | '));
  check('페이지 오류 0건', pageErrors.length === 0, pageErrors.join(' | '));
  check('실패 요청 0건', failedRequests.length === 0, failedRequests.join(' | '));
} catch (e) {
  check('검증 스크립트 실행', false, String(e).slice(0, 500));
} finally {
  await browser.close();
  server?.close();
}

const passed = checks.filter((c) => c.ok).length;
console.log(JSON.stringify({ base: BASE, passed, total: checks.length, issues, checks }, null, 2));
process.exit(issues.length === 0 ? 0 : 1);
