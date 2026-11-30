/**
 * iOS/Android 네이티브 앱 아이콘·스플래시 이미지를 만듭니다.
 *   node scripts/make-native-assets.mjs
 *
 * - iOS: AppIcon 1024x1024(알파 없는 PNG) + Splash 2732x2732 (LaunchScreen 용)
 * - Android: mipmap ic_launcher / ic_launcher_round / ic_launcher_foreground(적응형 아이콘)
 *            drawable(-port/-land)-*dpi/splash.png
 * - 스토어 등록용 1024x1024 아이콘을 public/icon-1024.png 로도 남깁니다.
 */
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const IOS = `${ROOT}ios/App/App/Assets.xcassets`;
const ANDROID = `${ROOT}android/app/src/main/res`;

const PAPER = '#FBF8F1';
const GOLD = '#B8860B';

/** 해무리 한지 톤 아이콘 그림(512 기준 좌표). */
function art({ markScale = 1.24, frame = false, sparkle = true } = {}) {
  return `
  <g transform="translate(256 256) scale(${markScale}) translate(-256 -256)">
    <path d="M318 116c-58 12-101 63-101 124 0 69 56 125 125 125 15 0 30-3 43-8-26 31-65 51-109 51-78 0-141-63-141-141 0-78 63-141 141-141 15 0 29 2 42 7Z"
      fill="url(#moon)" stroke="#B8860B" stroke-opacity="0.55" stroke-width="3"/>
    ${sparkle ? `<circle cx="352" cy="146" r="13" fill="#C9A24D"/>
    <circle cx="388" cy="206" r="6.5" fill="#C9A24D" fill-opacity="0.8"/>
    <circle cx="372" cy="322" r="4.5" fill="#C9A24D" fill-opacity="0.6"/>` : ''}
  </g>
  ${frame ? `<rect x="14" y="14" width="484" height="484" rx="96" fill="none" stroke="${GOLD}" stroke-opacity="0.22" stroke-width="2"/>` : ''}`;
}

function svg({ size, bg = true, rx = 0, markScale = 1.24, frame = false }) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="60" y1="20" x2="470" y2="500" gradientUnits="userSpaceOnUse">
      <stop stop-color="#FDFAF3"/><stop offset="0.55" stop-color="#FBF8F1"/><stop offset="1" stop-color="#EFE5D0"/>
    </linearGradient>
    <radialGradient id="glow" cx="0" cy="0" r="1" gradientTransform="translate(300 200) rotate(90) scale(230)" gradientUnits="userSpaceOnUse">
      <stop stop-color="#E8C97F" stop-opacity="0.42"/><stop offset="1" stop-color="#E8C97F" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="moon" x1="180" y1="120" x2="360" y2="400" gradientUnits="userSpaceOnUse">
      <stop stop-color="#F2DFAF"/><stop offset="1" stop-color="#C9A24D"/>
    </linearGradient>
  </defs>
  ${bg ? `<rect width="512" height="512" ${rx ? `rx="${rx}"` : ''} fill="url(#bg)"/>
  <rect width="512" height="512" ${rx ? `rx="${rx}"` : ''} fill="url(#glow)"/>` : ''}
  ${art({ markScale, frame })}
</svg>`;
}

const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-color-profile=srgb'],
});

async function render(out, { w, h, svgBody, background = PAPER, transparent = false }) {
  mkdirSync(dirname(out), { recursive: true });
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.setContent(
    `<body style="margin:0;width:${w}px;height:${h}px;background:${transparent ? 'transparent' : background};
      display:grid;place-items:center;overflow:hidden">${svgBody}</body>`,
    { waitUntil: 'load' },
  );
  await page.waitForTimeout(60);
  await page.screenshot({ path: out, omitBackground: transparent });
  await page.close();
  console.log('wrote', out.replace(ROOT, ''), `${w}x${h}`);
}

// ---------- iOS 앱 아이콘 (1024, 알파 없음) ----------
const iosIcon = `${IOS}/AppIcon.appiconset/AppIcon-512@2x.png`;
await render(iosIcon, { w: 1024, h: 1024, svgBody: svg({ size: 1024 }) });
// App Store 는 알파 채널이 있는 아이콘을 거부합니다 → RGB 로 변환해 덮어씁니다.
execFileSync('python3', ['-c', `
from PIL import Image
p = '${iosIcon}'
im = Image.open(p)
if im.mode in ('RGBA', 'LA', 'P'):
    im = im.convert('RGBA')
    bg = Image.new('RGB', im.size, (251, 248, 241))
    bg.paste(im, mask=im.split()[-1])
    bg.save(p, 'PNG', optimize=True)
    print('alpha stripped:', p)
else:
    im.convert('RGB').save(p, 'PNG', optimize=True)
    print('rgb:', p)
`]);
await render(`${ROOT}public/icon-1024.png`, { w: 1024, h: 1024, svgBody: svg({ size: 1024 }) });

