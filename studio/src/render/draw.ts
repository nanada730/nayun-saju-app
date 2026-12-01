/**
 * 캔버스 그리기 — 릴스 프레임(1080×1920)과 카드뉴스(1080×1350).
 * 시간 t를 넣으면 그 순간의 그림이 나오는 순수 그리기 함수라,
 * 미리보기 재생과 WebM 녹화가 완전히 같은 그림을 씁니다.
 */
import { categoryOf } from '../lib/catalog';
import type { CategoryId, ContentPack, Slide } from '../lib/types';
import { SANS, SERIF } from './fonts';
import {
  auroraAt,
  clamp01,
  easeOutCubic,
  enterProgress,
  frameAt,
  lineSchedule,
  particleAt,
  seededParticles,
  totalDuration,
} from './timeline';

export const VIDEO_W = 1080;
export const VIDEO_H = 1920;
export const CARD_W = 1080;
export const CARD_H = 1350;

interface Palette {
  accent: [string, string];
  ink: string;
}

const paletteOf = (id: CategoryId): Palette => {
  const c = categoryOf(id);
  return { accent: c.accent, ink: c.ink };
};

/** 한국어 줄바꿈 — 공백 기준으로 접고, 한 단어가 너무 길면 글자로 자릅니다 */
export function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 99,
): string[] {
  const out: string[] = [];
  for (const rawLine of text.split('\n')) {
    const words = rawLine.split(' ').filter((w) => w.length > 0);
    if (!words.length) { out.push(''); continue; }
    let cur = '';
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(next).width <= maxWidth) { cur = next; continue; }
      if (cur) out.push(cur);
      if (ctx.measureText(w).width > maxWidth) {
        // 아주 긴 낱말은 글자 단위로
        let buf = '';
        for (const ch of w) {
          if (ctx.measureText(buf + ch).width > maxWidth) { out.push(buf); buf = ch; }
          else buf += ch;
        }
        cur = buf;
      } else {
        cur = w;
      }
    }
    if (cur) out.push(cur);
  }
  return out.slice(0, maxLines);
}

function font(size: number, weight: number | string = 700, family = SANS): string {
  return `${weight} ${size}px "${family}", "Apple SD Gothic Neo", system-ui, sans-serif`;
}

