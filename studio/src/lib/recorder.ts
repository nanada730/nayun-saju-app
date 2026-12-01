/**
 * recorder.ts — 9:16 Canvas를 실제 영상 파일로 뽑습니다.
 * MediaRecorder가 지원하는 코덱을 골라 MP4(가능하면) / WebM으로 저장합니다.
 */

export function pickMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? '';
}

export function extensionFor(mime: string): string {
  return mime.includes('mp4') ? 'mp4' : 'webm';
}

export function recordingSupported(): boolean {
  return typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined'
    ? typeof HTMLCanvasElement.prototype.captureStream === 'function'
    : false;
}

export interface RecordOptions {
  canvas: HTMLCanvasElement;
  /** 총 길이(ms) */
  duration: number;
  /** 매 프레임 그리기. t는 0~1 진행률 */
  draw: (t: number, frame: number) => void;
  fps?: number;
  onProgress?: (ratio: number) => void;
}

export interface RecordResult {
  blob: Blob;
  mime: string;
  duration: number;
}

/** 캔버스를 duration 동안 그리며 녹화합니다. */
export function recordCanvas(options: RecordOptions): Promise<RecordResult> {
  const { canvas, duration, draw, fps = 30, onProgress } = options;
  if (!recordingSupported()) {
    return Promise.reject(new Error('이 브라우저는 캔버스 녹화를 지원하지 않아요.'));
  }
  const mime = pickMimeType();
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 6_000_000 } : undefined);
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data);
  };

  return new Promise<RecordResult>((resolve, reject) => {
    let frame = 0;
    const start = performance.now();
    let raf = 0;

    const stop = () => {
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((track) => track.stop());
      if (recorder.state !== 'inactive') recorder.stop();
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mime || 'video/webm' });
      if (blob.size === 0) {
        reject(new Error('녹화된 데이터가 비어 있어요.'));
        return;
      }
      resolve({ blob, mime: mime || 'video/webm', duration });
    };

    recorder.onerror = () => {
      stop();
      reject(new Error('녹화 중 오류가 났어요.'));
    };

    const tick = () => {
      const elapsed = performance.now() - start;
      const ratio = Math.min(1, elapsed / duration);
      draw(ratio, frame);
      frame += 1;
      onProgress?.(ratio);
      if (ratio >= 1) {
        // 마지막 프레임이 들어가도록 잠깐 더 둡니다.
        window.setTimeout(stop, 120);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    recorder.start(200);
    raf = requestAnimationFrame(tick);
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function safeFilename(text: string, fallback = 'haemuri'): string {
  const cleaned = text.replace(/[\\/:*?"<>|\s]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return cleaned.length > 0 ? cleaned.slice(0, 60) : fallback;
}