// ---------- iOS 스플래시 (2732x2732) ----------
const splashSvg = (px) => `<svg width="${px}" height="${px}" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="moon" x1="180" y1="120" x2="360" y2="400" gradientUnits="userSpaceOnUse">
      <stop stop-color="#F2DFAF"/><stop offset="1" stop-color="#C9A24D"/>
    </linearGradient>
    <radialGradient id="halo" cx="0" cy="0" r="1" gradientTransform="translate(256 250) rotate(90) scale(150)" gradientUnits="userSpaceOnUse">
      <stop stop-color="#E8C97F" stop-opacity="0.35"/><stop offset="1" stop-color="#E8C97F" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="256" cy="250" r="150" fill="url(#halo)"/>
  <g transform="translate(256 250) scale(0.86) translate(-256 -250)">${art({ markScale: 1.2 })}</g>
</svg>`;
for (const [name, px] of [['splash-2732x2732.png', 2732], ['splash-2732x2732-1.png', 2732], ['splash-2732x2732-2.png', 2732]]) {
  await render(`${IOS}/Splash.imageset/${name}`, { w: px, h: px, svgBody: splashSvg(px) });
}

// ---------- Android 런처 아이콘 ----------
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, k] of Object.entries(DENSITIES)) {
  const legacy = Math.round(48 * k);
  // 레거시 아이콘(둥근 모서리 포함) — 8.0 미만 기기 대비
  await render(`${ANDROID}/mipmap-${d}/ic_launcher.png`, {
    w: legacy, h: legacy,
    svgBody: svg({ size: legacy, rx: 112 }),
  });
  // 둥근 런처용 — 원형으로 잘라 냅니다.
  {
    const out = `${ANDROID}/mipmap-${d}/ic_launcher_round.png`;
    await render(out, { w: legacy, h: legacy, svgBody: svg({ size: legacy, rx: 256 }) });
    execFileSync('python3', ['-c', `
from PIL import Image, ImageDraw
p = '${out}'
im = Image.open(p).convert('RGBA')
mask = Image.new('L', im.size, 0)
ImageDraw.Draw(mask).ellipse((0, 0, im.size[0] - 1, im.size[1] - 1), fill=255)
im.putalpha(mask)
im.save(p, 'PNG', optimize=True)
`]);
  }
  // 적응형 아이콘 전경(108dp) — 가운데 72dp 안전 영역에 그림만 배치
  const fg = Math.round(108 * k);
  await render(`${ANDROID}/mipmap-${d}/ic_launcher_foreground.png`, {
    w: fg, h: fg,
    svgBody: svg({ size: fg, bg: false, markScale: 1.0 }),
    transparent: true,
  });
}

// ---------- Android 스플래시 ----------
const SPLASH = {
  '': [480, 320],
  'port-mdpi': [320, 480], 'port-hdpi': [480, 800], 'port-xhdpi': [720, 1280],
  'port-xxhdpi': [960, 1600], 'port-xxxhdpi': [1280, 1920],
  'land-mdpi': [480, 320], 'land-hdpi': [800, 480], 'land-xhdpi': [1280, 720],
  'land-xxhdpi': [1600, 960], 'land-xxxhdpi': [1920, 1280],
};
for (const [suffix, [w, h]] of Object.entries(SPLASH)) {
  const dir = suffix ? `${ANDROID}/drawable-${suffix}` : `${ANDROID}/drawable`;
  const mark = Math.round(Math.min(w, h) * 0.46);
  const body = `<svg width="${mark}" height="${mark}" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="moon" x1="180" y1="120" x2="360" y2="400" gradientUnits="userSpaceOnUse">
      <stop stop-color="#F2DFAF"/><stop offset="1" stop-color="#C9A24D"/></linearGradient></defs>
    ${art({ markScale: 1.16 })}</svg>`;
  await render(`${dir}/splash.png`, { w, h, svgBody: body });
}

await browser.close();
writeFileSync(`${ROOT}scripts/.native-assets-done`, new Date().toISOString());
console.log('\n네이티브 아이콘·스플래시 생성 완료');
