/**
 * draw.ts — 9:16 릴스 프레임 렌더러 (1080×1920) + 4:5 카드뉴스(1080×1350).
 * 미리보기와 실제 녹화(recorder.ts)가 같은 함수를 씁니다.
 */
import type { CropKey, ExpressionKey, Palette } from '../lib/types';
import { serifStack, sansStack } from '../lib/fonts';

export const REEL_W = 1080;
export const REEL_H = 1920;
export const CARD_W = 1080;
export const CARD_H = 1350;

/** 표정별 캔버스 필터 — 업로드 사진·아바타 모두에 그대로 걸립니다. */
export const EXPRESSION_FILTERS: Record<ExpressionKey, string> = {
  neutral: 'saturate(1) brightness(1) contrast(1)',
  smile: 'saturate(1.06) brightness(1.04) contrast(1.02)',
  emphasis: 'saturate(1.02) brightness(0.99) contrast(1.12)',
  frown: 'saturate(0.9) brightness(0.95) contrast(1.08)',
  happy: 'saturate(1.12) brightness(1.07) contrast(0.98)',
};

const EXPRESSION_SCALE: Record<ExpressionKey, number> = {
  neutral: 1,
  smile: 1.01,
  emphasis: 1.03,
  frown: 1.02,
  happy: 1.04,
};

