/**
 * WebM 녹화 — canvas.captureStream + MediaRecorder.
 * 브라우저가 지원하지 않으면 호출한 쪽이 프레임 PNG 대안을 안내합니다.
 */
import { totalDuration } from '../render/timeline';
import type { ContentPack } from './types';
import { drawVideoFrame } from '../render/draw';

/** 저장 파일 확장자 */
export function extOf(mimeType: string): string {
  return mimeType.includes('mp4') ? 'mp4' : 'webm';
}

export interface RecordResult {
  blob: Blob;
  mimeType: string;
  seconds: number;
}

export function pickMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    // 사파리(아이폰)는 mp4만 받는 경우가 있어 함께 시도합니다.
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
  ];
  return candidates.find((t) => {
    try { return MediaRecorder.isTypeSupported(t); } catch { return false; }
  }) ?? null;
}

export function canRecord(canvas: HTMLCanvasElement | null): boolean {
  return Boolean(canvas && typeof canvas.captureStream === 'function' && pickMimeType());
}

export async function recordVideo(
  canvas: HTMLCanvasElement,
  pack: ContentPack,
  opts: { fps?: number; onProgress?: (p: number) => void; audio?: MediaStream | null } = {},
): Promise<RecordResult> {
  const mimeType = pickMimeType();
  if (!mimeType) throw new Error('이 브라우저는 영상 녹화를 지원하지 않아요.');
  const fps = opts.fps ?? 30;
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('캔버스를 찾지 못했어요.');

  const stream = canvas.captureStream(fps);
  for (const track of opts.audio?.getAudioTracks() ?? []) stream.addTrack(track);

  const chunks: BlobPart[] = [];
  const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 });
  rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

  const total = totalDuration(pack.scenes);
  const done = new Promise<Blob>((resolve) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
  });

  const started = performance.now();
  rec.start(250);
  await new Promise<void>((resolve) => {
    const tick = () => {
      const t = (performance.now() - started) / 1000;
      drawVideoFrame(ctx, pack, Math.min(t, total));
      opts.onProgress?.(Math.min(1, t / total));
      if (t >= total) { resolve(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  for (const track of stream.getTracks()) track.stop();
  const blob = await done;
  return { blob, mimeType, seconds: total };
}

/** 녹화가 안 되는 브라우저용 — 장면 중간 프레임을 PNG로 뽑습니다 */
export function exportFrames(
  canvas: HTMLCanvasElement,
  pack: ContentPack,
  onFrame: (blob: Blob, name: string) => void,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = 1080;
  canvas.height = 1920;
  let t = 0;
  pack.scenes.forEach((s, i) => {
    const mid = t + s.dur / 2;
    drawVideoFrame(ctx, pack, mid);
    const name = `haemuri-reels-${pack.id}-${String(i + 1).padStart(2, '0')}.png`;
    canvas.toBlob((b) => { if (b) onFrame(b, name); }, 'image/png');
    t += s.dur;
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
