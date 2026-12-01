/**
 * reels.ts — 9:16 릴스 한 편을 '시간'으로 정의하고 캔버스에 그립니다.
 *
 * 미리보기(모달·오른쪽 패널)와 저장 파일(MediaRecorder)이 같은 frameAt()·drawFrame()을 쓰기 때문에
 * 화면에서 움직이는 그대로가 mp4(웹M) 파일이 됩니다.
 *
 *  · 컷 = 대본 한 줄. 줄마다 길이가 달라지고(estimateLineSeconds), 컷이 바뀔 때
 *    표정 사진이 부드럽게 겹쳐 들어오며 줌인·줌아웃·패닝(Ken Burns)이 이어집니다.
 *  · 자막은 컷과 함께 떠올랐다가 다음 컷 전에 사라집니다.
 */
import type { SubtitleStyleId } from '../data/styles';
import { ArrayBufferTarget, Muxer } from 'mp4-muxer';

export const REEL_W = 720;
export const REEL_H = 1280;

/** 새 컷이 이전 컷 위로 겹쳐 들어오는 시간(초) */
const CUT_FADE = 0.5;
/** 자막이 떠오르는 시간(초) */
const CAP_IN = 0.32;
/** 자막이 사라지는 시간(초) */
const CAP_OUT = 0.2;

export type KenBurns = { scale: number; dx: number; dy: number };

/** 컷마다 다른 카메라 움직임 — 5종을 돌려 씁니다(표정 5컷과 같은 리듬). */
const MOTIONS: ((p: number) => KenBurns)[] = [
  (p) => ({ scale: 1.03 + 0.1 * p, dx: 0, dy: 0.006 - 0.012 * p }), // 천천히 당겨오기
  (p) => ({ scale: 1.14 - 0.1 * p, dx: 0.01 - 0.02 * p, dy: 0 }), // 천천히 물러나기
  (p) => ({ scale: 1.12, dx: -0.04 + 0.08 * p, dy: 0 }), // 왼쪽 → 오른쪽 패닝
  (p) => ({ scale: 1.12, dx: 0.04 - 0.08 * p, dy: 0.006 }), // 오른쪽 → 왼쪽 패닝
  (p) => ({ scale: 1.03 + 0.09 * p, dx: 0, dy: -0.006 + 0.012 * p }), // 당기며 살짝 위로
];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);

export function kenBurnsAt(cut: number, p: number): KenBurns {
  const i = ((cut % MOTIONS.length) + MOTIONS.length) % MOTIONS.length;
  return MOTIONS[i](clamp01(p));
}

/**
 * 한 줄을 한국어 TTS로 읽는 대략의 시간(초).
 * 말 속도(rate)가 빠르면 컷도 같이 짧아져 자막과 목소리가 어긋나지 않습니다.
 */
export function estimateLineSeconds(text: string, rate = 1): number {
  const t = (text ?? '').trim();
  if (!t) return 1.6;
  const chars = t.replace(/\s+/g, '').length;
  const pauses =
    (t.match(/[,、·]/g)?.length ?? 0) * 0.14 + (t.match(/[.?!]/g)?.length ?? 0) * 0.24;
  const sec = 0.45 + chars / (6.2 * Math.max(0.5, rate)) + pauses;
  return Math.min(9, Math.max(1.6, Math.round(sec * 20) / 20));
}

export function lineDurations(lines: string[], rate = 1): number[] {
  return lines.map((l) => estimateLineSeconds(l, rate));
}

export function totalSeconds(durations: number[]): number {
  return durations.reduce((a, b) => a + b, 0);
}

