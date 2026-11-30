// SVG 아이콘을 PNG(192/512/180/maskable)로 변환합니다.
import { chromium } from '/workspace/.tools/pw/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../public/icon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch({
  executablePath: '/workspace/.tools/chs/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

async function shot(size, out, scale = 1) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  const inner = scale === 1 ? size : size * scale;
  // maskable은 안전 영역(80%) 안에 아이콘을 넣습니다.
  const body = scale === 1
    ? `<div style="width:${size}px;height:${size}px">${svg}</div>`
    : `<div style="width:${size}px;height:${size}px;background:#FBF8F1;display:grid;place-items:center">
         <div style="width:${size * 0.82}px;height:${size * 0.82}px">${svg.replace('width="512" height="512"', `width="${size * 0.82}" height="${size * 0.82}"`)}</div>
       </div>`;
  await page.setContent(`<body style="margin:0;background:transparent">${body}</body>`);
  await page.waitForTimeout(150);
  await page.screenshot({ path: out, omitBackground: true });
  await page.close();
  console.log('wrote', out, inner);
}

await shot(192, new URL('../public/icon-192.png', import.meta.url).pathname);
await shot(512, new URL('../public/icon-512.png', import.meta.url).pathname);
// iOS 홈 화면 아이콘은 투명 모서리가 검게 보이므로 불투명 배경으로 저장합니다.
{
  const page = await browser.newPage({ viewport: { width: 180, height: 180 } });
  await page.setContent(`<body style="margin:0;background:#FBF8F1">${svg.replace('width="512" height="512"', 'width="180" height="180"')}</body>`);
  await page.waitForTimeout(120);
  await page.screenshot({ path: new URL('../public/apple-touch-icon.png', import.meta.url).pathname, omitBackground: false });
  await page.close();
  console.log('wrote apple-touch-icon.png');
}
await shot(512, new URL('../public/icon-maskable-512.png', import.meta.url).pathname, 0.82);
await browser.close();
