/**
 * expressions.ts — 「05 · AI 인물 사진」의 표정 5종 · 장면 미리보기.
 * 업로드 사진이나 내장 아바타를 크롭·필터해 다섯 표정과 두 장면을 즉석에서 보여 줍니다.
 * (키가 설정되어 있으면 ai.ts가 만든 실사 이미지를 같은 자리에 넣습니다.)
 */
import type { CropKey, ExpressionKey, Palette } from '../lib/types';
import { EXPRESSION_FILTERS } from './draw';

export interface ThumbOptions {
  expression: ExpressionKey;
  crop: CropKey;
  palette: Palette;
  /** 표정 전용 이미지일 때 — 이미 표정이 담겨 있어 캔버스 필터를 걷어냅니다 */
  dedicated?: boolean;
}

/** 5종 표정 썸네일 (정사각 240×300) */
export function drawExpressionThumb(
  canvas: HTMLCanvasElement,
  image: CanvasImageSource | null,
  options: ThumbOptions,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || 148;
  const h = canvas.clientHeight || 186;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, options.palette.bg);
  g.addColorStop(1, options.palette.sub);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  if (!image) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = `600 ${Math.round(w * 0.16)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('사진', w / 2, h / 2 + 6);
    return;
  }

  const iw = 'width' in image ? Number(image.width) : w;
  const ih = 'height' in image ? Number(image.height) : h;
  if (!iw || !ih) return;

  const zoom = options.crop === 'face' ? 1.7 : 1.12;
  const scale = Math.max(w / iw, h / ih) * zoom;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (w - dw) / 2;
  const dy = (h - dh) * (options.crop === 'face' ? 0.36 : 0.44);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  ctx.filter = options.dedicated ? 'none' : EXPRESSION_FILTERS[options.expression];
  ctx.drawImage(image, dx, dy, dw, dh);
  ctx.filter = 'none';
  if (options.expression === 'happy' || options.expression === 'smile') {
    const glow = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.7);
    glow.addColorStop(0, 'rgba(255,185,166,0.20)');
    glow.addColorStop(1, 'rgba(255,185,166,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }
  if (options.expression === 'frown') {
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, 'rgba(42,51,64,0.22)');
    shade.addColorStop(0.5, 'rgba(42,51,64,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

/** 장면 미리보기 (세로 9:16) — 영상에 쓸 구도를 그대로 보여 줍니다. */
export function drawSceneThumb(
  canvas: HTMLCanvasElement,
  image: CanvasImageSource | null,
  options: ThumbOptions,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || 180;
  const h = canvas.clientHeight || 320;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  ctx.fillStyle = options.palette.bg;
  ctx.fillRect(0, 0, w, h);

  if (image) {
    const iw = 'width' in image ? Number(image.width) : w;
    const ih = 'height' in image ? Number(image.height) : h;
    const zoom = options.crop === 'face' ? 1.5 : 1.0;
    const scale = Math.max(w / iw, h / ih) * zoom;
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.filter = options.dedicated ? 'none' : EXPRESSION_FILTERS[options.expression];
    ctx.drawImage(image, (w - dw) / 2, (h - dh) * 0.3, dw, dh);
    ctx.filter = 'none';
    ctx.restore();
  } else {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, options.palette.sub);
    g.addColorStop(1, options.palette.main);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  const shade = ctx.createLinearGradient(0, h * 0.55, 0, h);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
}