/** t초에 몇 번째 컷의 어느 지점인지 */
export function cutAt(t: number, durations: number[]): { cut: number; local: number; length: number } {
  if (!durations.length) return { cut: 0, local: 0, length: 0 };
  const total = totalSeconds(durations);
  const tt = Math.min(Math.max(0, t), total);
  let acc = 0;
  for (let i = 0; i < durations.length; i += 1) {
    if (tt < acc + durations[i] || i === durations.length - 1) {
      return { cut: i, local: tt - acc, length: durations[i] };
    }
    acc += durations[i];
  }
  return { cut: 0, local: 0, length: durations[0] };
}

export type ReelFrameState = {
  t: number;
  total: number;
  /** 지금 컷 번호(=대본 줄 번호) */
  cut: number;
  local: number;
  length: number;
  /** 아래에 깔린 이전 컷 */
  aCut: number;
  /** 위로 올라오는 지금 컷 */
  bCut: number;
  /** 0..1 — 지금 컷이 덮은 정도 */
  blend: number;
  a: KenBurns;
  b: KenBurns;
  capIn: number;
  capOut: number;
};

export function frameAt(t: number, durations: number[]): ReelFrameState {
  const total = totalSeconds(durations);
  const { cut, local, length } = cutAt(t, durations);
  const p = length > 0 ? clamp01(local / length) : 1;
  const blend = clamp01(local / CUT_FADE);
  const aCut = cut > 0 ? cut - 1 : 0;
  const a = cut > 0 ? kenBurnsAt(aCut, 1) : kenBurnsAt(0, 0);
  const b = kenBurnsAt(cut, p);
  const isLast = cut === durations.length - 1;
  return {
    t: Math.min(Math.max(0, t), total),
    total,
    cut,
    local,
    length,
    aCut,
    bCut: cut,
    blend,
    a,
    b,
    capIn: clamp01((local - 0.06) / CAP_IN),
    capOut: isLast ? 1 : clamp01((length - local) / CAP_OUT),
  };
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

// ── 그리기 ────────────────────────────────────────────────────────────────

export type ReelAssets = {
  /** 표정 5컷 (없으면 컬러 배경으로 대신합니다) */
  images: (HTMLImageElement | null)[];
  lines: string[];
  accent: string;
  frame: string;
  subtitleStyle: SubtitleStyleId;
  /** 팔레트 색 보정(CSS filter 문자열) */
  filter?: string;
  watermark?: string;
  /** 화면 오른쪽 위 이름표 — 상황 이름(예: 재회 연락 타이밍 보살) */
  nameplate?: string;
};

const coverCache = new WeakMap<HTMLImageElement, { key: string; canvas: HTMLCanvasElement }>();

/** 팔레트 색을 입힌 9:16 원본(720×1280)을 한 번만 만들어 둡니다. */
function coverBitmap(img: HTMLImageElement, filter?: string): HTMLCanvasElement {
  const key = filter ?? '';
  const hit = coverCache.get(img);
  if (hit && hit.key === key) return hit.canvas;
  const c = document.createElement('canvas');
  c.width = REEL_W;
  c.height = REEL_H;
  const g = c.getContext('2d');
  if (!g) return c;
  if (filter) g.filter = filter;
  const iw = img.naturalWidth || 1;
  const ih = img.naturalHeight || 1;
  const scale = Math.max(REEL_W / iw, REEL_H / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  g.drawImage(img, (REEL_W - dw) / 2, (REEL_H - dh) / 2, dw, dh);
  const entry = { key, canvas: c };
  coverCache.set(img, entry);
  return c;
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

/** 자막이 잘리지 않도록 글자 크기를 줄여 가며 줄바꿈합니다. */
function fitCaption(ctx: CanvasRenderingContext2D, text: string, style: SubtitleStyleId) {
  const serif = style === 'serif';
  const big = style === 'big';
  const base = big ? 54 : serif ? 40 : 40;
  const maxW = style === 'box' ? REEL_W - 150 : REEL_W - 110;
  const family = serif
    ? "SellerSerif, 'Nanum Myeongjo', serif"
    : 'SellerSans, Pretendard, sans-serif';
  for (let size = base; size >= 22; size -= 2) {
    const weight = big ? 800 : serif ? 400 : 600;
    ctx.font = `${weight} ${size}px ${family}`;
    const rows = wrap(ctx, text, maxW);
    const lh = Math.round(size * (big ? 1.28 : 1.36));
    if (rows.length <= 4 && rows.length * lh <= REEL_H * 0.32) {
      return { rows, size, lh, serif, big };
    }
  }
  ctx.font = `600 22px ${family}`;
  return { rows: wrap(ctx, text, maxW).slice(0, 5), size: 22, lh: 30, serif, big };
}

function drawCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  style: SubtitleStyleId,
  capIn: number,
  capOut: number,
) {
  if (!text) return;
  const layout = fitCaption(ctx, text, style);
  const { rows, size, lh, serif, big } = layout;
  const blockH = rows.length * lh;
  const bottom = serif ? 78 : 150;
  const rise = (1 - easeOut(capIn)) * 26 - (1 - capOut) * 16;
  const top = REEL_H - bottom - blockH + rise;
  const alpha = capOut <= 0 ? 0 : easeOut(capIn) * Math.min(1, capOut * 1.6);
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  if (serif) {
    const bandTop = top - size * 1.1;
    const band = ctx.createLinearGradient(0, bandTop, 0, REEL_H);
    band.addColorStop(0, 'rgba(0,0,0,0)');
    band.addColorStop(0.5, 'rgba(0,0,0,0.4)');
    band.addColorStop(1, 'rgba(0,0,0,0.52)');
    ctx.fillStyle = band;
    ctx.fillRect(0, bandTop, REEL_W, REEL_H - bandTop);
  }

  if (style === 'box') {
    const rowW = Math.max(...rows.map((r) => ctx.measureText(r).width));
    const boxW = Math.min(REEL_W - 48, rowW + 64);
    const boxH = blockH + 34;
    ctx.fillStyle = 'rgba(18,18,16,0.74)';
    roundRect(ctx, (REEL_W - boxW) / 2, top - 17, boxW, boxH, 18);
    ctx.fill();
  }

  ctx.fillStyle = '#fff';
  if (style !== 'box') {
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 2;
  }
  rows.forEach((row, i) => {
    ctx.fillText(row, REEL_W / 2, top + lh * (i + 0.8));
  });

  // '큰 글씨'는 아래에 금빛 밑줄을 하나 그어 강조합니다.
  if (big) {
    const w = Math.max(...rows.map((r) => ctx.measureText(r).width));
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect((REEL_W - Math.min(w, REEL_W - 160)) / 2, top + blockH - 4, Math.min(w, REEL_W - 160), 3);
  }
  ctx.restore();
}

function drawShot(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  kb: KenBurns,
  alpha: number,
  assets: ReelAssets,
) {
  if (alpha <= 0.002) return;
  const limit = Math.max(0, (kb.scale - 1) / 2) * 0.95;
  const dx = Math.max(-limit, Math.min(limit, kb.dx));
  const dy = Math.max(-limit, Math.min(limit, kb.dy));

  ctx.save();
  ctx.globalAlpha = alpha;
  if (img && img.naturalWidth) {
    const bmp = coverBitmap(img, assets.filter);
    ctx.translate(REEL_W / 2 + dx * REEL_W, REEL_H / 2 + dy * REEL_H);
    ctx.scale(kb.scale, kb.scale);
    ctx.drawImage(bmp, -REEL_W / 2, -REEL_H / 2);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, REEL_H);
    g.addColorStop(0, '#eef2e7');
    g.addColorStop(1, assets.frame);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, REEL_W, REEL_H);
    ctx.translate(REEL_W / 2 + dx * REEL_W, REEL_H * 0.44 + dy * REEL_H);
    ctx.scale(kb.scale, kb.scale);
    ctx.fillStyle = assets.accent;
    ctx.globalAlpha = alpha * 0.92;
    ctx.beginPath();
    ctx.arc(0, 0, 150, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** 한 프레임을 그립니다. 미리보기와 저장 파일이 이 함수 하나를 같이 씁니다. */
export function drawFrame(ctx: CanvasRenderingContext2D, s: ReelFrameState, assets: ReelAssets) {
  const n = Math.max(1, assets.images.length);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = assets.frame;
  ctx.fillRect(0, 0, REEL_W, REEL_H);

  const aImg = assets.images[s.aCut % n] ?? null;
  const bImg = assets.images[s.bCut % n] ?? null;

  if (s.blend < 0.995) drawShot(ctx, aImg, s.a, 1, assets);
  drawShot(ctx, bImg, s.b, s.blend, assets);

  // 위·아래 스크림 — 자막과 워터마크가 사진 위에서도 읽히게.
  const top = ctx.createLinearGradient(0, 0, 0, REEL_H * 0.22);
  top.addColorStop(0, 'rgba(0,0,0,0.34)');
  top.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, REEL_W, REEL_H * 0.22);

  const bottom = ctx.createLinearGradient(0, REEL_H * 0.5, 0, REEL_H);
  bottom.addColorStop(0, 'rgba(0,0,0,0)');
  bottom.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, REEL_H * 0.5, REEL_W, REEL_H * 0.5);

  // 컷이 바뀌는 순간의 짧은 빛 번짐 — 장면이 '넘어갔다'는 느낌.
  if (s.local < 0.16) {
    ctx.fillStyle = `rgba(255,255,255,${0.11 * (1 - s.local / 0.16)})`;
    ctx.fillRect(0, 0, REEL_W, REEL_H);
  }

  // 워터마크
  ctx.font = "600 24px 'SellerSans', Pretendard, sans-serif";
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.fillText(assets.watermark ?? '사주의점', 44, 74);

  // 이름표 — 누구의 풀이인지 오른쪽 위에 작게
  if (assets.nameplate) {
    ctx.textAlign = 'right';
    ctx.font = "600 22px 'SellerSans', Pretendard, sans-serif";
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    const label = assets.nameplate.length > 16 ? `${assets.nameplate.slice(0, 16)}…` : assets.nameplate;
    ctx.fillText(label, REEL_W - 44, 72);
  }
  ctx.shadowBlur = 0;

  drawCaption(ctx, assets.lines[s.cut] ?? '', assets.subtitleStyle, s.capIn, s.capOut);

  // 시작·끝 페이드
  if (s.t < 0.3) {
    ctx.fillStyle = `rgba(0,0,0,${0.55 * (1 - s.t / 0.3)})`;
    ctx.fillRect(0, 0, REEL_W, REEL_H);
  }
  const tail = s.total - s.t;
  if (tail < 0.5) {
    ctx.fillStyle = `rgba(0,0,0,${0.6 * (1 - Math.max(0, tail) / 0.5)})`;
    ctx.fillRect(0, 0, REEL_W, REEL_H);
  }
  ctx.restore();
}

// ── 영상 파일 만들기 ──────────────────────────────────────────────────────

export type RecorderInfo = { ok: boolean; mime: string; ext: 'mp4' | 'webm'; label: string };

/**
 * iPhone Safari는 video/mp4, Chrome은 video/webm을 씁니다.
 * 지원되는 형식이 하나도 없으면 ok=false.
 */
export function recorderInfo(): RecorderInfo {
  const canCapture =
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function';
  const hasRec = typeof window !== 'undefined' && typeof window.MediaRecorder !== 'undefined';
  // WebCodecs로 직접 인코딩하면 브라우저 기본 영상 엔진 없이도 MP4를 만들 수 있습니다.
  if (webCodecs()) return { ok: true, mime: 'video/mp4', ext: 'mp4', label: 'MP4' };
  if (!hasRec || !canCapture) return { ok: false, mime: '', ext: 'webm', label: '지원 안 됨' };

  const candidates = [
    'video/mp4;codecs="avc1.42E01E"',
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const m of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(m)) {
        const mp4 = m.startsWith('video/mp4');
        return { ok: true, mime: m, ext: mp4 ? 'mp4' : 'webm', label: mp4 ? 'MP4' : 'WebM' };
      }
    } catch {
      /* 다음 후보로 */
    }
  }
  return { ok: true, mime: '', ext: 'webm', label: 'WebM' };
}

