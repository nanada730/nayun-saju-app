/**
 * v3.1 — 공유 카드를 Canvas에 그려 PNG로 만듭니다. (외부 전송 없음 · 기기 안에서만)
 *
 * - 1080 폭 고정, 카드 종류별 1080×1920 / 1080×1350
 * - 앱에 번들된 글꼴(Nanum Myeongjo · Pretendard)을 먼저 불러온 뒤 그립니다.
 * - navigator.canShare({files})가 되면 공유 시트, 아니면 파일 다운로드,
 *   네이티브 WebView에서 둘 다 막히면 미리보기에서 길게 눌러 저장하도록 안내합니다.
 */
import { shareFileName, type ShareCardModel } from './shareCard';

export const SERIF = '"Nanum Myeongjo", "Dalbit Hanja Serif", serif';
export const SANS = '"Pretendard Variable", "Pretendard", system-ui, sans-serif';

const CREAM = '#F7F3EA';
const CREAM_DEEP = '#EFE8D9';
const SURFACE = '#FFFDF8';
const NAVY = '#1E2646';
const NAVY_2 = '#2B3560';
const GOLD = '#C9A24D';
const GOLD_DEEP = '#A8832F';
const INK = '#1E2646';
const INK_SOFT = '#565E78';

export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !line) {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** 넘치면 자르고 말줄임표를 붙입니다. */
export function clampText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out.trim()}…`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, w, h);
  const glow = ctx.createRadialGradient(w * 0.2, h * 0.05, 20, w * 0.2, h * 0.05, h * 0.7);
  glow.addColorStop(0, 'rgba(201,162,77,0.20)');
  glow.addColorStop(1, 'rgba(201,162,77,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // 아주 옅은 별 점 — 한지 위 금가루 느낌
  ctx.fillStyle = 'rgba(201,162,77,0.35)';
  const stars = [
    [92, 148, 3], [168, 92, 2], [940, 120, 3], [1004, 214, 2], [864, 74, 2],
    [120, 1782, 2], [972, 1760, 3], [66, 1236, 2], [1018, 1298, 2],
  ];
  for (const [x, y, r] of stars) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMoon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
  g.addColorStop(0, '#FBF1D2');
  g.addColorStop(1, '#D8B96B');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(247,243,234,0.85)';
  ctx.beginPath();
  ctx.arc(cx + r * 0.42, cy - r * 0.28, r * 0.86, 0, Math.PI * 2);
  ctx.fill();
}

function drawPill(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, opts: { fill?: string; color?: string; border?: string } = {}) {
  ctx.font = `600 28px ${SANS}`;
  const padX = 26;
  const w = ctx.measureText(text).width + padX * 2;
  const h = 56;
  ctx.fillStyle = opts.fill ?? 'rgba(201,162,77,0.14)';
  ctx.strokeStyle = opts.border ?? 'rgba(201,162,77,0.45)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y - h + 10, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = opts.color ?? GOLD_DEEP;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padX, y - h / 2 + 11);
  return w;
}

function drawFooter(ctx: CanvasRenderingContext2D, model: ShareCardModel) {
  const { width, height } = model;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `600 30px ${SANS}`;
  ctx.fillStyle = GOLD_DEEP;
  ctx.fillText(model.footer, width / 2, height - 120);

  // 도착지 — 카드만 보고 앱을 찾아올 수 있도록 핸들을 박습니다.
  ctx.font = `700 28px ${SANS}`;
  ctx.fillStyle = GOLD_DEEP;
  ctx.fillText(model.handle, width / 2, height - 80);

  ctx.font = `400 24px ${SANS}`;
  ctx.fillStyle = INK_SOFT;
  const meta = model.name ? `${model.name}님 · ${model.meta}` : model.meta;
  ctx.fillText(meta, width / 2, height - 40);

  // 하단 얇은 금선
  const g = ctx.createLinearGradient(140, 0, width - 140, 0);
  g.addColorStop(0, 'rgba(201,162,77,0)');
  g.addColorStop(0.5, 'rgba(201,162,77,0.7)');
  g.addColorStop(1, 'rgba(201,162,77,0)');
  ctx.fillStyle = g;
  ctx.fillRect(140, height - 156, width - 280, 2);
  ctx.restore();
}

function drawGauge(ctx: CanvasRenderingContext2D, cx: number, cy: number, score: number, r = 108) {
  ctx.save();
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * score) / 100);
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 84px ${SERIF}`;
  ctx.fillText(String(score), cx, cy - 4);
  ctx.font = `500 24px ${SANS}`;
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fillText('/100', cx, cy + 52);
  ctx.restore();
}

