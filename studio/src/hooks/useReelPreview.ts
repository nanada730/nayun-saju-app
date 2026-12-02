/**
 * useReelPreview.ts — 9:16 미리보기 캔버스에 매 프레임 drawReel()을 그리는 루프.
 * 녹화와 같은 함수·같은 값을 쓰기 때문에 화면에서 본 그대로 파일이 나옵니다.
 */
import { useEffect, useRef } from 'react';
import { drawReel, REEL_H, REEL_W } from '../render/draw';
import { buildTimeline, frameAt, frameInputOf, type ReelRenderOptions } from '../lib/reel-video';

type Source = Omit<ReelRenderOptions, 'tts' | 'onProgress'>;

export interface ReelPreviewOptions {
  source: Source;
  playing: boolean;
  /** 재생을 멈추고 보여 줄 컷 번호 */
  manualIndex: number;
  /** 컷이 바뀔 때 알려 줍니다 (자막 표시용) */
  onIndexChange?: (index: number) => void;
}

export function useReelPreview(
  canvasRef: { current: HTMLCanvasElement | null },
  options: ReelPreviewOptions,
): void {
  const propsRef = useRef(options);
  propsRef.current = options;
  const indexRef = useRef(-1);

  useEffect(() => {
    let raf = 0;
    let elapsed = 0;
    let last = performance.now();
    let mountedAt = performance.now();

    const tick = (now: number) => {
      const canvas = canvasRef.current;
      const opts = propsRef.current;
      const delta = Math.min(80, now - last);
      last = now;
      if (opts.playing) elapsed += delta;

      if (canvas && opts.source.lines.length > 0) {
        const cssW = canvas.clientWidth || 300;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const targetW = Math.round(cssW * dpr);
        if (canvas.width !== targetW) {
          canvas.width = targetW;
          canvas.height = Math.round((targetW * REEL_H) / REEL_W);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(canvas.width / REEL_W, 0, 0, canvas.height / REEL_H, 0, 0);
          const timeline = buildTimeline(opts.source.lines);
          const slot = frameAt(timeline, elapsed);
          const index = opts.playing ? slot.index : Math.min(opts.manualIndex, opts.source.lines.length - 1);
          const progress = opts.playing ? slot.progress : 1;
          if (index !== indexRef.current) {
            indexRef.current = index;
            opts.onIndexChange?.(index);
          }
          drawReel(
            ctx,
            frameInputOf(opts.source, {
              time: (opts.playing ? elapsed : now - mountedAt) / 1000,
              lineIndex: index,
              lineProgress: progress,
              videoProgress: opts.playing
                ? (elapsed % timeline.totalMs) / timeline.totalMs
                : index / Math.max(1, opts.source.lines.length),
            }),
          );
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [canvasRef]);
}