export function canRecord(): boolean {
  return recorderInfo().ok;
}

export type RecordedReel = { blob: Blob; mime: string; ext: 'mp4' | 'webm'; seconds: number; hasAudio: boolean };

type WebCodecsWindow = {
  VideoEncoder?: any;
  VideoFrame?: any;
  AudioEncoder?: any;
  AudioData?: any;
};

function webCodecs(): WebCodecsWindow | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as WebCodecsWindow;
  if (typeof w.VideoEncoder !== 'function' || typeof w.VideoFrame !== 'function') return null;
  return w;
}

/** 녹화된 음성 트랙을 AAC로 인코딩해 MP4에 넣습니다. 실패하면 false. */
type AnyMuxer = InstanceType<typeof Muxer>;

async function addAudioTrack(muxer: AnyMuxer, audio: AudioBuffer, w: WebCodecsWindow): Promise<boolean> {
  if (typeof w.AudioEncoder !== 'function' || typeof w.AudioData !== 'function') return false;
  let failed = false;
  const encoder = new w.AudioEncoder({
    output: (chunk: unknown, meta: unknown) => muxer.addAudioChunk(chunk as any, meta as any),
    error: () => {
      failed = true;
    },
  });
  try {
    encoder.configure({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 });
  } catch {
    return false;
  }
  const rate = audio.sampleRate || 48000;
  const frames = audio.length;
  const left = audio.getChannelData(0);
  const right = audio.numberOfChannels > 1 ? audio.getChannelData(1) : left;
  // 1초(48,000프레임)씩 나눠 넣습니다 — 한 번에 넣으면 인코더가 거부하는 경우가 있습니다.
  const step = 48000;
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  try {
    for (let start = 0; start < frames; start += step) {
      if (failed) break;
      const n = Math.min(step, frames - start);
      const interleaved = new Float32Array(n * 2);
      for (let i = 0; i < n; i += 1) {
        interleaved[i * 2] = left[start + i];
        interleaved[i * 2 + 1] = right[start + i];
      }
      const data = new w.AudioData({
        format: 'f32',
        sampleRate: rate,
        numberOfFrames: n,
        numberOfChannels: 2,
        timestamp: Math.round((start / rate) * 1_000_000),
        data: interleaved,
      });
      encoder.encode(data);
      data.close();
      if (encoder.encodeQueueSize > 8) await wait(4);
    }
    await encoder.flush();
  } catch {
    return false;
  } finally {
    try {
      encoder.close();
    } catch {
      /* 이미 닫혔습니다. */
    }
  }
  return !failed;
}