/* ------------------------------------------------------------------ */

function layoutToday(ctx: CanvasRenderingContext2D, model: ShareCardModel) {
  const { width, height } = model;
  const M = 72;
  const heroH = 972;

  // 히어로 — 딥네이비 카드
  ctx.save();
  ctx.shadowColor = 'rgba(30,38,70,0.28)';
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 22;
  const grad = ctx.createLinearGradient(0, 80, width, heroH);
  grad.addColorStop(0, NAVY);
  grad.addColorStop(1, NAVY_2);
  ctx.fillStyle = grad;
  roundRect(ctx, M, 92, width - M * 2, heroH - 92, 64);
  ctx.fill();
  ctx.restore();

  drawMoon(ctx, width - 220, 300, 132);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 28px ${SANS}`;
  ctx.fillStyle = GOLD;
  ctx.fillText(model.eyebrow, M + 62, 232);

  ctx.font = `700 108px ${SERIF}`;
  ctx.fillStyle = '#FFFFFF';
  const titleLines = wrapText(ctx, model.title, width - M * 2 - 150);
  let ty = 366;
  for (const line of titleLines.slice(0, 2)) {
    ctx.fillText(line, M + 62, ty);
    ty += 122;
  }

  ctx.font = `400 32px ${SANS}`;
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fillText(clampText(ctx, model.subtitle, width - M * 2 - 320), M + 64, ty + 14);

  if (model.score !== null) drawGauge(ctx, width - 210, 640, model.score);

  // 오늘 한 문장
  ctx.font = `700 44px ${SERIF}`;
  ctx.fillStyle = '#FFFFFF';
  const cLines = wrapText(ctx, model.lines[0] ?? '', width - M * 2 - 360);
  let cy = 790;
  for (const l of cLines.slice(0, 2)) {
    ctx.fillText(l, M + 64, cy);
    cy += 60;
  }

  // 아래 — 본문
  ctx.font = `400 40px ${SANS}`;
  ctx.fillStyle = INK;
  let y = 1136;
  for (const line of model.lines.slice(1, 3)) {
    for (const l of wrapText(ctx, line, width - M * 2)) {
      ctx.fillText(l, M + 8, y);
      y += 58;
    }
    y += 18;
  }

  // 근거 칩
  let x = M;
  let chipY = Math.min(y + 56, height - 420);
  ctx.font = `600 28px ${SANS}`;
  for (const chip of model.chips.slice(0, 3)) {
    const w = ctx.measureText(chip).width + 52;
    if (x + w > width - M) break;
    drawPill(ctx, x, chipY, chip);
    x += w + 14;
  }

  // 오늘의 행운 — 가운데 여백을 채우는 한 줄
  if (model.extra) {
    const midY = Math.min(chipY + 220, height - 480);
    ctx.textAlign = 'center';
    ctx.font = `600 26px ${SANS}`;
    ctx.fillStyle = 'rgba(168,131,47,0.85)';
    ctx.fillText(model.extra.label, width / 2, midY);
    ctx.font = `700 52px ${SERIF}`;
    ctx.fillStyle = INK;
    ctx.fillText(model.extra.value, width / 2, midY + 70);
    ctx.strokeStyle = 'rgba(201,162,77,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 78, midY + 112);
    ctx.lineTo(width / 2 + 78, midY + 112);
    ctx.stroke();
  }

  // 맨 아래 — 개인정보 안내 한 줄
  ctx.font = `400 26px ${SANS}`;
  ctx.fillStyle = INK_SOFT;
  ctx.textAlign = 'center';
  ctx.fillText('생년월일시는 기기 안에서만 계산하고, 카드에는 남기지 않아요.', width / 2, height - 238);

  drawFooter(ctx, model);
}

function layoutPerson(ctx: CanvasRenderingContext2D, model: ShareCardModel) {
  const { width, height } = model;
  const M = 76;

  const grad = ctx.createLinearGradient(0, 0, width, 700);
  grad.addColorStop(0, NAVY);
  grad.addColorStop(1, NAVY_2);
  ctx.save();
  ctx.shadowColor = 'rgba(30,38,70,0.26)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = grad;
  roundRect(ctx, M, 84, width - M * 2, 620, 60);
  ctx.fill();
  ctx.restore();

  drawMoon(ctx, width - 190, 220, 92);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 27px ${SANS}`;
  ctx.fillStyle = GOLD;
  ctx.fillText(model.eyebrow, M + 58, 210);

  ctx.font = `700 96px ${SERIF}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(clampText(ctx, model.title, width - M * 2 - 116), M + 58, 352);

  ctx.font = `400 30px ${SANS}`;
  ctx.fillStyle = 'rgba(255,255,255,0.74)';
  const sub = wrapText(ctx, model.subtitle, width - M * 2 - 116);
  let sy = 420;
  for (const l of sub.slice(0, 2)) {
    ctx.fillText(l, M + 60, sy);
    sy += 46;
  }

  // 한 줄 성격
  ctx.font = `700 46px ${SERIF}`;
  ctx.fillStyle = GOLD;
  const first = wrapText(ctx, model.lines[0] ?? '', width - M * 2 - 116);
  let fy = 556;
  for (const l of first.slice(0, 2)) {
    ctx.fillText(l, M + 60, fy);
    fy += 62;
  }

  // 아래 본문
  ctx.font = `400 38px ${SANS}`;
  ctx.fillStyle = INK;
  let y = 800;
  for (const line of model.lines.slice(1)) {
    for (const l of wrapText(ctx, line, width - M * 2 - 20)) {
      ctx.fillText(l, M + 10, y);
      y += 54;
    }
    y += 14;
  }

  ctx.textAlign = 'left';
  let x = M + 6;
  const chipY = Math.min(y + 40, height - 250);
  ctx.font = `600 28px ${SANS}`;
  for (const chip of model.chips.slice(0, 4)) {
    const w = ctx.measureText(chip).width + 52;
    if (x + w > width - M) break;
    drawPill(ctx, x, chipY, chip);
    x += w + 14;
  }

  // 지배 오행 색 띠
  const band = ctx.createLinearGradient(M, 0, width - M, 0);
  band.addColorStop(0, 'rgba(201,162,77,0.0)');
  band.addColorStop(0.5, 'rgba(201,162,77,0.85)');
  band.addColorStop(1, 'rgba(201,162,77,0.0)');
  ctx.fillStyle = band;
  ctx.fillRect(M, height - 206, width - M * 2, 3);

  drawFooter(ctx, model);
}

function layoutCompat(ctx: CanvasRenderingContext2D, model: ShareCardModel) {
  const { width, height } = model;
  const M = 76;

  const grad = ctx.createLinearGradient(0, 0, width, 660);
  grad.addColorStop(0, NAVY);
  grad.addColorStop(1, NAVY_2);
  ctx.save();
  ctx.shadowColor = 'rgba(30,38,70,0.26)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = grad;
  roundRect(ctx, M, 84, width - M * 2, 600, 60);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 27px ${SANS}`;
  ctx.fillStyle = GOLD;
  ctx.fillText(model.eyebrow, width / 2, 176);

  // 두 사람 — 마주 보는 원 (중심 글자 표시)
  const cy = 330;
  const marks = model.badges ?? ['·', '·'];
  for (const [cx, ch] of [[width / 2 - 190, marks[0]], [width / 2 + 190, marks[1]]] as Array<[number, string]>) {
    ctx.beginPath();
    ctx.arc(cx, cy, 86, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,77,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#F6EBCB';
    ctx.font = `700 62px ${SERIF}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, cx, cy + 2);
    ctx.textBaseline = 'alphabetic';
  }
  // 가운데 하트
  ctx.font = `700 34px ${SANS}`;
  ctx.fillStyle = GOLD;
  ctx.textBaseline = 'middle';
  ctx.fillText('♥', width / 2, cy);

  ctx.textAlign = 'left';
  ctx.font = `700 78px ${SERIF}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(clampText(ctx, model.title, width - M * 2 - 120), M + 58, 548);

  ctx.font = `400 30px ${SANS}`;
  ctx.fillStyle = 'rgba(255,255,255,0.74)';
  ctx.fillText(clampText(ctx, model.subtitle, width - M * 2 - 120), M + 60, 604);

  if (model.score !== null) drawGauge(ctx, width - 196, 548, model.score, 76);

  // 본문
  ctx.font = `400 38px ${SANS}`;
  ctx.fillStyle = INK;
  let y = 790;
  for (const line of model.lines) {
    for (const l of wrapText(ctx, line, width - M * 2 - 20)) {
      ctx.fillText(l, M + 10, y);
      y += 54;
    }
    y += 16;
  }

  ctx.textAlign = 'left';
  let x = M + 6;
  const chipY = Math.min(y + 40, height - 300);
  ctx.font = `600 28px ${SANS}`;
  for (const chip of model.chips.slice(0, 3)) {
    const w = ctx.measureText(chip).width + 52;
    if (x + w > width - M) break;
    drawPill(ctx, x, chipY, chip);
    x += w + 14;
  }

  // 참고 안내 — 칩과 겹치지 않게 아래 고정
  ctx.font = `500 27px ${SANS}`;
  ctx.fillStyle = INK_SOFT;
  ctx.textAlign = 'center';
  ctx.fillText('참고 지수예요 · 두 사람의 선택이 언제나 결과를 바꿔요', width / 2, chipY + 96);

  drawFooter(ctx, model);
}

/** 글꼴을 불러온 뒤 캔버스에 카드를 그립니다. */
export async function drawShareCard(canvas: HTMLCanvasElement, model: ShareCardModel): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await Promise.all([
        document.fonts.load(`700 100px "Nanum Myeongjo"`, '달빛사주'),
        document.fonts.load(`400 40px "Pretendard Variable"`, '달빛사주'),
        document.fonts.ready,
      ]);
    } catch {
      /* 글꼴을 못 불러와도 기본 글꼴로 그립니다 */
    }
  }
  canvas.width = model.width;
  canvas.height = model.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas를 만들 수 없어요.');
  ctx.clearRect(0, 0, model.width, model.height);
  drawBackground(ctx, model.width, model.height);
  if (model.kind === 'today') layoutToday(ctx, model);
  else if (model.kind === 'person') layoutPerson(ctx, model);
  else layoutCompat(ctx, model);
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('이미지를 만들 수 없어요.'));
    }, 'image/png');
  });
}

export function isNativeApp(): boolean {
  const cap = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export type ShareResult = 'shared' | 'saved' | 'cancelled' | 'manual';

/** 공유 시트 → 없으면 다운로드 → 둘 다 막히면 길게 눌러 저장 안내 */
export async function shareOrSaveCard(canvas: HTMLCanvasElement, model: ShareCardModel): Promise<ShareResult> {
  const blob = await canvasToBlob(canvas);
  const file = new File([blob], shareFileName(model.kind), { type: 'image/png' });
  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
    share?: (data: ShareData) => Promise<void>;
  };

  if (isNativeApp()) {
    // 네이티브 WebView는 파일 공유/다운로드가 막힐 수 있어 미리보기 저장을 안내합니다.
    return 'manual';
  }

  if (nav.canShare?.({ files: [file] }) && nav.share) {
    try {
      await nav.share({ files: [file], text: model.footer });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      /* 공유가 막히면 다운로드로 넘어갑니다 */
    }
  }

  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return 'saved';
  } catch {
    return 'manual';
  }
}