export interface ReelFrameInput {
  image: CanvasImageSource | null;
  palette: Palette;
  nickname: string;
  conceptTitle: string;
  talkLabel: string;
  lines: string[];
  lineIndex: number;
  /** 현재 줄이 나타나는 정도 0~1 */
  lineProgress: number;
  expression: ExpressionKey;
  crop: CropKey;
  time: number;
  fontsReady: boolean;
  /** 하단 태그 (없으면 자리만 비움) */
  tags?: string[];
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function withAlpha(hex: string, alpha: number): string {
  const v = hex.replace('#', '');
  const full = v.length === 3 ? v.split('').map((c) => c + c).join('') : v;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** 한지 질감 — 씨앗 고정 난수라 프레임마다 흔들리지 않습니다. */
function drawPaper(ctx: CanvasRenderingContext2D, w: number, h: number, base: string): void {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, base);
  grad.addColorStop(0.55, '#FFFDF7');
  grad.addColorStop(1, base);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  let seed = 20270101;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.save();
  for (let i = 0; i < 260; i += 1) {
    const x = rnd() * w;
    const y = rnd() * h;
    const len = 8 + rnd() * 46;
    ctx.strokeStyle = withAlpha('#8C6E4A', 0.02 + rnd() * 0.035);
    ctx.lineWidth = 0.8 + rnd() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + rnd() * 3 - 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

/** 매화 가지 — 상단 오른쪽 포인트 */
function drawPlum(ctx: CanvasRenderingContext2D, w: number, palette: Palette, scale = 1): void {
  ctx.save();
  ctx.translate(w - 26 * scale, -24 * scale);
  ctx.strokeStyle = withAlpha(palette.deco, 0.55);
  ctx.lineWidth = 3 * scale;
  ctx.lineCap = 'round';
  const branches: [number, number][][] = [
    [
      [0, 0],
      [40, 60],
      [110, 96],
      [150, 170],
    ],
    [
      [40, 60],
      [8, 120],
      [12, 178],
    ],
    [
      [110, 96],
      [186, 120],
      [214, 176],
    ],
  ];
  for (const path of branches) {
    ctx.beginPath();
    path.forEach(([x, y], i) => {
      const px = -x * scale;
      const py = y * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.quadraticCurveTo(px + 12, py - 14, px, py);
    });
    ctx.stroke();
  }

  const blossoms: [number, number, number][] = [
    [-16, 176, 15],
    [-52, 124, 11],
    [-108, 96, 13],
    [-150, 168, 9],
    [-186, 118, 10],
    [-214, 172, 8],
    [-74, 46, 9],
  ];
  for (const [x, y, r] of blossoms) {
    const cx = x * scale;
    const cy = y * scale;
    const radius = r * scale;
    for (let petal = 0; petal < 5; petal += 1) {
      const angle = (Math.PI * 2 * petal) / 5 - Math.PI / 2;
      ctx.beginPath();
      ctx.ellipse(
        cx + Math.cos(angle) * radius * 0.62,
        cy + Math.sin(angle) * radius * 0.62,
        radius * 0.62,
        radius * 0.5,
        angle,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = withAlpha('#C0506B', 0.5);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(palette.point, 0.9);
    ctx.fill();
  }
  ctx.restore();
}

/** 이미지를 크롭·필터로 배치합니다. */
function drawPortrait(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  expression: ExpressionKey,
  crop: CropKey,
  box: { x: number; y: number; w: number; h: number },
  palette: Palette,
): void {
  const iw = 'width' in image ? Number(image.width) : box.w;
  const ih = 'height' in image ? Number(image.height) : box.h;
  if (!iw || !ih) return;

  ctx.save();
  roundRect(ctx, box.x, box.y, box.w, box.h, 36);
  ctx.clip();
  ctx.fillStyle = palette.bg;
  ctx.fillRect(box.x, box.y, box.w, box.h);

  const zoom = (crop === 'face' ? 1.42 : 1.06) * EXPRESSION_SCALE[expression];
  const scale = Math.max(box.w / iw, box.h / ih) * zoom;
  const dw = iw * scale;
  const dh = ih * scale;
  const anchorY = crop === 'face' ? 0.42 : 0.5;
  const dx = box.x + (box.w - dw) / 2;
  const dy = box.y + (box.h - dh) * anchorY;

  ctx.filter = EXPRESSION_FILTERS[expression];
  ctx.drawImage(image, dx, dy, dw, dh);
  ctx.filter = 'none';

  // 표정 보정 오버레이 — 필터만으로 부족한 결을 옅게 얹습니다.
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h * anchorY;
  if (expression === 'happy' || expression === 'smile') {
    const glow = ctx.createRadialGradient(cx, cy + box.h * 0.06, 10, cx, cy + box.h * 0.06, box.w * 0.45);
    glow.addColorStop(0, withAlpha('#FFB9A6', 0.16));
    glow.addColorStop(1, withAlpha('#FFB9A6', 0));
    ctx.fillStyle = glow;
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
  if (expression === 'frown') {
    const shade = ctx.createLinearGradient(box.x, box.y, box.x, box.y + box.h);
    shade.addColorStop(0, withAlpha('#2A3340', 0.14));
    shade.addColorStop(0.45, withAlpha('#2A3340', 0));
    ctx.fillStyle = shade;
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
  if (expression === 'emphasis') {
    ctx.strokeStyle = withAlpha('#FFFFFF', 0.18);
    ctx.lineWidth = 6;
    ctx.strokeRect(box.x + 3, box.y + 3, box.w - 6, box.h - 6);
  }

  const vignette = ctx.createLinearGradient(0, box.y + box.h * 0.6, 0, box.y + box.h);
  vignette.addColorStop(0, withAlpha('#000000', 0));
  vignette.addColorStop(1, withAlpha('#000000', 0.18));
  ctx.fillStyle = vignette;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.restore();
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** 릴스 한 프레임 */
export function drawReel(ctx: CanvasRenderingContext2D, input: ReelFrameInput): void {
  const { palette, fontsReady } = input;
  const w = REEL_W;
  const h = REEL_H;
  const serif = serifStack(fontsReady);
  const sans = sansStack(fontsReady);

  drawPaper(ctx, w, h, palette.bg);
  drawPlum(ctx, w, palette, 1);

  // 상단 브랜드
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = withAlpha(palette.main, 0.86);
  ctx.font = `700 36px ${serif}`;
  ctx.fillText('해무리', 72, 116);
  ctx.fillStyle = withAlpha(palette.deco, 0.72);
  ctx.font = `500 23px ${sans}`;
  ctx.fillText('HAEMURI STUDIO', 72, 152);

  // 금빛 룰
  ctx.strokeStyle = withAlpha(palette.point, 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(72, 186);
  ctx.lineTo(w - 72, 186);
  ctx.stroke();

  // 인물
  const box = { x: 72, y: 228, w: w - 144, h: 880 };
  ctx.save();
  ctx.shadowColor = withAlpha(palette.main, 0.18);
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  roundRect(ctx, box.x, box.y, box.w, box.h, 36);
  ctx.fillStyle = palette.bg;
  ctx.fill();
  ctx.restore();

  if (input.image) {
    drawPortrait(ctx, input.image, input.expression, input.crop, box, palette);
  } else {
    const g = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
    g.addColorStop(0, palette.sub);
    g.addColorStop(1, palette.main);
    ctx.save();
    roundRect(ctx, box.x, box.y, box.w, box.h, 36);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.font = `700 60px ${serif}`;
    ctx.textAlign = 'center';
    ctx.fillText('인물 사진을', box.x + box.w / 2, box.y + box.h / 2 - 26);
    ctx.fillText('먼저 골라 주세요', box.x + box.w / 2, box.y + box.h / 2 + 62);
    ctx.restore();
  }

  // 이름표 — 인물 아래 모서리에 살짝 걸치게
  const badgeW = Math.min(box.w - 64, 660);
  const badgeH = 100;
  const badgeX = box.x + (box.w - badgeW) / 2;
  const badgeY = box.y + box.h - badgeH + 40;
  ctx.save();
  roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 50);
  ctx.fillStyle = withAlpha(palette.main, 0.94);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 36px ${serif}`;
  ctx.fillText(input.nickname || '이름', badgeX + badgeW / 2, badgeY + 44);
  ctx.font = `500 21px ${sans}`;
  ctx.fillStyle = withAlpha(palette.point, 0.95);
  const badgeSub = `${input.conceptTitle || '컨셉'} · ${input.talkLabel}`;
  ctx.fillText(badgeSub.length > 30 ? `${badgeSub.slice(0, 29)}…` : badgeSub, badgeX + badgeW / 2, badgeY + 76);
  ctx.restore();

  // 자막 — 3줄까지, 넘치면 글자를 줄입니다.
  const line = input.lines[input.lineIndex] ?? '';
  const subtitleTop = 1252;
  let fontSize = 60;
  let lineHeight = 82;
  let wrapped: string[] = [];
  ctx.textAlign = 'center';
  for (let attempt = 0; attempt < 3; attempt += 1) {
    ctx.font = `700 ${fontSize}px ${serif}`;
    const candidate = line ? wrapCanvasLines(ctx, line, w - 200) : [];
    if (candidate.length * lineHeight <= 246) {
      wrapped = candidate;
      break;
    }
    fontSize -= 8;
    lineHeight -= 10;
  }
  if (wrapped.length === 0 && line) {
    ctx.font = `700 ${fontSize}px ${serif}`;
    wrapped = wrapCanvasLines(ctx, line, w - 200);
  }

  const fade = Math.min(1, Math.max(0, input.lineProgress * 3.2));
  const rise = (1 - fade) * 24;
  const firstY = subtitleTop + rise;

  ctx.save();
  ctx.globalAlpha = 0.32 + fade * 0.68;
  ctx.fillStyle = withAlpha(palette.main, 0.95);
  wrapped.forEach((textLine, i) => {
    ctx.fillText(textLine, w / 2, firstY + i * lineHeight);
  });
  ctx.restore();

  // 컨셉 태그 — 자막 아래 한 줄
  const tags = (input.tags ?? []).filter(Boolean).slice(0, 3);
  if (tags.length > 0) {
    ctx.font = `500 22px ${sans}`;
    const pad = 18;
    const gap = 10;
    const widths = tags.map((t) => ctx.measureText(`#${t}`).width + pad * 2);
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (tags.length - 1);
    let x = (w - totalW) / 2;
    const tagY = 1492;
    tags.forEach((tag, i) => {
      roundRect(ctx, x, tagY, widths[i], 40, 20);
      ctx.fillStyle = withAlpha(palette.point, 0.28);
      ctx.fill();
      ctx.fillStyle = withAlpha(palette.main, 0.8);
      ctx.textAlign = 'center';
      ctx.fillText(`#${tag}`, x + widths[i] / 2, tagY + 27);
      x += widths[i] + gap;
    });
  }

  // 진행 점
  const dots = Math.max(1, input.lines.length);
  const dotGap = 26;
  const dotsWidth = (dots - 1) * dotGap;
  const dotsY = 1572;
  for (let i = 0; i < dots; i += 1) {
    const active = i === input.lineIndex;
    ctx.beginPath();
    ctx.arc(w / 2 - dotsWidth / 2 + i * dotGap, dotsY, active ? 7 : 4, 0, Math.PI * 2);
    ctx.fillStyle = active ? palette.main : withAlpha(palette.main, 0.22);
    ctx.fill();
  }

  // 금빛 룰 + 푸터
  ctx.strokeStyle = withAlpha(palette.point, 0.7);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 48, 1642);
  ctx.lineTo(w / 2 + 48, 1642);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `600 25px ${sans}`;
  ctx.fillStyle = withAlpha(palette.deco, 0.8);
  ctx.fillText('해무리 · @haemuri.saju', w / 2, 1764);
  ctx.font = `400 22px ${sans}`;
  ctx.fillStyle = withAlpha(palette.deco, 0.58);
  ctx.fillText('같은 사주엔 같은 답 · 프로필 링크에서 내 여덟 글자 보기', w / 2, 1810);

  // 매화 잎 하나 — 시간에 따라 아주 조금 흔들립니다.
  ctx.save();
  ctx.translate(w - 150, h - 230 + Math.sin(input.time * 0.7) * 6);
  ctx.rotate(Math.sin(input.time * 0.5) * 0.05);
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 9, 0.6, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha('#C0506B', 0.32);
  ctx.fill();
  ctx.restore();
}

export interface CardFrameInput {
  palette: Palette;
  label: string;
  big: string;
  body: string;
  footer: string;
  index: number;
  total: number;
  fontsReady: boolean;
}

/** 카드뉴스 한 장 (1080×1350, 4:5) */
export function drawCard(ctx: CanvasRenderingContext2D, input: CardFrameInput): void {
  const { palette, fontsReady, index, total } = input;
  const w = CARD_W;
  const h = CARD_H;
  const serif = serifStack(fontsReady);
  const sans = sansStack(fontsReady);
  const isCover = index === 0;
  const isEnd = index === total - 1;

  if (isCover || isEnd) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, palette.main);
    g.addColorStop(1, palette.deco);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else {
    drawPaper(ctx, w, h, palette.bg);
  }
  drawPlum(ctx, w, palette, 1.5);

  // 금빛 테 — 장마다 45°씩 회전해 마지막 장에서 한 바퀴가 됩니다.
  const angle = ((index * 45 + 45) * Math.PI) / 180;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(angle);
  ctx.strokeStyle = withAlpha(palette.point, isCover || isEnd ? 0.85 : 0.7);
  ctx.lineWidth = 3;
  const side = Math.min(w, h) - 120;
  ctx.strokeRect(-side / 2, -side / 2, side, side);
  ctx.restore();

  // 가운데를 비우는 대신 먹 원(엔소)을 옅게 둡니다 — 여백이 의도로 읽히도록.
  ctx.save();
  ctx.translate(w / 2, h / 2 - 26);
  ctx.rotate(-0.22);
  ctx.strokeStyle = withAlpha(palette.point, isCover || isEnd ? 0.32 : 0.26);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 296, Math.PI * 0.16, Math.PI * 1.94);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 214, Math.PI * 0.62, Math.PI * 1.52);
  ctx.strokeStyle = withAlpha(palette.deco, isCover || isEnd ? 0.18 : 0.12);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  const ink = isCover || isEnd ? '#FFFDF7' : palette.main;
  const subInk = isCover || isEnd ? withAlpha('#FFFDF7', 0.72) : withAlpha(palette.deco, 0.85);

  ctx.textAlign = 'left';
  ctx.font = `600 26px ${sans}`;
  ctx.fillStyle = subInk;
  ctx.fillText(input.label, 92, 148);

  // 본문 카드는 글자 덩어리를 세로 가운데에 놓습니다.
  const bigSize = isCover ? 84 : isEnd ? 72 : 68;
  const bigLead = isCover ? 106 : 90;
  ctx.font = `700 ${bigSize}px ${serif}`;

  const bigParts: string[] = [];
  for (const piece of input.big.split('\n')) {
    bigParts.push(...wrapCanvasLines(ctx, piece, w - 200));
  }

  ctx.font = `400 ${isCover ? 33 : 32}px ${sans}`;
  const bodyParts = input.body
    ? wrapCanvasLines(ctx, input.body.replace(/\n/g, ' '), w - 200).slice(0, isCover || isEnd ? 4 : 7)
    : [];
  const bodyLead = 52;
  const blockH = bigParts.length * bigLead + (bodyParts.length ? 34 + bodyParts.length * bodyLead : 0);

  // 표지·엔딩은 가운데, 본문은 위에서 시작해 아래 여백을 워드마크 자리로 남깁니다.
  const startY = isCover || isEnd ? Math.max(360, (h - blockH) / 2 - 70) : 350;

  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  ctx.font = `700 ${bigSize}px ${serif}`;
  let y = startY;
  for (const part of bigParts) {
    ctx.fillText(part, 92, y);
    y += bigLead;
  }

  if (bodyParts.length > 0) {
    y += 34 - bodyLead;
    ctx.font = `400 ${isCover ? 33 : 32}px ${sans}`;
    ctx.fillStyle = isCover || isEnd ? withAlpha('#FFFDF7', 0.84) : withAlpha(palette.main, 0.8);
    for (const part of bodyParts) {
      ctx.fillText(part, 92, y);
      y += bodyLead;
    }
  }

  // 하단 머리 — 얇은 금선과 워드마크
  ctx.strokeStyle = withAlpha(palette.point, isCover || isEnd ? 0.7 : 0.6);
  ctx.lineWidth = 2;
  const markY = isCover || isEnd ? 1082 : 1042;
  ctx.beginPath();
  ctx.moveTo(92, markY);
  ctx.lineTo(262, markY);
  ctx.stroke();

  ctx.font = `600 24px ${serif}`;
  ctx.fillStyle = isCover || isEnd ? withAlpha('#FFFDF7', 0.78) : withAlpha(palette.main, 0.62);
  ctx.fillText('해무리', 92, markY + 46);
  ctx.font = `500 17px ${sans}`;
  ctx.fillStyle = subInk;
  ctx.fillText('HAEMURI · 같은 사주엔 같은 답', 174, markY + 45);

  ctx.textAlign = 'left';
  ctx.font = `500 24px ${sans}`;
  ctx.fillStyle = subInk;
  ctx.fillText(input.footer, 92, h - 78);

  ctx.textAlign = 'right';
  ctx.font = `600 26px ${sans}`;
  ctx.fillText(`${index + 1} / ${total}`, w - 92, h - 78);
}

/** 미리보기용 캔버스 준비 — CSS 크기와 상관없이 1080×1920(또는 카드 1080×1350) 좌표로 그립니다. */
export function prepareCanvas(
  canvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
  virtualW: number = REEL_W,
  virtualH: number = REEL_H,
): CanvasRenderingContext2D | null {
  const dpr = Math.min(2, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform((dpr * cssWidth) / virtualW, 0, 0, (dpr * cssHeight) / virtualH, 0, 0);
  return ctx;
}