/**
 * WebCodecs로 프레임을 직접 인코딩해 **길이 정보가 정확한 MP4**를 만듭니다.
 * (MediaRecorder는 캔버스 프레임 수로 시간을 세기 때문에 느린 기기에서 영상이 짧아집니다.)
 */
async function encodeWithWebCodecs(
  assets: ReelAssets,
  durations: number[],
  onProgress?: (ratio: number) => void,
  audio?: AudioBuffer | null,
): Promise<RecordedReel | null> {
  const w = webCodecs();
  if (!w) return null;
  const fps = 30;
  const scriptTotal = totalSeconds(durations);
  // 목소리가 더 길면 영상도 그만큼 늘립니다(마지막 프레임을 유지).
  const total = Math.max(scriptTotal, audio ? audio.duration + 0.2 : 0);
  const frameCount = Math.max(1, Math.round(total * fps));

  const canvas = document.createElement('canvas');
  canvas.width = REEL_W;
  canvas.height = REEL_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const base = { width: REEL_W, height: REEL_H, bitrate: 4_500_000, framerate: fps };
  const codecs = ['avc1.42001f', 'avc1.42E01E', 'avc1.4D401F', 'avc1.640028'];
  let config: Record<string, unknown> | null = null;
  for (const codec of codecs) {
    try {
      const support = await w.VideoEncoder.isConfigSupported({ ...base, codec });
      if (support?.supported) {
        config = { ...base, codec };
        break;
      }
    } catch {
      /* 다음 코덱 */
    }
  }
  if (!config) return null;

  let failure: unknown = null;
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: 'avc', width: REEL_W, height: REEL_H, frameRate: fps },
    audio: audio ? { codec: 'aac', numberOfChannels: 2, sampleRate: 48000 } : undefined,
    fastStart: 'in-memory',
  });

  // 오디오가 있으면 먼저 넣습니다(트랙 순서: 영상 → 소리).
  let audioOk = false;
  if (audio) {
    audioOk = await addAudioTrack(muxer, audio, w);
    if (!audioOk) return null;
  }

  const encoder = new w.VideoEncoder({
    output: (chunk: unknown, meta: unknown) => muxer.addVideoChunk(chunk as any, meta as any),
    error: (e: unknown) => {
      failure = e;
    },
  });
  encoder.configure(config);

  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  try {
    for (let i = 0; i < frameCount; i += 1) {
      if (failure) return null;
      drawFrame(ctx, frameAt(Math.min(i / fps, scriptTotal), durations), assets);
      const frame = new w.VideoFrame(canvas, {
        timestamp: Math.round((i * 1_000_000) / fps),
        duration: Math.round(1_000_000 / fps),
      });
      encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
      frame.close();
      if (i % 5 === 0) {
        onProgress?.(Math.min(1, (i + 1) / frameCount));
        await wait(0);
        let guard = 0;
        while (encoder.encodeQueueSize > 6 && guard < 600) {
          await wait(5);
          guard += 1;
        }
      }
    }
    await encoder.flush();
  } catch {
    return null;
  } finally {
    try {
      encoder.close();
    } catch {
      /* 이미 닫혔습니다. */
    }
  }
  if (failure) return null;

  muxer.finalize();
  const buffer = target.buffer;
  if (!buffer || buffer.byteLength < 2048) return null;
  onProgress?.(1);
  return {
    blob: new Blob([buffer], { type: 'video/mp4' }),
    mime: 'video/mp4',
    ext: 'mp4',
    seconds: total,
    hasAudio: audioOk,
  };
}

