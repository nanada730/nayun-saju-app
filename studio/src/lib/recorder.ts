/**
 * recorder.ts — 9:16 Canvas를 실제 영상 파일로 뽑습니다.
 * MediaRecorder가 지원하는 코덱을 골라 MP4(가능하면) / WebM으로 저장합니다.
 * 배경음은 Web Audio로 그 자리에서 합성해 영상 트랙에 함께 담습니다.
 */
import { startBgm, type BgmHandle } from './bgm';

/** 선호 순서 — MP4(H.264+AAC) → MP4(H.264) → WebM(VP9+Opus) */
const MIME_CANDIDATES = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4;codecs=avc1.42E01E',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

export function pickMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  return MIME_CANDIDATES.find((type) => MediaRecorder.isTypeSupported(type)) ?? '';
}

export function mimeCandidates(): string[] {
  if (typeof MediaRecorder === 'undefined') return [''];
  const supported = MIME_CANDIDATES.filter((type) => MediaRecorder.isTypeSupported(type));
  return supported.length > 0 ? supported : [''];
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
  /** 배경음 합성 여부 (기본 true) */
  bgm?: boolean;
  /** 배경음 볼륨 (기본 0.16, 나레이션이 있으면 낮춤) */
  bgmVolume?: number;
  /** 나레이션 오디오 — Chirp3-HD 등으로 만든 음성 (있으면 0초부터 재생) */
  narration?: Blob | null;
}

export interface RecordResult {
  blob: Blob;
  mime: string;
  duration: number;
}

/** 캔버스를 duration 동안 그리며 녹화합니다. 첫 코덱이 실패하면 다음 코덱으로 한 번 더 시도합니다. */
export async function recordCanvas(options: RecordOptions): Promise<RecordResult> {
  if (!recordingSupported()) {
    throw new Error('이 브라우저는 캔버스 녹화를 지원하지 않아요.');
  }
  const list = mimeCandidates();
  let lastError: unknown = null;
  for (let i = 0; i < list.length; i += 1) {
    try {
      return await recordOnce(options, list[i]);
    } catch (error) {
      lastError = error;
      // 마지막 후보까지 실패하면 그대로 던집니다.
    }
  }
  throw lastError instanceof Error ? lastError : new Error('영상을 만들지 못했어요.');
}

async function recordOnce(options: RecordOptions, mime: string): Promise<RecordResult> {
  const { canvas, duration, draw, fps = 30, onProgress, bgm = true, bgmVolume = 0.16, narration } = options;
  const stream = canvas.captureStream(fps);

  // ── 오디오: 배경음 + (있으면) 나레이션을 하나의 트랙으로 ──
  let audioCtx: AudioContext | null = null;
  let bgmHandle: BgmHandle | null = null;
  let narrationSource: AudioBufferSourceNode | null = null;
  if (bgm || narration) {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new Ctx();
      // 오디오 장치가 없는 환경(헤드리스 등)에서 resume이 끝나지 않을 수 있어 0.25초만 기다립니다.
      await Promise.race([
        audioCtx.resume().catch(() => undefined),
        new Promise((resolve) => window.setTimeout(resolve, 250)),
      ]);
      const dest = audioCtx.createMediaStreamDestination();
      if (bgm) bgmHandle = startBgm(audioCtx, dest, duration, bgmVolume);
      if (narration) {
        try {
          const buffer = await audioCtx.decodeAudioData(await narration.arrayBuffer());
          narrationSource = audioCtx.createBufferSource();
          narrationSource.buffer = buffer;
          const gain = audioCtx.createGain();
          gain.gain.value = 0.95;
          narrationSource.connect(gain);
          gain.connect(dest);
          narrationSource.start();
        } catch {
          /* 디코딩 실패 시 배경음만 */
        }
      }
      const track = dest.stream.getAudioTracks()[0];
      if (track) stream.addTrack(track);
    } catch {
      audioCtx = null;
    }
  }

  const recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 6_000_000 } : undefined);
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data);
  };

  const cleanup = () => {
    bgmHandle?.stop();
    try {
      narrationSource?.stop();
    } catch {
      /* 이미 끝남 */
    }
    stream.getTracks().forEach((track) => track.stop());
    if (audioCtx && audioCtx.state !== 'closed') void audioCtx.close();
  };

  return new Promise<RecordResult>((resolve, reject) => {
    let frame = 0;
    const start = performance.now();
    let raf = 0;
    let settled = false;

    const stop = () => {
      cancelAnimationFrame(raf);
      cleanup();
      if (recorder.state !== 'inactive') recorder.stop();
    };

    recorder.onstop = () => {
      if (settled) return;
      settled = true;
      const blob = new Blob(chunks, { type: mime || 'video/webm' });
      if (blob.size === 0) {
        reject(new Error('녹화된 데이터가 비어 있어요.'));
        return;
      }
      resolve({ blob, mime: mime || 'video/webm', duration });
    };

    recorder.onerror = (event) => {
      if (settled) return;
      settled = true;
      cancelAnimationFrame(raf);
      cleanup();
      const detail = (event as unknown as { error?: { message?: string } }).error?.message;
      reject(new Error(detail ? `녹화 오류: ${detail}` : '녹화 중 오류가 났어요.'));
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

    try {
      recorder.start(200);
    } catch (error) {
      settled = true;
      cleanup();
      reject(error instanceof Error ? error : new Error('녹화를 시작하지 못했어요.'));
      return;
    }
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
