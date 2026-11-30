/**
 * 헤드리스 브라우저 검증 — 배포 전(local dist)과 배포 후(라이브 URL) 모두 사용합니다.
 *   node scripts/verify.mjs            → dist를 로컬 서버로 띄워 검증
 *   BASE_URL=https://... node scripts/verify.mjs → 라이브 URL 검증
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const USE_LOCAL = !process.env.BASE_URL;
const PORT = Number(process.env.PORT || 4178);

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

const issues = [];
const checks = [];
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
page.on('requestfailed', (r) => {
  if (!r.url().includes('favicon')) failedRequests.push(`${r.url()} ${r.failure()?.errorText}`);
});

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(600);

check('첫 화면 렌더', (await page.locator('.hero-card h1').textContent())?.includes('달빛 아래'), '');
check('온보딩 입력 폼 표시', await page.locator('#f-name').isVisible());
check('하단 내비 숨김(첫 화면)', (await page.locator('.bottom-nav').count()) === 0);

// --- 입력: 양력 1990-05-15 14:30, 서울, 진태양시 ON
await page.fill('#f-name', '테스트');
await page.selectOption('select[aria-label="출생 연도"]', '1990');
await page.selectOption('select[aria-label="출생 월"]', '5');
await page.selectOption('select[aria-label="출생 일"]', '15');
await page.selectOption('select[aria-label="출생 시"]', '14');
await page.selectOption('select[aria-label="출생 분"]', '30');
await page.click('button:has-text("사주 보기")');
await page.waitForTimeout(500);

check('4기둥 렌더', (await page.locator('.pillar').count()) === 4, `pillars=${await page.locator('.pillar').count()}`);
check('적용 기준 배지 표시', (await page.locator('.badge-card .chip').count()) >= 4);
const badgeText = await page.locator('.badge-card').innerText();
check('진태양시 배지', badgeText.includes('진태양시 ON'), badgeText.replace(/\n/g, ' | ').slice(0, 160));
check('일주 강조', (await page.locator('.pillar.is-day').count()) === 1);
await page.click('.tech-toggle');
await page.waitForTimeout(250);
check('전문 용어(지장간·12운성·신살) 접기 안에서 표시', (await page.locator('.pillar-hidden .hrow').count()) >= 6, `hrow=${await page.locator('.pillar-hidden .hrow').count()}`);
const techBody = await page.locator('.why-body').first().innerText();
check('전문 용어 설명 접기 본문', techBody.includes('십성') && techBody.includes('12운성'), techBody.replace(/\n/g, ' | ').slice(0, 120));
await page.click('.tech-toggle');
await page.waitForTimeout(200);
check('기본 명식에는 십성 이름을 노출하지 않는다', (await page.locator('.pillar-god').count()) === 0);
check('대운 타임라인', (await page.locator('.luck-item').count()) >= 8, `luck=${await page.locator('.luck-item').count()}`);

const dmText = await page.locator('.dm-card').innerText();
check('일간 해설', dmText.includes('일간') || dmText.length > 40, dmText.slice(0, 80).replace(/\n/g, ' '));

const noHScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
check('가로 스크롤 없음(모바일)', noHScroll);

// --- 탭 전환
await page.click('.nav-btn:has-text("오행")');
await page.waitForTimeout(400);
check('오행 탭 - 막대 5개', (await page.locator('.el-row').count()) === 5);
check('오행 탭 - 해설 근거', (await page.locator('.balance-basis').count()) === 5);

await page.click('.nav-btn:has-text("오늘")');
await page.waitForTimeout(400);
check('오늘 탭 - 100점 카드', await page.locator('.big-score').isVisible());
const todayScore = Number((await page.locator('.big-score b').textContent()) ?? '');
check('오늘 탭 - 점수 0~100', Number.isFinite(todayScore) && todayScore >= 0 && todayScore <= 100, `score=${todayScore}`);
const todayText = await page.locator('.app-main').innerText();
check('오늘 탭 - 일진(무신)', todayText.includes('무신') || todayText.includes('戊申') || /일진/.test(todayText), todayText.slice(0, 120).replace(/\n/g, ' '));
check('오늘 탭 - 행운 색/방향', todayText.includes('행운의 색') && todayText.includes('행운의 방향'));
check('오늘 탭 - 계산 근거 펼치기', (await page.locator('details.evidence').count()) === 1);

// --- 두 번째 프로필: 시각 모름(삼주)
await page.click('.nav-btn:has-text("프로필")');
await page.waitForTimeout(300);
await page.click('button:has-text("프로필 추가하기")');
await page.waitForTimeout(300);
await page.fill('#f-name', '엄마');
await page.selectOption('select[aria-label="출생 연도"]', '1965');
await page.selectOption('select[aria-label="출생 월"]', '3');
await page.selectOption('select[aria-label="출생 일"]', '2');
await page.click('input[aria-label="태어난 시각 모름"]');
await page.waitForTimeout(150);
check('시각 모름 모드 - 시각 입력 숨김', (await page.locator('#f-hour').count()) === 0);
await page.click('button:has-text("사주 보기")');
await page.waitForTimeout(500);

check('삼주 모드 - 3기둥', (await page.locator('.pillar').count()) === 3, `pillars=${await page.locator('.pillar').count()}`);
const badge2 = await page.locator('.badge-card').innerText();
check('삼주 배지', badge2.includes('삼주'), badge2.replace(/\n/g, ' | ').slice(0, 140));
check('삼주 경고 안내', (await page.locator('.warn-item').count()) >= 1);

// --- 프로필 전환
await page.click('.profile-chip:has-text("테스트")');
await page.waitForTimeout(400);
check('프로필 전환 - 4기둥 복귀', (await page.locator('.pillar').count()) === 4);

// --- 새로고침 후 저장 유지
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(600);
check('새로고침 후 프로필 유지', (await page.locator('.pillar').count()) === 4);
check('프로필 칩 2개', (await page.locator('.profile-chip:not(.add)').count()) === 2);
const stored = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('nayun-saju')));
check('localStorage 저장 키', stored.length === 2, stored.join(','));

// --- 프로필 삭제 (스크린샷은 프로필 1개 상태로)
await page.click('.nav-btn:has-text("프로필")');
await page.waitForTimeout(300);
await page.click('button[aria-label="엄마 프로필 삭제"]');
await page.waitForTimeout(200);
await page.click('.btn-danger:has-text("지우기")');
await page.waitForTimeout(400);
check('프로필 삭제', (await page.locator('.profile-item').count()) === 1, `profiles=${await page.locator('.profile-item').count()}`);
check('프로필 탭 약관 링크(앱정보+푸터)', (await page.locator('.legal-links .link-btn').count()) === 4, `links=${await page.locator('.legal-links .link-btn').count()}`);
await page.locator('.legal-links .link-btn', { hasText: '이용약관' }).first().click();
await page.waitForTimeout(700);
check('프로필 탭에서 이용약관 모달 열림(앱 화면 유지)', (await page.locator('.legal-overlay').count()) === 1, 'legal-overlay');
const termsSrc = await page.locator('.legal-frame').getAttribute('src');
check('약관 모달이 상대경로 문서를 띄운다', termsSrc === 'terms.html', String(termsSrc));
await page.locator('.legal-actions .btn').click();
await page.waitForTimeout(400);
await page.click('.nav-btn:has-text("명식")');
await page.waitForTimeout(400);

// --- 모바일 스크린샷
await page.evaluate(() => document.getElementById('main')?.scrollTo({ top: 0 }));
await page.waitForTimeout(400);
await page.screenshot({ path: '/workspace/downloads/nayun-saju-mobile.png' });
checks.push({ name: '모바일 스크린샷', ok: true, detail: '/workspace/downloads/nayun-saju-mobile.png' });

// --- PWA 자산
const manifestRes = await page.request.get(`${BASE}/manifest.webmanifest`);
const manifest = await manifestRes.json();
check('manifest 응답', manifestRes.status() === 200 && manifest.name.includes('달빛사주'), manifest.name);
check('manifest standalone', manifest.display === 'standalone');
for (const icon of manifest.icons) {
  const r = await page.request.get(new URL(icon.src, BASE).toString());
  check(`아이콘 ${icon.src}`, r.status() === 200, `status ${r.status()}`);
}
const swRes = await page.request.get(`${BASE}/sw.js`);
check('service worker 파일', swRes.status() === 200);
const appleMeta = await page.evaluate(() => document.querySelector('meta[name="apple-mobile-web-app-capable"]')?.getAttribute('content'));
check('apple-mobile-web-app-capable', appleMeta === 'yes');
const appleIcon = await page.request.get(`${BASE}/apple-touch-icon.png`);
check('apple-touch-icon', appleIcon.status() === 200);

// --- 약관·개인정보처리방침 페이지 (스토어 제출 요건)
const privacyRes = await page.request.get(`${BASE}/privacy.html`);
const privacyBody = await privacyRes.text();
check('privacy.html 200', privacyRes.status() === 200, `status ${privacyRes.status()}`);
check('privacy.html 실제 문서(SPA fallback 아님)', privacyBody.includes('개인정보처리방침') && privacyBody.includes('localStorage') && !privacyBody.includes('<div id="root">'));
check('privacy.html 문의 이메일', privacyBody.includes('mailto:lala_boom@naver.com'));
check('privacy.html 국외이전 없음 고지', privacyBody.includes('국외 이전'));
const termsRes = await page.request.get(`${BASE}/terms.html`);
const termsBody = await termsRes.text();
check('terms.html 200', termsRes.status() === 200, `status ${termsRes.status()}`);
check('terms.html 실제 문서(SPA fallback 아님)', termsBody.includes('이용약관') && termsBody.includes('면책') && !termsBody.includes('<div id="root">'));
check('terms.html 계산 기준 공개', termsBody.includes('한국천문연구원'));

// --- 앱 안에서 약관 링크 열기
const legalLinks = await page.locator('.legal-links .link-btn').count();
check('앱 하단 약관 링크(푸터)', legalLinks === 2, `links=${legalLinks}`);
await page.locator('.legal-links .link-btn', { hasText: '개인정보처리방침' }).first().click();
await page.waitForTimeout(700);
check('앱에서 개인정보처리방침 모달 열림', (await page.locator('.legal-frame').getAttribute('src')) === 'privacy.html');
await page.locator('.legal-actions .btn').click();
await page.waitForTimeout(500);

// --- 데스크톱
await page.setViewportSize({ width: 1440, height: 900 });
await page.waitForTimeout(700);
const introVisible = await page.locator('.intro-panel').isVisible();
check('데스크톱 소개 패널', introVisible);
const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
check('가로 스크롤 없음(데스크톱)', desktopOverflow);
await page.screenshot({ path: '/workspace/downloads/nayun-saju-desktop.png' });
checks.push({ name: '데스크톱 스크린샷', ok: true, detail: '/workspace/downloads/nayun-saju-desktop.png' });

// --- 콘솔/네트워크
check('콘솔 에러 0건', consoleErrors.length === 0, consoleErrors.join(' | '));
check('페이지 에러 0건', pageErrors.length === 0, pageErrors.join(' | '));
check('실패한 요청 0건', failedRequests.length === 0, failedRequests.join(' | '));

await ctx.close();
await browser.close();
if (server) await new Promise((resolve) => server.close(resolve));

const passed = checks.filter((c) => c.ok).length;
console.log(`\n=== ${USE_LOCAL ? '로컬(dist)' : '라이브'} 검증: ${passed}/${checks.length} 통과 ===`);
for (const c of checks) console.log(`${c.ok ? '✓' : '✗'} ${c.name}${c.detail ? ` — ${c.detail}` : ''}`);
if (issues.length) {
  console.log('\n문제:');
  for (const i of issues) console.log(' -', i);
  process.exit(1);
}
console.log('\n모든 검증 통과');
