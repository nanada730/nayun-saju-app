/**
 * reels.ts — 9:16 릴스를 캔버스로 그려 WebM 파일로 만듭니다.
 * 브라우저가 MediaRecorder를 지원하지 않으면 null을 돌려주고, 화면은 미리보기만 재생합니다.
 */
import type { SubtitleStyleId } from '../data/styles';

export type ReelInput = {
  image: HTMLImageElement | null;
  lines: string[];
  accent: string;
  frame: string;
  subtitleStyle: SubtitleStyleId;
  secondsPerLine?: number;
};

const W = 720;
const H = 1280;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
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
  return out.slice(0, 3);
}

export function canRecord(): boolean {
  return typeof window !== 'undefined' && 'MediaRecorder' in window && !!HTMLCanvasElement.prototype.captureStream;
}

export async function renderReel(input: ReelInput): Promise<Blob | null> {
  if (!canRecord()) return null;
  const perLine = input.secondsPerLine ?? 2.4;
  const total = Math.max(1, input.lines.length) * perLine;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) =>
    MediaRecorder.isTypeSupported(m),
  );
  if (!mime) return null;

  const stream = canvas.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  const done = new Promise<Blob>((resolve) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: mime }));
  });
  rec.start(200);

  const started = performance.now();
  const draw = () => {
    const t = (performance.now() - started) / 1000;
    const idx = Math.min(input.lines.length - 1, Math.floor(t / perLine));
    const zoom = 1.03 + Math.min(0.05, t / total) * 1.02;

    ctx.fillStyle = input.frame;
    ctx.fillRect(0, 0, W, H);

    if (input.image) {
      const img = input.image;
      const scale = Math.max(W / img.width, H / img.height) * zoom;
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2 - H * 0.03, dw, dh);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#eef2e7');
      g.addColorStop(1, input.frame);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = input.accent;
      ctx.beginPath();
      ctx.arc(W / 2, H * 0.42, 132, 0, Math.PI * 2);
      ctx.fill();
    }

    // 아래쪽 그라데이션
    const grad = ctx.createLinearGradient(0, H * 0.6, 0, H);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, H * 0.6, W, H * 0.4);

    const line = input.lines[idx] ?? '';
    const boxed = input.subtitleStyle === 'box';
    const big = input.subtitleStyle === 'big';
    const serif = input.subtitleStyle === 'serif';
    ctx.font = `${big ? 700 : 600} ${big ? 46 : 36}px ${serif ? "'SellerSerif', 'Nanum Myeongjo', serif" : "'SellerSans', Pretendard, sans-serif"}`;
    const rows = wrap(ctx, line, W - 120);
    const lh = (big ? 58 : 48);
    const blockH = rows.length * lh;
    let y = H - 150 - blockH;

    if (boxed) {
      const boxW = Math.min(W - 80, Math.max(...rows.map((r) => ctx.measureText(r).width)) + 48);
      ctx.fillStyle = 'rgba(20,20,18,0.72)';
      roundRect(ctx, (W - boxW) / 2, y - 22, boxW, blockH + 40, 16);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    for (const row of rows) {
      ctx.shadowColor = boxed ? 'transparent' : 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = boxed ? 0 : 12;
      ctx.fillText(row, W / 2, y + lh * 0.75);
      y += lh;
    }
    ctx.shadowBlur = 0;

    // 상단 브랜드 워터마크
    ctx.font = "600 22px 'SellerSans', Pretendard, sans-serif";
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.fillText('사주의점', 40, 64);

    if (t < total) requestAnimationFrame(draw);
    else {
      rec.stop();
      stream.getTracks().forEach((tr) => tr.stop());
    }
  };
  requestAnimationFrame(draw);

  return done;
}
