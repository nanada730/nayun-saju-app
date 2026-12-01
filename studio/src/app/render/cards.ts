/**
 * cards.ts — 상황 카드 5장(1080×1350)을 캔버스에 그립니다.
 *
 * 형식은 해무리 카드뉴스와 같습니다.
 *   · 표지·CTA는 먹청(#141B30), 본문은 한지(#F3EDE2)
 *   · 금빛 테가 장마다 45°씩 돌아 마지막 장에서 한 바퀴가 됩니다
 *   · 본문 오른쪽 아래에 장 번호를 크게 흐리게 둡니다
 */
import type { Card, Kit } from '../lib/situationEngine';

export const CARD_W = 1080;
export const CARD_H = 1350;

const INK = '#141B30';
const HANJI = '#F3EDE2';
const GOLD = '#E2BE79';
const PLUM = '#B24A66';

const SERIF = "'SellerSerif', 'Nanum Myeongjo', serif";
const SANS = "'SellerSans', Pretendard, sans-serif";

export type CardOptions = {
  watermark: string;
  handle: string;
  /** 대표색 — 팔레트에서 가져옵니다 */
  accent?: string;
};

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > maxWidth && line) {
      out.push(line);
      line = w;
    } else {
      line = next;
    }
  }
  if (line) out.push(line);
  return out;
}

/** 글자 크기를 줄여 가며 정해진 줄 수 안에 맞춥니다. */
function fitBlock(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
  startSize: number,
  minSize: number,
  weight: number,
  family: string,
  lineHeight = 1.42,
): { rows: string[]; size: number; lh: number } {
  for (let size = startSize; size >= minSize; size -= 3) {
    ctx.font = `${weight} ${size}px ${family}`;
    const rows = wrap(ctx, text, maxWidth);
    if (rows.length <= maxLines) return { rows, size, lh: size * lineHeight };
  }
  ctx.font = `${weight} ${minSize}px ${family}`;
  const rows = wrap(ctx, text, maxWidth);
  return { rows: rows.slice(0, maxLines), size: minSize, lh: minSize * lineHeight };
}

/** 금빛 테 — 장 번호에 따라 모서리 표식이 45°씩 돕니다. */
function drawFrame(ctx: CanvasRenderingContext2D, index: number, dark: boolean) {
  const pad = 52;
  ctx.save();
  ctx.strokeStyle = dark ? 'rgba(226,190,121,0.55)' : 'rgba(180,145,86,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, CARD_W - pad * 2, CARD_H - pad * 2);

  const angle = ((index * 45) % 360) * (Math.PI / 180);
  const cx = CARD_W - pad - 66;
  const cy = pad + 66;
  const r = 30;
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r, 0);
  ctx.closePath();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawKicker(ctx: CanvasRenderingContext2D, text: string, dark: boolean, y: number) {
  ctx.save();
  ctx.font = `600 26px ${SANS}`;
  ctx.fillStyle = dark ? GOLD : '#8a6f3f';
  ctx.textAlign = 'left';
  ctx.fillText(text, 108, y);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = dark ? 'rgba(226,190,121,0.5)' : 'rgba(180,145,86,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(108, y + 22);
  ctx.lineTo(108 + 76, y + 22);
  ctx.stroke();
  ctx.restore();
}

function drawFooter(ctx: CanvasRenderingContext2D, text: string, dark: boolean) {
  ctx.save();
  ctx.font = `500 24px ${SANS}`;
  ctx.fillStyle = dark ? 'rgba(243,237,226,0.62)' : 'rgba(20,27,48,0.45)';
  ctx.textAlign = 'left';
  ctx.fillText(text, 108, CARD_H - 92);
  ctx.restore();
}

