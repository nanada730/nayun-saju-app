/** ReelStage.tsx — 9:16 릴스 화면(캔버스). 저장되는 영상과 똑같은 그림을 그립니다. */
import { useCallback, useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { drawFrame, frameAt, REEL_H, REEL_W } from '../lib/reels';
import type { SubtitleStyleId } from '../data/styles';

export type ReelStageProps = {
  images: (HTMLImageElement | null)[];
  lines: string[];
  durations: number[];
  accent: string;
  frame: string;
  subtitleStyle: SubtitleStyleId;
  filter?: string;
  watermark?: string;
  /** 화면 오른쪽 위 이름표 */
  nameplate?: string;
  /** useReelClock의 onFrame — 프레임마다 이 시각으로 다시 그립니다. */
  subscribe: (fn: (t: number) => void) => () => void;
  className?: string;
  style?: CSSProperties;
};

export function ReelStage({
  images,
  lines,
  durations,
  accent,
  frame,
  subtitleStyle,
  filter,
  watermark,
  nameplate,
  subscribe,
  className,
  style,
}: ReelStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastT = useRef(0);
  const lastDraw = useRef(0);

  const draw = useCallback(
    (t: number, force = false) => {
      const cv = canvasRef.current;
      if (!cv) return;
      const ctx = cv.getContext('2d');
      if (!ctx) return;
      const now = performance.now();
      if (!force && now - lastDraw.current < 26) return;
      lastDraw.current = now;
      drawFrame(ctx, frameAt(t, durations), {
        images,
        lines,
        accent,
        frame,
        subtitleStyle,
        filter,
        watermark,
        nameplate,
      });
    },
    [images, lines, durations, accent, frame, subtitleStyle, filter, watermark, nameplate],
  );

  useEffect(() => {
    draw(lastT.current, true);
  }, [draw]);

  useEffect(
    () =>
      subscribe((t) => {
        lastT.current = t;
        draw(t);
      }),
    [subscribe, draw],
  );

  // 폰트가 늦게 도착하면 자막 글꼴이 바뀌므로 한 번 더 그립니다.
  useEffect(() => {
    if (typeof document === 'undefined' || !('fonts' in document)) return undefined;
    let alive = true;
    void document.fonts.ready.then(() => {
      if (alive) draw(lastT.current, true);
    });
    return () => {
      alive = false;
    };
  }, [draw]);

  return (
    <canvas
      ref={canvasRef}
      className={`reel-canvas ${className ?? ''}`}
      width={REEL_W}
      height={REEL_H}
      style={style}
      aria-label="9:16 릴스 미리보기"
    />
  );
}
