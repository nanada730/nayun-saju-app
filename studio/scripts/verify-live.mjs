/**
 * 라이브 검증 — 실제 배포본(또는 로컬 dist)에서 스튜디오 전체 기능을 사람처럼 눌러 봅니다.
 *   BASE_URL=https://haemuri-studio.nanada730.workers.dev node scripts/verify-live.mjs
 *
 * 확인: 카테고리 5종 전환 · 주제 20종 · 맞춤 사주 계산/반영 · 카드 PNG · 영상 미리보기/녹화 ·
 *       복사 · 편집 반영 · 모바일 레이아웃 · 콘솔 오류 0건
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { serve } from './serve.mjs';

const LIVE = process.env.BASE_URL || 'https://haemuri-studio.nanada730.workers.dev';
const LOCAL = !process.env.BASE_URL;
const PORT = 4321;
let server = null;
let BASE = LIVE;
if (LOCAL) {
  server = await serve(new URL('../dist/', import.meta.url).pathname, PORT);
  BASE = `http://127.0.0.1:${PORT}/`;
}

const DL = '/workspace/browser/verify-downloads';
mkdirSync(DL, { recursive: true });

const checks = [];
const issues = [];
const check = (name, ok, detail = '') => {
  checks.push({ name, ok, detail });
  if (!ok) issues.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const consoleErrors = [];
const pageErrors = [];
const failedReq = [];

const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--autoplay-policy=no-user-gesture-required'],
});

const ctx = await browser.newContext({
  viewport: { width: 1366, height: 1000 },
  acceptDownloads: true,
  locale: 'ko-KR',
});
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
page.on('requestfailed', (r) => failedReq.push(`${r.url()} ${r.failure()?.errorText}`));

const t0 = Date.now();
await page.goto(BASE, { waitUntil: 'networkidle', timeout: 45000 });
await page.waitForTimeout(1600);
check('라이브 접속', true, BASE);

// ── 1. 화면 기본
const title = await page.title();
check('페이지 제목', /해무리/.test(title), title);
const chipCount = await page.locator('.chip').count();
check('카테고리 5종', chipCount === 5, `${chipCount}개`);
const catLabels = await page.locator('.chip__label').allTextContents();
check('카테고리 이름', ['연애·사랑', '가족·관계', '직장·진로', '재물·돈운', '2027 신년운세'].every((l, i) => catLabels[i]?.includes(l)), catLabels.join(', '));

const hashOf = (canvasSel) => page.evaluate((s) => {
  const c = document.querySelector(s);
  if (!c) return 0;
  const url = c.toDataURL();
  let h = 0;
  for (let i = 0; i < url.length; i += 97) h = (h * 31 + url.charCodeAt(i)) >>> 0;
  return h;
}, canvasSel);

const canvasInfo = async (sel) => page.evaluate((s) => {
  const c = document.querySelector(s);
  if (!c) return null;
  const ctx2 = c.getContext('2d');
  const d = ctx2.getImageData(0, 0, c.width, c.height).data;
  let sum = 0, uniq = new Set();
  for (let i = 0; i < d.length; i += 401 * 4) { sum += d[i] + d[i + 1] + d[i + 2]; uniq.add(`${d[i]},${d[i + 1]},${d[i + 2]}`); }
  return { w: c.width, h: c.height, avg: Math.round(sum / (d.length / (401 * 4)) / 3), colors: uniq.size };
}, sel);

const hook = await canvasInfo('.video__canvas');
check('영상 캔버스 1080×1920', hook?.w === 1080 && hook?.h === 1920, JSON.stringify(hook));
check('영상 캔버스가 비어 있지 않음', (hook?.colors ?? 0) > 5 && (hook?.avg ?? 0) > 8, JSON.stringify(hook));

// ── 2. 카테고리 5종 × 주제 4개 전환
const expected = [
  ['연애·사랑', 'LOVE-01'],
  ['가족·관계', 'FAM-01'],
  ['직장·진로', 'WORK-01'],
  ['재물·돈운', 'MONEY-01'],
  ['2027 신년운세', 'YEAR-01'],
];
for (const [label, id] of expected) {
  await page.locator('.chip', { hasText: label.split('·')[0] }).first().click();
  await page.waitForTimeout(450);
  const topics = await page.locator('.topic').count();
  const ids = await page.locator('.topic__id').allTextContents();
  const stageTitle = await page.locator('.stage__title h2').textContent();
  check(`${label}: 주제 4개`, topics === 4, `${topics}개 (${ids.join(' ')})`);
  check(`${label}: 첫 주제 ${id} 선택됨`, ids[0] === id && stageTitle.includes(id), stageTitle);
  const c = await canvasInfo('.video__canvas');
  check(`${label}: 영상 프레임 렌더`, (c?.colors ?? 0) > 5, `colors=${c?.colors}`);
}

// ── 3. 주제 전환 (같은 카테고리 안에서 4개 다 눌러 보기)
await page.locator('.chip', { hasText: '재물' }).first().click();
await page.waitForTimeout(300);
for (let i = 1; i < 4; i++) {
  await page.locator('.topic').nth(i).click();
  await page.waitForTimeout(350);
  const stageTitle = await page.locator('.stage__title h2').textContent();
  check(`주제 ${i + 1} 전환`, stageTitle.includes(`MONEY-0${i + 1}`), stageTitle);
}

// ── 4. 편집 반영 (카드 문구 수정 → 캔버스 변화)
await page.getByRole('tab', { name: /카드뉴스/ }).click();
await page.waitForTimeout(600);
const beforeEdit = await canvasInfo('.cards__big');
const beforeHash = await hashOf('.cards__big');
await page.locator('.editor .seg button', { hasText: '카드 문구' }).click();
await page.waitForTimeout(300);
const bigField = page.locator('.editor__item').first().locator('textarea').first();
await bigField.fill('스튜디오 편집 테스트 제목');
await page.waitForTimeout(500);
const afterEdit = await canvasInfo('.cards__big');
const afterHash = await hashOf('.cards__big');
check('카드 문구 편집이 캔버스에 반영', beforeHash !== afterHash, `hash ${beforeHash} → ${afterHash}`);
await page.locator('.editor__head button', { hasText: '처음 문구로' }).click();
await page.waitForTimeout(400);

// ── 5. 카드뉴스 5장 + PNG 저장
const thumbs = await page.locator('.cards__thumb').count();
check('카드뉴스 5장', thumbs === 5, `${thumbs}장`);
const cardInfo = await canvasInfo('.cards__big');
check('카드 캔버스 1080×1350', cardInfo?.w === 1080 && cardInfo?.h === 1350, JSON.stringify(cardInfo));

const dlP = page.waitForEvent('download', { timeout: 20000 });
await page.locator('.cards__barBtns button', { hasText: '이 장 PNG' }).click();
const dl = await dlP;
const cardPath = `${DL}/card.png`;
await dl.saveAs(cardPath);
const buf = readFileSync(cardPath);
const pngW = buf.readUInt32BE(16);
const pngH = buf.readUInt32BE(20);
check('카드 PNG 저장', buf.length > 60000, `${(buf.length / 1024).toFixed(0)}KB · ${dl.suggestedFilename()}`);
check('카드 PNG 1080×1350', pngW === 1080 && pngH === 1350, `${pngW}×${pngH}`);

// ── 6. 글 3종 + 복사
await page.getByRole('tab', { name: /글·캡션/ }).click();
await page.waitForTimeout(500);
const blocks = await page.locator('.texts__block').count();
check('글 3종(스레드·인스타·블로그)', blocks === 3, `${blocks}개`);
const threadText = await page.locator('.texts__block textarea').first().inputValue();
check('스레드 300자 이상', threadText.replace(/\s/g, '').length >= 300, `${threadText.replace(/\s/g, '').length}자`);
check('스레드에 앱 링크', threadText.includes('nayun-saju.nanada730.workers.dev'));
await page.locator('.texts__block').first().locator('button', { hasText: '복사' }).click();
await page.waitForTimeout(400);
const clip = await page.evaluate(() => navigator.clipboard.readText());
check('복사 버튼이 클립보드에 넣음', clip.slice(0, 30) === threadText.slice(0, 30), `${clip.slice(0, 24)}…`);
const metaText = await page.locator('.texts__meta').first().textContent();
check('금지어 0건 표시', (metaText || '').includes('금지어 0건'), metaText || '');

// ── 7. 맞춤 사주
await page.locator('.sajuSection__toggle').click();
await page.waitForTimeout(400);
check('맞춤 사주 폼 열림', await page.locator('.saju').isVisible());
await page.locator('.saju input[type=date]').fill('1990-05-15');
await page.locator('.saju__actions button', { hasText: '내 사주로 맞추기' }).click();
await page.waitForTimeout(700);
const chartHead = await page.locator('.chartbox__head').textContent();
const chartDl = await page.locator('.chartbox dl').textContent();
check('명식 계산 결과 표시', /일주/.test(chartHead || ''), (chartHead || '').trim());
check('명식·오행·십성·대운 4줄', (chartDl || '').includes('명식') && (chartDl || '').includes('오행') && (chartDl || '').includes('십성') && (chartDl || '').includes('대운'), (chartDl || '').replace(/\s+/g, ' ').slice(0, 90));

await page.getByRole('tab', { name: /카드뉴스/ }).click();
await page.waitForTimeout(600);
const withChart = await canvasInfo('.cards__big');
const coverFoot = await page.evaluate(() => {
  const el = document.querySelector('.stage__meta');
  return el ? el.textContent : '';
});
check('맞춤 사주 배지 반영', /일주/.test(coverFoot || ''), (coverFoot || '').trim());
check('맞춤 사주 카드 렌더', (withChart?.colors ?? 0) > 5, `colors=${withChart?.colors}`);

// ── 8. 영상 미리보기 재생 (프레임 변화 확인)
await page.getByRole('tab', { name: /릴스/ }).click();
await page.waitForTimeout(500);
const f0 = await page.evaluate(() => document.querySelector('.video__canvas').toDataURL().length);
await page.locator('.video__controls button', { hasText: '미리보기 재생' }).click();
await page.waitForTimeout(2600);
const f1 = await page.evaluate(() => document.querySelector('.video__canvas').toDataURL().length);
const timeText = await page.locator('.video__meta span').first().textContent();
check('영상 재생 중 프레임 변화', f0 !== f1, `len ${f0} → ${f1}`);
check('재생 시간 표시', /00:0[0-9]\./.test(timeText || ''), timeText || '');
await page.locator('.video__controls button', { hasText: '일시정지' }).click();
await page.waitForTimeout(300);

// ── 9. 영상 녹화 (WebM)
const totalText = await page.locator('.video__meta span').nth(1).textContent();
check('영상 길이 표시', /초/.test(totalText || ''), totalText || '');
check('영상 길이 15~30초', (() => { const m = (totalText || '').match(/([\d.]+)초/); const v = m ? Number(m[1]) : 0; return v >= 15 && v <= 30; })(), totalText || '');
const recDl = page.waitForEvent('download', { timeout: 90000 });
await page.locator('.video__controls button', { hasText: '영상 저장' }).click();
const rec = await recDl;
const webmPath = `${DL}/reels.webm`;
await rec.saveAs(webmPath);
const webm = readFileSync(webmPath);
const isEbml = webm[0] === 0x1a && webm[1] === 0x45 && webm[2] === 0xdf && webm[3] === 0xa3;
const isMp4 = webm.slice(4, 8).toString() === 'ftyp';
check('영상 파일 저장', webm.length > 150000 && (isEbml || isMp4), `${(webm.length / 1024).toFixed(0)}KB · ${rec.suggestedFilename()}`);
const recNote = await page.locator('.note--ok').first().textContent();
console.log('   녹화 메모:', (recNote || '').trim());

// ── 10. 모바일 레이아웃
const mob = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'ko-KR',
  acceptDownloads: true,
});
const mpage = await mob.newPage();
mpage.on('pageerror', (e) => pageErrors.push(`mobile: ${String(e).slice(0, 200)}`));
mpage.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`mobile: ${m.text().slice(0, 200)}`); });
await mpage.goto(BASE, { waitUntil: 'networkidle' });
await mpage.waitForTimeout(1500);
const overflow = await mpage.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
check('모바일 가로 스크롤 없음', overflow.scroll <= overflow.inner + 1, `${overflow.scroll} ≤ ${overflow.inner}`);
const mCanvas = await mpage.locator('.video__canvas').boundingBox();
check('모바일 영상 미리보기 보임', Boolean(mCanvas && mCanvas.width > 200 && mCanvas.height > 300), JSON.stringify(mCanvas));
await mpage.locator('.chip', { hasText: '신년' }).first().click();
await mpage.waitForTimeout(500);
await mpage.getByRole('tab', { name: /카드뉴스/ }).click();
await mpage.waitForTimeout(500);
const mCard = await mpage.locator('.cards__big').boundingBox();
check('모바일 카드 미리보기 보임', Boolean(mCard && mCard.width > 250), JSON.stringify(mCard));

// ── 11. 오류 0건
check('콘솔 오류 0건', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
check('페이지 오류 0건', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
check('실패한 요청 0건', failedReq.length === 0, failedReq.slice(0, 3).join(' | '));

console.log('\n──────── 검증 결과 ────────');
for (const c of checks) console.log(`${c.ok ? '✅' : '❌'} ${c.name}${c.detail ? ` — ${c.detail}` : ''}`);
console.log(`\n통과 ${checks.filter((c) => c.ok).length} / ${checks.length} · ${((Date.now() - t0) / 1000).toFixed(1)}초`);
if (issues.length) {
  console.log('\n문제:');
  for (const i of issues) console.log(' - ' + i);
}

await browser.close();
if (server) server.close();
process.exit(issues.length ? 1 : 0);
