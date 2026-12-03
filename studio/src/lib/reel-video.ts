/**
 * reel-video.ts — 9:16 '말하고 움직이는' 영상 한 편을 실제 파일로 뽑는 파이프라인.
 * 미리보기(VideoStage·ReelEditor)와 녹화 버튼이 모두 이 함수를 써서 화면과 파일이 같습니다.
 */
import { drawReel as renderFrame, REEL_H, REEL_W } from '../render/draw';
import type { ReelFrameInput } from '../render/draw';
import { downloadBlob, extensionFor, recordCanvas, safeFilename } from './recorder';
import { narrationBlob, synthNarrationBed, type TtsSettings } from './tts';
import type { AvatarExpressionKey, CropKey, ExpressionKey, Palette } from './types';
import type { ReelEdit } from './editor';

export interface RenderedVideo {
  blob: Blob;
  name: string;
  mime: string;
  hasVoice: boolean;
}

export interface Timeline {
  durations: number[];
  totalMs: number;
  starts: number[];
}

/** 글자 수에 맞춘 컷 길이 — 너무 짧거나 길지 않게 */
export function durationsOf(lines: string[]): number[] {
  return lines.map((line) => {
    const base = Math.max(2300, Math.min(5600, line.length * 118));
    return Math.round(base / 100) * 100;
  });
}

export function buildTimeline(lines: string[]): Timeline {
  const durations = durationsOf(lines);
  const starts: number[] = [];
  let acc = 0;
  for (const d of durations) {
    starts.push(acc);
    acc += d;
  }
  return { durations, totalMs: Math.max(1200, acc), starts };
}

export function frameAt(timeline: Timeline, ms: number): { index: number; progress: number } {
  const total = timeline.totalMs;
  const cycle = ((ms % total) + total) % total;
  for (let i = 0; i < timeline.durations.length; i += 1) {
    const start = timeline.starts[i];
    const end = start + timeline.durations[i];
    if (cycle >= start && cycle < end) {
      return { index: i, progress: Math.min(1, (cycle - start) / timeline.durations[i]) };
    }
  }
  const last = timeline.durations.length - 1;
  return { index: Math.max(0, last), progress: 1 };
}

export interface ReelRenderOptions {
  image: CanvasImageSource | null;
  /** 표정별 전용 이미지 (대표 캐릭터 5표정) */
  images?: Partial<Record<AvatarExpressionKey, CanvasImageSource>>;
  palette: Palette;
  nickname: string;
  conceptTitle: string;
  talkLabel: string;
  lines: string[];
  crop: CropKey;
  expression: ExpressionKey;
  edit: ReelEdit;
  hookText: string;
  tags?: string[];
  fontsReady: boolean;
  tts: TtsSettings;
  /** QA용 — 입 모양을 고정해 확인할 때만 씁니다 */
  speakingOverride?: number;
  onProgress?: (ratio: number) => void;
}

/** 미리보기·녹화가 함께 쓰는 프레임 입력 만들기 */
export function frameInputOf(
  options: Omit<ReelRenderOptions, 'tts' | 'onProgress'>,
  timing: { time: number; lineIndex: number; lineProgress: number; videoProgress: number },
): ReelFrameInput {
  return {
    image: options.image,
    images: options.images,
    palette: options.palette,
    nickname: options.nickname,
    conceptTitle: options.conceptTitle,
    talkLabel: options.talkLabel,
    lines: options.lines,
    lineIndex: timing.lineIndex,
    lineProgress: timing.lineProgress,
    cutProgress: timing.lineProgress,
    videoProgress: timing.videoProgress,
    expression: options.expression,
    cutExpressions: options.edit.cutExpressions,
    crop: options.crop,
    time: timing.time,
    fontsReady: options.fontsReady,
    tags: options.tags,
    hookText: options.hookText,
    edit: options.edit,
    speaking: options.speakingOverride,
  };
}

/** 9:16 토킹 영상 렌더링 → 다운로드 + 결과 반환 */
export async function renderReelVideo(options: ReelRenderOptions): Promise<RenderedVideo> {
  const timeline = buildTimeline(options.lines);
  const rt = document.createElement('canvas');
  rt.width = REEL_W;
  rt.height = REEL_H;
  const ctx = rt.getContext('2d');
  if (!ctx) throw new Error('캔버스를 만들 수 없어요.');

  const draw = (t: number) => {
    const timeMs = t * timeline.totalMs;
    const slot = frameAt(timeline, timeMs);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, REEL_W, REEL_H);
    renderFrame(
      ctx,
      frameInputOf(options, {
        time: timeMs / 1000,
        lineIndex: slot.index,
        lineProgress: slot.progress,
        // 컷 안 진행은 표정·빛 연출에, 전체 진행은 카메라에 씁니다.
        videoProgress: t,
      }),
    );
  };

  // 나레이션: Chirp3-HD 키가 있으면 실제 음성, 없으면 자막 시각에 맞춘 합성 톤.
  let narration: Blob | null = null;
  let fallbackBed = false;
  if (options.tts.engine !== 'browser' && options.tts.engine !== 'synth') {
    try {
      narration = await narrationBlob(options.lines.join(' '), options.tts.voiceId);
    } catch {
      narration = null;
    }
  }
  if (!narration) {
    narration = await synthNarrationBed(options.lines, timeline.durations, timeline.totalMs);
    fallbackBed = Boolean(narration);
  }

  draw(0);
  const result = await recordCanvas({
    canvas: rt,
    duration: timeline.totalMs,
    fps: 30,
    draw,
    onProgress: options.onProgress,
    bgm: true,
    bgmVolume: narration ? 0.05 : 0.14,
    narration,
  });

  const name = `${safeFilename(options.nickname, 'haemuri')}-reel.${extensionFor(result.mime)}`;
  downloadBlob(result.blob, name);
  return { blob: result.blob, name, mime: result.mime, hasVoice: Boolean(narration) && !fallbackBed };
}

