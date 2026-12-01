/**
 * VideoStage.tsx — 우측 「내 영상 미리보기 (세로 9:16)」.
 * draw.ts로 그린 캔버스를 보여 주고, 「릴스 만들기」에서 recorder.ts로 실제 파일을 뽑습니다.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { drawReel, prepareCanvas, REEL_H, REEL_W } from '../render/draw';
import { downloadBlob, extensionFor, recordCanvas, recordingSupported, safeFilename } from '../lib/recorder';
import { talkById } from '../lib/styles';
import type { Persona } from '../lib/types';

const STAGE_W = 300;

/** 캔버스가 실제로 놓인 폭을 재서 9:16 비율로 그립니다. */
function stageSize(canvas: HTMLCanvasElement): { w: number; h: number } {
  const w = Math.round(canvas.clientWidth || STAGE_W);
  return { w, h: Math.round((w * REEL_H) / REEL_W) };
}

function durationsOf(lines: string[]): number[] {
  return lines.map((line) => Math.max(2200, Math.min(5200, line.length * 115)));
}

export function VideoStage({
  persona,
  lines,
  image,
  fontsReady,
  tags,
  onNotice,
}: {
  persona: Persona;
  lines: string[];
  image: HTMLImageElement | null;
  fontsReady: boolean;
  tags?: string[];
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  const talk = talkById(persona.talkId);

  const safeLines = useMemo(() => {
    const cleaned = lines.map((l) => l.trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : ['아직 대본이 없어요', '컨셉을 고르면 대본이 채워집니다'];
  }, [lines]);

  const durations = useMemo(() => durationsOf(safeLines), [safeLines]);
  const totalMs = useMemo(() => durations.reduce((a, b) => a + b, 0), [durations]);

  useEffect(() => {
    setLineIndex(0);
  }, [safeLines.length]);

  // 미리보기 애니메이션
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { w: stageW, h: stageH } = stageSize(canvas);
    const ctx = prepareCanvas(canvas, stageW, stageH);
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();

    const render = () => {
      const elapsed = performance.now() - start;
      const cycle = elapsed % totalMs;
      let acc = 0;
      let index = 0;
      for (let i = 0; i < durations.length; i += 1) {
        if (cycle >= acc && cycle < acc + durations[i]) {
          index = i;
          break;
        }
        acc += durations[i];
        index = i;
      }
      const local = (cycle - acc) / (durations[index] || 1);
      drawReel(ctx, {
        image,
        palette: persona.palette,
        nickname: persona.nickname || '이름',
        conceptTitle: persona.conceptTitle,
        talkLabel: talk.label,
        lines: safeLines,
        lineIndex: playing ? index : Math.min(lineIndex, safeLines.length - 1),
        lineProgress: playing ? Math.min(1, local * 2.2) : 1,
        expression: persona.expression,
        crop: persona.crop,
        time: elapsed / 1000,
        fontsReady,
        tags,
      });
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [image, persona.palette, persona.nickname, persona.conceptTitle, persona.expression, persona.crop, safeLines, durations, totalMs, talk.label, fontsReady, playing, lineIndex, tags]);

  const nextLine = useCallback(() => {
    setPlaying(false);
    setLineIndex((i) => (i + 1) % safeLines.length);
  }, [safeLines.length]);

  const handleRecord = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || recording) return;
    if (!recordingSupported()) {
      onNotice('이 브라우저는 영상 녹화를 지원하지 않아요. 카드뉴스로 저장해 보세요.', 'warn');
      return;
    }
    setRecording(true);
    setProgress(0);
    try {
      const rt = document.createElement('canvas');
      rt.width = REEL_W;
      rt.height = REEL_H;
      const rctx = rt.getContext('2d');
      if (!rctx) throw new Error('캔버스를 만들 수 없어요.');
      const draw = (t: number) => {
        const time = t * totalMs;
        let acc = 0;
        let index = 0;
        for (let i = 0; i < durations.length; i += 1) {
          if (time >= acc && time < acc + durations[i]) {
            index = i;
            break;
          }
          acc += durations[i];
          index = i;
        }
        const local = Math.min(1, (time - acc) / (durations[index] || 1));
        drawReel(rctx, {
          image,
          palette: persona.palette,
          nickname: persona.nickname || '이름',
          conceptTitle: persona.conceptTitle,
          talkLabel: talk.label,
          lines: safeLines,
          lineIndex: index,
          lineProgress: Math.min(1, local * 2.4),
          expression: persona.expression,
          crop: persona.crop,
          time: t * (totalMs / 1000),
          fontsReady,
          tags,
        });
      };
      draw(0);
      const result = await recordCanvas({
        canvas: rt,
        duration: totalMs,
        fps: 30,
        draw,
        onProgress: setProgress,
      });
      const name = `${safeFilename(persona.nickname, 'haemuri')}-reel.${extensionFor(result.mime)}`;
      downloadBlob(result.blob, name);
      onNotice(`${name} 저장했어요. (${Math.round(result.blob.size / 1024)}KB)`, 'ok');
    } catch (error) {
      onNotice(error instanceof Error ? error.message : '영상을 만들지 못했어요.', 'warn');
    } finally {
      setRecording(false);
      setProgress(0);
    }
  }, [durations, fontsReady, image, onNotice, persona, recording, safeLines, talk.label, tags, totalMs]);

  return (
    <section className="stage">
      <div className="stage__head">
        <h2>내 영상 미리보기</h2>
        <span className="stage__ratio">세로 9:16</span>
      </div>

      <div className="stage__frame">
        <canvas ref={canvasRef} className="stage__canvas" aria-label="릴스 미리보기" />
        {recording ? (
          <div className="stage__recording">
            <span>녹화 중 {Math.round(progress * 100)}%</span>
            <div className="stage__bar">
              <i style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        ) : null}
      </div>

      <div className="stage__subs">
        <span className="stage__subsLabel">자막 {Math.min(lineIndex + 1, safeLines.length)}/{safeLines.length}</span>
        <p>{safeLines[Math.min(lineIndex, safeLines.length - 1)]}</p>
        <button
          type="button"
          className="btn btn--line"
          onClick={() => {
            if (playing) setPlaying(false);
            nextLine();
          }}
        >
          자막 넘겨 보기
        </button>
      </div>

      <div className="stage__summary">
        <div>
          <span className="stage__key">닉네임</span>
          <strong>{persona.nickname || '—'}</strong>
        </div>
        <div>
          <span className="stage__key">컨셉</span>
          <strong>{persona.conceptTitle || '—'}</strong>
        </div>
        <div>
          <span className="stage__key">말투</span>
          <strong>{talk.label}</strong>
        </div>
      </div>

      <button type="button" className="btn btn--ink btn--block" onClick={handleRecord} disabled={recording}>
        {recording ? '만드는 중…' : '릴스 만들기'}
      </button>
      <p className="stage__foot">
        {Math.round(totalMs / 1000)}초 · {safeLines.length}컷 · {persona.crop === 'face' ? '가까운 얼굴' : '상반신'} 구도
      </p>
    </section>
  );
}