/**
 * 캔버스에 그리는 그대로를 영상으로 녹화합니다. (실시간 1배속)
 * onProgress에는 0~1이 들어옵니다.
 */
export async function recordReel(
  assets: ReelAssets,
  durations: number[],
  onProgress?: (ratio: number) => void,
  audio?: AudioBuffer | null,
): Promise<RecordedReel | null> {
  // 1순위 — WebCodecs로 프레임을 직접 인코딩(길이 정보가 정확한 MP4).
  const coded = await encodeWithWebCodecs(assets, durations, onProgress, audio);
  if (coded) return coded;

  // 2순위 — MediaRecorder (Safari 등 WebCodecs가 없는 브라우저)
  const info = recorderInfo();
  if (!info.ok) return null;

  const total = totalSeconds(durations);
  const canvas = document.createElement('canvas');
  canvas.width = REEL_W;
  canvas.height = REEL_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let stream: MediaStream;
  try {
    stream = canvas.captureStream(0);
  } catch {
    return recordWithCaptureRate(assets, durations, canvas, info, onProgress);
  }
  // captureStream(0)이면 requestFrame()으로 직접 프레임을 넣습니다.
  // 이렇게 하면 기기가 느려 그리는 속도가 떨어져도 영상 길이가 실제 초와 맞습니다.
  const track = stream.getVideoTracks()[0] as (MediaStreamTrack & { requestFrame?: () => void }) | undefined;
  const requestFrame =
    track && typeof track.requestFrame === 'function' ? () => track.requestFrame?.() : null;
  if (!requestFrame) {
    stream.getTracks().forEach((tr) => tr.stop());
    return recordWithCaptureRate(assets, durations, canvas, info, onProgress);
  }

  const options: MediaRecorderOptions = { videoBitsPerSecond: 5_000_000 };
  if (info.mime) options.mimeType = info.mime;
  const rec = new MediaRecorder(stream, options);
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  const stopped = new Promise<Blob>((resolve) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: info.mime || 'video/webm' }));
  });

  // 첫 프레임을 먼저 그려 두어야 빈 영상이 되지 않습니다.
  drawFrame(ctx, frameAt(0, durations), assets);
  requestFrame();
  rec.start(200);

  const started = performance.now();
  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    // 브라우저가 백그라운드로 가 rAF가 멈춰도 끝나도록 안전장치.
    const safety = window.setTimeout(finish, (total + 8) * 1000);
    // 캡처는 프레임 수로 시간을 세므로, 30fps에 맞춰 프레임을 채워 넣습니다.
    const fps = 30;
    const totalFrames = Math.max(1, Math.round(total * fps));
    let frame = 0;
    const tick = () => {
      if (settled) return;
      const elapsed = (performance.now() - started) / 1000;
      const target = Math.min(totalFrames, Math.floor(elapsed * fps) + 1);
      let burst = 0;
      while (frame < target && burst < 6) {
        drawFrame(ctx, frameAt(frame / fps, durations), assets);
        requestFrame();
        frame += 1;
        burst += 1;
      }
      onProgress?.(Math.min(1, frame / totalFrames));
      if (frame >= totalFrames) {
        window.setTimeout(() => {
          window.clearTimeout(safety);
          finish();
        }, 300);
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  if (rec.state !== 'inactive') rec.stop();
  stream.getTracks().forEach((tr) => tr.stop());
  const blob = await stopped;
  return { blob, mime: info.mime || blob.type, ext: info.ext, seconds: total, hasAudio: false };
}

/** requestFrame()이 없는 브라우저(Safari 등)용 — 초당 N프레임으로 그리며 녹화합니다. */
async function recordWithCaptureRate(
  assets: ReelAssets,
  durations: number[],
  canvas: HTMLCanvasElement,
  info: RecorderInfo,
  onProgress?: (ratio: number) => void,
): Promise<RecordedReel | null> {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const total = totalSeconds(durations);
  const stream = canvas.captureStream(30);
  const options: MediaRecorderOptions = { videoBitsPerSecond: 5_000_000 };
  if (info.mime) options.mimeType = info.mime;
  const rec = new MediaRecorder(stream, options);
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  const stopped = new Promise<Blob>((resolve) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: info.mime || 'video/webm' }));
  });
  drawFrame(ctx, frameAt(0, durations), assets);
  rec.start(200);
  const started = performance.now();
  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const safety = window.setTimeout(finish, (total + 8) * 1000);
    const tick = () => {
      if (settled) return;
      const t = Math.min((performance.now() - started) / 1000, total);
      drawFrame(ctx, frameAt(t, durations), assets);
      onProgress?.(total > 0 ? Math.min(1, t / total) : 1);
      if (t >= total) {
        window.setTimeout(() => {
          window.clearTimeout(safety);
          finish();
        }, 300);
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  if (rec.state !== 'inactive') rec.stop();
  stream.getTracks().forEach((tr) => tr.stop());
  const blob = await stopped;
  return { blob, mime: info.mime || blob.type, ext: info.ext, seconds: total, hasAudio: false };
}
