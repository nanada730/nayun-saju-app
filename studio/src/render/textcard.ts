/**
 * textcard.ts — 대문글·자막·CTA 글자 그리기.
 * 미리보기 캔버스와 실제 녹화 프레임이 같은 함수를 쓰기 때문에, 사용자가 드래그로 맞춘
 * 위치·크기·폰트·스타일이 영상 파일에도 똑같이 들어갑니다.
 */
import type { FontKey, TextCard, TextSkin } from '../lib/editor';
import { FALLBACK_SANS, FALLBACK_SERIF, PEN, SANS, SERIF } from '../lib/fonts';
import { hash01 } from './motion';

export const TEXT_W = 1080;
export const TEXT_H = 1920;

export interface TextLine {
  text: string;
  width: number;
  /** 강조 색으로 그릴 구간 */
  accents: { start: number; end: number }[];
  plain: string;
}

export interface TextLayout {
  lines: TextLine[];
  fontSize: number;
  lineHeight: number;
  blockW: number;
  blockH: number;
  padding: number;
}

export function fontStackFor(font: FontKey, fontsReady: boolean): string {
  if (font === 'myeongjo') return fontsReady ? `${SERIF}, ${FALLBACK_SERIF}` : FALLBACK_SERIF;
  if (font === 'pen') return `"${PEN}", "Apple SD Gothic Neo", cursive, sans-serif`;
  return fontsReady ? `${SANS}, ${FALLBACK_SANS}` : FALLBACK_SANS;
}

function weightFor(font: FontKey): number {
  if (font === 'impact') return 900;
  if (font === 'pen') return 400;
  if (font === 'myeongjo') return 700;
  return 700;
}

function letterSpacingFor(font: FontKey): number {
  if (font === 'impact') return -0.035;
  if (font === 'pen') return 0.01;
  return -0.01;
}

/** `*복권*` 처럼 별표로 감싼 낱말만 강조 색으로 그립니다. */
function tokensOf(text: string): { word: string; accent: boolean }[] {
  const tokens: { word: string; accent: boolean }[] = [];
  const parts = text.split(/(\*[^*]+\*)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      tokens.push({ word: part.slice(1, -1), accent: true });
    } else {
      for (const word of part.split(/(\s+)/)) {
        if (word.trim()) tokens.push({ word, accent: false });
      }
    }
  }
  return tokens;
}

let measureCanvas: HTMLCanvasElement | null = null;
function measureCtx(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!measureCanvas) measureCanvas = document.createElement('canvas');
  return measureCanvas.getContext('2d');
}

function applyFont(ctx: CanvasRenderingContext2D, card: TextCard, fontsReady: boolean, size: number): void {
  ctx.font = `${weightFor(card.font)} ${size}px ${fontStackFor(card.font, fontsReady)}`;
  const spacing = letterSpacingFor(card.font) * size;
  const withSpacing = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ('letterSpacing' in ctx) withSpacing.letterSpacing = `${spacing}px`;
}