/** 제목 자동 크기 — 줄이 너무 짧게 떨어지거나 줄 수를 넘으면 한 단계 줄입니다 */
export function fitHeadline(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
  sizes: number[],
  weight: number | string = 800,
): { size: number; lines: string[] } {
  let best = { size: sizes[sizes.length - 1], lines: [] as string[] };
  for (const size of sizes) {
    ctx.font = font(size, weight, SANS);
    const lines = wrapText(ctx, text, maxWidth, 99);
    const last = lines[lines.length - 1] ?? '';
    const orphan = lines.length > 1 && [...last.replace(/\s/g, '')].length <= 3;
    best = { size, lines };
    if (lines.length <= maxLines && !orphan) return best;
  }
  ctx.font = font(best.size, weight, SANS);
  return { ...best, lines: best.lines.slice(0, maxLines) };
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

/** 배경 — 남색 바탕 + 카테고리 오로라 + 별빛 + 비네트 */
function drawBackground(ctx: CanvasRenderingContext2D, pal: Palette, t: number, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, w * 0.4, h);
  g.addColorStop(0, '#070912');
  g.addColorStop(0.45, '#0C1020');
  g.addColorStop(1, shade(pal.accent[1], -0.55));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [i, a] of auroraAt(t).entries()) {
    const cx = a.x * w;
    const cy = a.y * h;
    const r = a.r * Math.max(w, h) * 0.62;
    const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const color = i % 2 === 0 ? pal.accent[0] : pal.accent[1];
    rg.addColorStop(0, hexA(color, 0.30 * a.a));
    rg.addColorStop(0.45, hexA(color, 0.10 * a.a));
    rg.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  }

  // 별빛
  for (const p of seededParticles(110)) {
    const pos = particleAt(p, t);
    ctx.globalAlpha = Math.max(0, pos.alpha) * 0.85;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(pos.x * w, pos.y * h, p.r * (w / 1080) * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // 아래쪽 비네트
  const vg = ctx.createLinearGradient(0, h * 0.55, 0, h);
  vg.addColorStop(0, 'rgba(4,6,12,0)');
  vg.addColorStop(1, 'rgba(4,6,12,0.86)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
}

function hexA(hex: string, alpha: number): string {
  const v = hex.replace('#', '');
  const n = parseInt(v.length === 3 ? v.split('').map((c) => c + c).join('') : v, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function shade(hex: string, amount: number): string {
  const v = hex.replace('#', '');
  const n = parseInt(v, 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + 255 * amount)));
  return `rgb(${f((n >> 16) & 255)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}

function drawBrand(ctx: CanvasRenderingContext2D, w: number, pal: Palette, y = 86) {
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F7F3EA';
  ctx.font = font(38, 700, SERIF);
  ctx.fillText('해무리', 72, y);
  const wBrand = ctx.measureText('해무리').width;
  ctx.font = font(24, 600, SANS);
  ctx.fillStyle = hexA('#FFFFFF', 0.5);
  ctx.fillText('@haemuri.saju', 72 + wBrand + 18, y + 2);
  // 오른쪽 작은 원 (달)
  ctx.beginPath();
  ctx.fillStyle = hexA(pal.accent[0], 0.9);
  ctx.arc(w - 82, y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawChip(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  pal: Palette,
  align: 'left' | 'right' = 'left',
) {
  ctx.save();
  ctx.font = font(28, 700, SANS);
  const padX = 26;
  const w = ctx.measureText(text).width + padX * 2;
  const h = 62;
  const left = align === 'right' ? x - w : x;
  ctx.fillStyle = hexA('#FFFFFF', 0.07);
  roundRect(ctx, left, y - h / 2, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = hexA(pal.accent[0], 0.5);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = pal.ink;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, left + padX, y + 1);
  ctx.restore();
}

function drawProgress(
  ctx: CanvasRenderingContext2D,
  pal: Palette,
  t: number,
  total: number,
  w: number,
  h: number,
  scenes = 5,
) {
  const pad = 72;
  const y = h - 96;
  ctx.save();
  ctx.fillStyle = hexA('#FFFFFF', 0.12);
  roundRect(ctx, pad, y, w - pad * 2, 7, 4);
  ctx.fill();
  const p = clamp01(total ? t / total : 0);
  const grad = ctx.createLinearGradient(pad, 0, w - pad, 0);
  grad.addColorStop(0, pal.accent[0]);
  grad.addColorStop(1, pal.accent[1]);
  ctx.fillStyle = grad;
  roundRect(ctx, pad, y, Math.max(7, (w - pad * 2) * p), 7, 4);
  ctx.fill();
  // 장면 점
  for (let i = 0; i < scenes; i++) {
    const cx = pad + ((w - pad * 2) * (i + 0.5)) / scenes;
    ctx.beginPath();
    ctx.fillStyle = hexA('#FFFFFF', (i + 0.5) / scenes <= p ? 0.85 : 0.22);
    ctx.arc(cx, y + 34, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export interface VideoOptions {
  /** 카드 푸터 대신 쓰는 작은 문구 */
  tagline?: string;
  brand?: boolean;
}

/** 릴스 프레임 한 장 */
export function drawVideoFrame(
  ctx: CanvasRenderingContext2D,
  pack: ContentPack,
  t: number,
  opts: VideoOptions = {},
) {
  const w = VIDEO_W;
  const h = VIDEO_H;
  const pal = paletteOf(pack.categoryId);
  const total = totalDuration(pack.scenes);
  const f = frameAt(t, pack.scenes);
  const scene = f.scene;

  ctx.save();
  ctx.clearRect(0, 0, w, h);
  drawBackground(ctx, pal, t, w, h);
  drawBrand(ctx, w, pal);

  const enter = 0.88 + 0.12 * enterProgress(f.local);
  const shift = (1 - enter) * 46;

  if (scene.kind === 'hook') {
    drawChip(ctx, `${categoryOf(pack.categoryId).emoji} ${categoryOf(pack.categoryId).label}`, 72, 250, pal);
    if (pack.chart) drawChip(ctx, pack.chart.badge, w - 72, 250, pal, 'right');

    // 큰 제목은 화면 가운데쯤에
    ctx.save();
    ctx.font = font(96, 800, SANS);
    const lines = wrapText(ctx, scene.head, w - 160, 3);
    const blockH = lines.length * 122;
    let y = Math.max(560, (h - blockH) / 2 - 40) + shift;

    ctx.globalAlpha = 0.9 * enter;
    ctx.fillStyle = pal.ink;
    ctx.font = font(30, 700, SANS);
    ctx.fillText(pack.id.replace('-', ' · '), 74, y - 92);

    ctx.globalAlpha = enter;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = font(96, 800, SANS);
    for (const line of lines) {
      ctx.fillText(line, 72, y);
      y += 122;
    }

    const grad = ctx.createLinearGradient(72, 0, 72 + 220, 0);
    grad.addColorStop(0, pal.accent[0]);
    grad.addColorStop(1, hexA(pal.accent[1], 0));
    ctx.fillStyle = grad;
    ctx.fillRect(74, y + 22, 220 * enter, 5);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.55 * enter;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = font(32, 600, SERIF);
    ctx.fillText('하늘의 징조를 읽듯, 여덟 글자를 읽습니다', 74, h - 210);
    ctx.restore();
    drawProgress(ctx, pal, t, total, w, h, pack.scenes.length);
    ctx.restore();
    return;
  }

  if (scene.kind === 'cta') {
    ctx.save();
    ctx.globalAlpha = enter;
    ctx.textAlign = 'center';
    ctx.fillStyle = hexA('#FFFFFF', 0.55);
    ctx.font = font(30, 700, SANS);
    ctx.fillText('내 여덟 글자는 여기서', w / 2, 520 + shift);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = font(78, 800, SANS);
    const head = wrapText(ctx, scene.head, w - 200, 3);
    let y = 640 + shift;
    for (const line of head) {
      ctx.fillText(line, w / 2, y);
      y += 100;
    }

    ctx.font = font(40, 600, SANS);
    ctx.fillStyle = hexA('#FFFFFF', 0.8);
    for (const line of wrapText(ctx, scene.lines.join(' '), w - 240, 3)) {
      ctx.fillText(line, w / 2, y + 40);
      y += 62;
    }

    // 브랜드 판
    const boxW = w - 220;
    const boxY = Math.min(1160, y + 120);
    ctx.fillStyle = hexA('#FFFFFF', 0.07);
    roundRect(ctx, 110, boxY, boxW, 300, 40);
    ctx.fill();
    ctx.strokeStyle = hexA(pal.accent[0], 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#F7F3EA';
    ctx.font = font(64, 700, SERIF);
    ctx.fillText('해무리', w / 2, boxY + 110);
    ctx.fillStyle = hexA('#FFFFFF', 0.75);
    ctx.font = font(30, 600, SANS);
    ctx.fillText('@haemuri.saju · 무료 사주', w / 2, boxY + 176);
    ctx.fillStyle = hexA(pal.ink, 0.95);
    ctx.font = font(30, 700, SANS);
    ctx.fillText('프로필 링크에서 바로 열려요', w / 2, boxY + 234);
    ctx.restore();

    drawProgress(ctx, pal, t, total, w, h, pack.scenes.length);
    ctx.restore();
    return;
  }

  // 본문 장면 — 제목·자막 블록을 화면 가운데에 놓습니다
  const idx = f.index;

  // 배경 워터마크 번호
  ctx.save();
  ctx.globalAlpha = 0.055;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'right';
  ctx.font = font(360, 800, SANS);
  ctx.fillText(String(idx).padStart(2, '0'), w - 40, 470);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.8 * enter;
  ctx.fillStyle = pal.accent[0];
  ctx.font = font(32, 800, SANS);
  ctx.fillText(`컷 ${idx}`, 74, 300 + shift);
  ctx.restore();

  // 표시할 줄: 자막이 없으면 카드 본문 첫 문장을 부드럽게 깔아 줍니다
  const soft = pack.slides[idx]?.body?.split('\n').filter(Boolean)[0] ?? '';
  const subSource = scene.lines.length ? scene.lines : soft ? [soft] : [];

  ctx.save();
  ctx.font = font(82, 800, SANS);
  const headLines = wrapText(ctx, scene.head, w - 160, 3);
  ctx.font = font(46, 600, SANS);
  const subBlocks = subSource.map((l) => wrapText(ctx, l, w - 190, 4));
  const subCount = subBlocks.reduce((n, b) => n + b.length, 0);
  const blockH = headLines.length * 108 + 56 + subCount * 66 + (subBlocks.length - 1) * 16;
  let y = Math.max(500, (h - blockH) / 2 - 30) + shift;

  ctx.globalAlpha = enter;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = font(82, 800, SANS);
  for (const line of headLines) {
    ctx.fillText(line, 72, y);
    y += 108;
  }

  ctx.globalAlpha = 0.35 * enter;
  ctx.fillStyle = hexA(pal.accent[0], 0.9);
  ctx.fillRect(74, y - 34, 96, 4);
  ctx.restore();

  const sat = lineSchedule(subSource.length, f.local);
  ctx.save();
  ctx.font = font(46, 600, SANS);
  let cy = y + 30;
  subBlocks.forEach((block, i) => {
    const a = scene.lines.length ? (sat[i] ?? 0) : 0.55 * enter;
    if (a <= 0) return;
    ctx.globalAlpha = a * (scene.lines.length ? 0.94 : 0.7);
    ctx.fillStyle = i === scene.lines.length - 1 && pack.chart && scene.lines.length > 0
      ? pal.ink
      : hexA('#FFFFFF', 0.86);
    for (const wrapped of block) {
      ctx.fillText(wrapped, 74, cy);
      cy += 66;
    }
    cy += 16;
  });
  ctx.restore();

  // 하단 맥락
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = font(26, 600, SANS);
  ctx.fillText(`${pack.id} · ${categoryOf(pack.categoryId).label}`, 74, h - 150);
  ctx.restore();

  drawProgress(ctx, pal, t, total, w, h, pack.scenes.length);
  ctx.restore();
}

/** 카드뉴스 한 장 */
export function drawCardFrame(ctx: CanvasRenderingContext2D, pack: ContentPack, index: number) {
  const w = CARD_W;
  const h = CARD_H;
  const pal = paletteOf(pack.categoryId);
  const slide: Slide = pack.slides[index] ?? pack.slides[0];
  const total = pack.slides.length;

  ctx.save();
  ctx.clearRect(0, 0, w, h);
  drawBackground(ctx, pal, index * 1.7 + 2.2, w, h);

  // 장식 — 오른쪽 위 얇은 원호
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = hexA(pal.accent[0], 0.9);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w - 60, 40, 300, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w - 60, 40, 360, Math.PI * 0.2, Math.PI * 0.8);
  ctx.strokeStyle = hexA('#FFFFFF', 0.5);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // 상단 라벨
  ctx.save();
  ctx.font = font(26, 700, SANS);
  ctx.fillStyle = hexA('#FFFFFF', 0.5);
  ctx.textBaseline = 'middle';
  ctx.fillText(slide.label, 76, 96);
  ctx.textAlign = 'right';
  ctx.fillStyle = hexA(pal.ink, 0.75);
  ctx.fillText(`${categoryOf(pack.categoryId).emoji} ${categoryOf(pack.categoryId).label}`, w - 76, 96);
  ctx.restore();

  // 얇은 선
  ctx.fillStyle = hexA('#FFFFFF', 0.12);
  ctx.fillRect(76, 130, w - 152, 1);

  const isCover = slide.kind === 'cover';
  const isCta = slide.kind === 'cta';

  // 본문 카드 아래쪽 큰 번호 워터마크
  if (!isCover && !isCta) {
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'right';
    ctx.font = font(420, 800, SANS);
    ctx.fillText(String(index + 1).padStart(2, '0'), w - 40, h - 150);
    ctx.restore();
  }


  // 큰 글씨
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'alphabetic';
  const fit = fitHeadline(ctx, slide.big, w - 152, 4, isCover ? [118, 110, 102, 94, 86] : [92, 86, 80, 74]);
  const bigSize = fit.size;
  const bigLines = fit.lines;

  // 본문 줄 수를 먼저 세서 블록을 카드 가운데에 놓습니다
  const bodySize = isCover ? 38 : 46;
  ctx.font = font(bodySize, 600, SANS);
  const paras = slide.body.split('\n').filter((p) => p.trim());
  const bodyBlocks = paras.map((p) => wrapText(ctx, p, w - 152, 12));
  const bodyCount = bodyBlocks.reduce((n, b) => n + b.length, 0);
  const contentH = bigLines.length * bigSize * 1.2 + 60 + bodyCount * bodySize * 1.62 + bodyBlocks.length * 12;
  const topLimit = isCover ? 260 : 230;
  const bottomLimit = h - (isCta ? 380 : 250);
  let y = Math.max(topLimit, topLimit + ((bottomLimit - topLimit) - contentH) / 2) + bigSize * 0.82;

  for (const line of bigLines) {
    ctx.fillText(line, 76, y);
    y += bigSize * 1.2;
  }
  ctx.restore();

  // 액센트 선
  ctx.save();
  const grad = ctx.createLinearGradient(76, 0, 76 + 260, 0);
  grad.addColorStop(0, pal.accent[0]);
  grad.addColorStop(1, hexA(pal.accent[1], 0));
  ctx.fillStyle = grad;
  ctx.fillRect(78, y - bigSize * 0.5, 240, 5);
  ctx.restore();

  // 본문
  const bodyTop = y + 34;
  ctx.save();
  ctx.font = font(bodySize, 600, SANS);
  ctx.fillStyle = hexA('#FFFFFF', isCover ? 0.72 : 0.86);
  let by = bodyTop;
  const maxY = h - (isCta ? 370 : 240);
  for (const block of bodyBlocks) {
    for (const line of block) {
      if (by > maxY) break;
      ctx.fillText(line, 76, by);
      by += bodySize * 1.62;
    }
    by += 12;
  }
  ctx.restore();

  if (isCover && pack.chart) {
    drawChip(ctx, pack.chart.badge, 76, h - 262, pal);
  }
  if (isCta) {
    ctx.save();
    ctx.fillStyle = hexA('#FFFFFF', isCover ? 0.12 : 0.08);
    roundRect(ctx, 76, h - 300, w - 152, 120, 28);
    ctx.fill();
    ctx.strokeStyle = hexA(pal.accent[0], 0.45);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = pal.ink;
    ctx.font = font(30, 700, SANS);
    ctx.textBaseline = 'middle';
    ctx.fillText('내 여덟 글자 무료로 보기', 108, h - 262);
    ctx.fillStyle = hexA('#FFFFFF', 0.62);
    ctx.font = font(26, 600, SANS);
    ctx.fillText('nayun-saju.nanada730.workers.dev', 108, h - 214);
    ctx.restore();
  }

  // 푸터
  ctx.save();
  ctx.font = font(24, 600, SANS);
  ctx.fillStyle = hexA('#FFFFFF', 0.42);
  ctx.textBaseline = 'middle';
  ctx.fillText('해무리 · @haemuri.saju · 같은 사주엔 같은 답', 76, h - 76);
  ctx.textAlign = 'right';
  ctx.fillStyle = hexA('#FFFFFF', 0.5);
  ctx.fillText(`${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, w - 76, h - 76);
  ctx.restore();

  ctx.restore();
}

/** 미리보기 캔버스에 맞춰 그리기 (CSS 크기와 무관하게 논리 좌표 사용) */
export function renderVideo(canvas: HTMLCanvasElement, pack: ContentPack, t: number) {
  canvas.width = VIDEO_W;
  canvas.height = VIDEO_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  drawVideoFrame(ctx, pack, t);
}

export function renderCard(canvas: HTMLCanvasElement, pack: ContentPack, index: number) {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  drawCardFrame(ctx, pack, index);
}

export { easeOutCubic };