/** 연(緣) 표식 — CTA 장의 배경 원 */
function drawEnso(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.strokeStyle = 'rgba(226,190,121,0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0.25 * Math.PI, 1.92 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

export function drawCard(
  ctx: CanvasRenderingContext2D,
  card: Card,
  index: number,
  total: number,
  opts: CardOptions,
) {
  const accent = opts.accent ?? GOLD;
  const dark = card.kind === 'cover' || card.kind === 'cta';
  const bg = dark ? INK : HANJI;

  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  if (dark) {
    const g = ctx.createLinearGradient(0, 0, 0, CARD_H);
    g.addColorStop(0, 'rgba(255,255,255,0.06)');
    g.addColorStop(0.5, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
  } else {
    // 한지 결 — 아주 옅은 가로 줄
    ctx.strokeStyle = 'rgba(20,27,48,0.028)';
    ctx.lineWidth = 1;
    for (let y = 60; y < CARD_H; y += 9) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CARD_W, y);
      ctx.stroke();
    }
  }

  drawFrame(ctx, index, dark);

  if (card.kind === 'cta') drawEnso(ctx, CARD_W / 2, CARD_H * 0.44, 300);

  drawKicker(ctx, card.kicker, dark, 176);

  // 제목·본문을 먼저 재고, 남는 여백 안에서 세로 가운데로 놓습니다.
  const titleSize = card.kind === 'cover' ? 96 : 62;
  const bodySize = card.kind === 'cover' ? 44 : 38;
  const bodyWeight = card.kind === 'cover' ? 500 : 400;
  const titleBlock = fitBlock(ctx, card.title, CARD_W - 216, card.kind === 'cover' ? 3 : 2, titleSize, 44, 700, SERIF, 1.34);
  const bodyBlocks = card.body.map((line) =>
    fitBlock(ctx, line, CARD_W - 236, card.kind === 'cover' ? 3 : 4, bodySize, 28, bodyWeight, SANS, 1.62),
  );

  const gapAfterTitle = 96;
  const bodyGap = 18;
  const contentH =
    titleBlock.rows.length * titleBlock.lh +
    26 +
    gapAfterTitle +
    bodyBlocks.reduce((h, b) => h + b.rows.length * b.lh + bodyGap, 0);

  const top = 258;
  const bottom = CARD_H - 190;
  const weight = card.kind === 'cover' ? 0.16 : 0.34;
  let y = top + Math.max(0, (bottom - top - contentH) * weight);

  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = dark ? HANJI : INK;
  ctx.font = `700 ${titleBlock.size}px ${SERIF}`;
  for (const row of titleBlock.rows) {
    ctx.fillText(row, 108, y);
    y += titleBlock.lh;
  }
  ctx.restore();

  // 금빛 짧은 선
  ctx.save();
  ctx.fillStyle = accent;
  ctx.fillRect(108, y + 26, 92, 4);
  ctx.restore();

  y += gapAfterTitle;
  ctx.save();
  ctx.textAlign = 'left';
  for (const block of bodyBlocks) {
    ctx.fillStyle = dark ? 'rgba(243,237,226,0.9)' : 'rgba(20,27,48,0.86)';
    ctx.font = `${bodyWeight} ${block.size}px ${SANS}`;
    for (const row of block.rows) {
      ctx.fillText(row, 108, y);
      y += block.lh;
    }
    y += bodyGap;
  }
  ctx.restore();

  // 장 번호
  if (!dark) {
    ctx.save();
    ctx.font = `700 168px ${SERIF}`;
    ctx.fillStyle = 'rgba(20,27,48,0.06)';
    ctx.textAlign = 'right';
    ctx.fillText(String(index + 1).padStart(2, '0'), CARD_W - 108, CARD_H - 150);
    ctx.restore();
  }

  if (!dark) {
    ctx.save();
    ctx.strokeStyle = 'rgba(180,145,86,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(108, CARD_H - 132);
    ctx.lineTo(CARD_W - 108, CARD_H - 132);
    ctx.stroke();
    ctx.restore();
  }

  drawFooter(ctx, card.foot ?? `${opts.watermark} · ${opts.handle}`, dark);

  ctx.save();
  ctx.font = `500 22px ${SANS}`;
  ctx.fillStyle = dark ? 'rgba(243,237,226,0.4)' : 'rgba(20,27,48,0.32)';
  ctx.textAlign = 'right';
  ctx.fillText(`${index + 1} / ${total}`, CARD_W - 108, CARD_H - 92);
  ctx.restore();

  ctx.restore();
}

export function cardFileName(kit: Kit, index: number): string {
  const base = kit.title.replace(/\s+/g, '_');
  return `${base}_${String(index + 1).padStart(2, '0')}.png`;
}

/** 카드 5장을 PNG Blob으로 만듭니다. (브라우저 전용) */
export async function renderCardSet(kit: Kit, opts: CardOptions): Promise<{ name: string; blob: Blob }[]> {
  const out: { name: string; blob: Blob }[] = [];
  for (let i = 0; i < kit.cards.length; i += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    drawCard(ctx, kit.cards[i], i, kit.cards.length, opts);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
    if (blob) out.push({ name: cardFileName(kit, i), blob });
  }
  return out;
}

/** 미리보기용 작은 캔버스에 그리기 */
export function paintPreview(canvas: HTMLCanvasElement, kit: Kit, index: number, opts: CardOptions) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  drawCard(ctx, kit.cards[index], index, kit.cards.length, opts);
}