/** 글자 배치 계산 — 줄·폭·높이. 오버레이 박스도 이 값을 그대로 씁니다. */
export function layoutTextCard(text: string, card: TextCard, fontsReady: boolean): TextLayout {
  const ctx = measureCtx();
  const fontSize = Math.round(card.size);
  const lineHeight = Math.round(fontSize * 1.32);
  const maxWidth = TEXT_W * card.width;
  const lines: TextLine[] = [];
  if (!ctx) {
    return { lines: [], fontSize, lineHeight, blockW: maxWidth, blockH: 0, padding: 0 };
  }
  applyFont(ctx, card, fontsReady, fontSize);
  const tokens = tokensOf(text);
  let current = '';
  let currentAccents: { start: number; end: number }[] = [];
  let currentWidth = 0;

  const flush = () => {
    if (!current.trim()) {
      current = '';
      currentAccents = [];
      currentWidth = 0;
      return;
    }
    const plain = current.replace(/\s+$/, '');
    lines.push({ text: plain, plain, width: ctx.measureText(plain).width, accents: currentAccents });
    current = '';
    currentAccents = [];
    currentWidth = 0;
  };

  for (const token of tokens) {
    const piece = current ? ` ${token.word}` : token.word;
    const width = ctx.measureText(piece).width;
    if (currentWidth + width > maxWidth && current) {
      flush();
      // 다음 줄 첫 낱말
      const head = token.word;
      current = head;
      currentWidth = ctx.measureText(head).width;
      currentAccents = token.accent ? [{ start: 0, end: head.length }] : [];
    } else {
      const start = current.length + (current ? 1 : 0);
      current += piece;
      currentWidth += width;
      if (token.accent) currentAccents.push({ start, end: start + token.word.length });
    }
    // 낱말 하나가 폭을 넘으면 글자 단위로 자릅니다.
    if (!current && ctx.measureText(token.word).width > maxWidth) {
      let chunk = '';
      for (const char of token.word) {
        if (ctx.measureText(chunk + char).width > maxWidth && chunk) {
          lines.push({ text: chunk, plain: chunk, width: ctx.measureText(chunk).width, accents: [] });
          chunk = char;
        } else {
          chunk += char;
        }
      }
      current = chunk;
      currentWidth = ctx.measureText(chunk).width;
    }
  }
  flush();

  const blockW = Math.min(maxWidth, lines.reduce((max, line) => Math.max(max, line.width), 0));
  const padding = card.skin === 'plate' ? Math.round(fontSize * 0.44) : 0;
  const blockH = lines.length * lineHeight + padding * 2;
  return { lines, fontSize, lineHeight, blockW, blockH, padding };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function hexToRgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface DrawTextOptions {
  text: string;
  card: TextCard;
  fontsReady: boolean;
  /** 등장 진행 0~1 */
  progress?: number;
  /** CTA 컷이면 금색 알약 */
  pill?: boolean;
  /** 자막 뒤 아주 옅은 판 — 사진 위 가독성 */
  scrim?: boolean;
  /** 글자 위에 얹는 강조 애니메이션(강조 표정) */
  punch?: number;
}

/** 글자 덩어리를 그립니다. 반환값은 실제 그린 영역(1080×1920 기준). */
export function drawTextCard(ctx: CanvasRenderingContext2D, options: DrawTextOptions): TextLayout & { top: number; left: number } {
  const { card, fontsReady } = options;
  const layout = layoutTextCard(options.text, card, fontsReady);
  const centerX = card.x * TEXT_W;
  const centerY = card.y * TEXT_H;
  const progress = options.progress ?? 1;
  const eased = Math.min(1, Math.max(0, progress * 1.35));
  const rise = (1 - eased) * 26;
  const pop = 0.94 + eased * 0.06 + (options.punch ?? 0) * 0.02;
  const left = card.align === 'left' ? centerX - TEXT_W * card.width * 0.5 : card.align === 'right' ? centerX + TEXT_W * card.width * 0.5 - layout.blockW : centerX - layout.blockW / 2;
  const top = centerY - layout.blockH / 2;

  ctx.save();
  ctx.globalAlpha = Math.min(1, 0.15 + eased * 0.95);
  ctx.translate(centerX, centerY + rise);
  ctx.scale(pop, pop);
  ctx.translate(-centerX, -centerY);

  if (options.scrim) {
    const scrim = ctx.createLinearGradient(0, top - 60, 0, top + layout.blockH + 80);
    scrim.addColorStop(0, 'rgba(6,9,18,0)');
    scrim.addColorStop(0.35, 'rgba(6,9,18,0.28)');
    scrim.addColorStop(0.75, 'rgba(6,9,18,0.28)');
    scrim.addColorStop(1, 'rgba(6,9,18,0)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, top - 60, TEXT_W, layout.blockH + 140);
  }

  if (card.skin === 'plate' || options.pill) {
    const padX = layout.padding || Math.round(layout.fontSize * 0.44);
    const padY = layout.padding || Math.round(layout.fontSize * 0.34);
    const boxX = left - padX;
    const boxY = top - padY;
    const boxW = layout.blockW + padX * 2;
    const boxH = layout.blockH - layout.padding * 2 + padY * 2;
    ctx.save();
    ctx.shadowColor = 'rgba(4, 7, 16, 0.35)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 10;
    roundRect(ctx, boxX, boxY, boxW, boxH, Math.min(boxH / 2, options.pill ? boxH / 2 : 30));
    ctx.fillStyle = options.pill ? 'rgba(20, 16, 30, 0.72)' : 'rgba(9, 13, 26, 0.55)';
    ctx.fill();
    ctx.restore();
    if (options.pill) {
      roundRect(ctx, boxX, boxY, boxW, boxH, boxH / 2);
      ctx.strokeStyle = hexToRgba(card.accent, 0.85);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  applyFont(ctx, card, fontsReady, layout.fontSize);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  layout.lines.forEach((line, index) => {
    const y = top + layout.padding + layout.lineHeight * (index + 0.5);
    let x = left;
    if (card.align === 'center') x = centerX - line.width / 2;
    if (card.align === 'right') x = left + (layout.blockW - line.width);

    const drawLine = (fill: string, accentRanges: { start: number; end: number }[]) => {
      const segments: { text: string; accent: boolean }[] = [];
      let cursor = 0;
      for (const range of accentRanges) {
        if (range.start > cursor) segments.push({ text: line.text.slice(cursor, range.start), accent: false });
        segments.push({ text: line.text.slice(range.start, range.end), accent: true });
        cursor = range.end;
      }
      if (cursor < line.text.length) segments.push({ text: line.text.slice(cursor), accent: false });
      let pen = x;
      for (const segment of segments) {
        if (!segment.text) continue;
        ctx.fillStyle = segment.accent ? card.accent : fill;
        ctx.fillText(segment.text, pen, y);
        pen += ctx.measureText(segment.text).width;
      }
    };

    if (card.skin === 'outline' || options.pill) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      ctx.strokeStyle = 'rgba(8, 11, 22, 0.82)';
      ctx.lineWidth = Math.max(4, layout.fontSize * 0.2);
      const strokeLine = () => {
        const segments: { text: string; accent: boolean }[] = [];
        let cursor = 0;
        for (const range of line.accents) {
          if (range.start > cursor) segments.push({ text: line.text.slice(cursor, range.start), accent: false });
          segments.push({ text: line.text.slice(range.start, range.end), accent: true });
          cursor = range.end;
        }
        if (cursor < line.text.length) segments.push({ text: line.text.slice(cursor), accent: false });
        let pen = x;
        for (const segment of segments) {
          if (!segment.text) continue;
          ctx.strokeText(segment.text, pen, y);
          pen += ctx.measureText(segment.text).width;
        }
      };
      strokeLine();
      ctx.strokeStyle = 'rgba(8, 11, 22, 0.35)';
      ctx.lineWidth = Math.max(7, layout.fontSize * 0.34);
      strokeLine();
      ctx.restore();
    }

    if (card.skin === 'shadow' || card.skin === 'plate' || card.skin === 'outline' || options.pill) {
      ctx.save();
      ctx.shadowColor = 'rgba(4, 7, 16, 0.6)';
      ctx.shadowBlur = layout.fontSize * 0.34;
      ctx.shadowOffsetY = layout.fontSize * 0.06;
      drawLine(card.color, line.accents);
      ctx.restore();
    } else {
      drawLine(card.color, line.accents);
    }

    // 별가루 같은 미세 하이라이트 — 강조 컷에서 글자가 살아 있는 느낌
    if ((options.punch ?? 0) > 0.15 && index === 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.5, (options.punch ?? 0) * 0.4);
      ctx.fillStyle = hexToRgba(card.accent, 0.8);
      for (let i = 0; i < 6; i += 1) {
        const sx = x + hash01(i + 2) * line.width;
        const sy = y - layout.fontSize * 0.5 - hash01(i + 5) * 14;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.6 + hash01(i) * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  });

  ctx.restore();
  return { ...layout, top, left };
}

/** 오버레이(드래그 박스)용 — 같은 배치 값을 화면 비율로 돌려줍니다. */
export function boxOf(text: string, card: TextCard, fontsReady: boolean): { x: number; y: number; w: number; h: number } {
  const layout = layoutTextCard(text, card, fontsReady);
  const padX = layout.padding || (card.skin === 'plate' ? Math.round(layout.fontSize * 0.44) : 0);
  const w = (layout.blockW + padX * 2) / TEXT_W;
  const h = Math.max(layout.blockH, layout.fontSize) / TEXT_H;
  return {
    x: card.x - w / 2,
    y: card.y - h / 2,
    w,
    h,
  };
}

export const SKIN_HINT: Record<TextSkin, string> = {
  outline: '사진 위에서도 또렷한 검은 테두리',
  shadow: '부드러운 그림자만',
  plate: '반투명 박스 위에 글자',
  plain: '테두리 없이 글자만',
};
