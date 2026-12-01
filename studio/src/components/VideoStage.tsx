/**
 * VideoStage.tsx — 우측 고정 「내 영상 미리보기 (세로 9:16)」.
 * draw.ts로 그린 캔버스를 보여 주고, [영상 렌더링]에서 recorder.ts로 실제 파일을 뽑습니다.
 * 배경음은 합성으로, 나레이션은 Chirp3-HD 음성이 준비돼 있으면 함께 담깁니다.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { drawReel, prepareCanvas, REEL_H, REEL_W } from '../render/draw';
import { downloadBlob, extensionFor, recordCanvas, recordingSupported, safeFilename } from '../lib/recorder';
import { talkById } from '../lib/styles';
import type { Persona } from '../lib/types';
import {
  narrationBlob,
  previewNarration,
  stopSpeech,
  synthNarrationBed,
  voiceById,
  type TtsSettings,
} from '../lib/tts';

const STAGE_W = 300;

function stageSize(canvas: HTMLCanvasElement): { w: number; h: number } {
  const w = Math.round(canvas.clientWidth || STAGE_W);
  return { w, h: Math.round((w * REEL_H) / REEL_W) };
}

function durationsOf(lines: string[]): number[] {
  return lines.map((line) => Math.max(2200, Math.min(5200, line.length * 115)));
}

export interface RenderedVideo {
  blob: Blob;
  name: string;
  mime: string;
  hasVoice: boolean;
}

export function VideoStage({
  persona,
  lines,
  image,
  fontsReady,
  tags,
  onNotice,
  registerRenderer,
  onVideo,
  tts,
}: {
  persona: Persona;
  lines: string[];
  image: HTMLImageElement | null;
  fontsReady: boolean;
  tags?: string[];
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
  registerRenderer?: (fn: (() => Promise<void>) | null) => void;
  onVideo?: (video: RenderedVideo | null) => void;
  tts: TtsSettings;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [engineNote, setEngineNote] = useState('');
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
      // 캔버스가 다시 만들어지거나 크기가 바뀌어도 항상 1080×1920 좌표로 그립니다.
      ctx.setTransform(canvas.width / REEL_W, 0, 0, canvas.height / REEL_H, 0, 0);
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
      onNotice('이 브라우저는 영상 녹화를 지원하지 않아요. 카드뉴스 ZIP으로 저장해 보세요.', 'warn');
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

      // 나레이션: Chirp3-HD 키가 있으면 실제 음성, 없으면 자막 시각에 맞춘 합성 톤을 싣습니다.
      let narration: Blob | null = null;
      if (tts.engine !== 'browser' && tts.engine !== 'synth') {
        try {
          narration = await narrationBlob(safeLines.join(' '), tts.voiceId);
        } catch {
          narration = null;
        }
      }
      let fallbackBed = false;
      if (!narration) {
        narration = await synthNarrationBed(safeLines, durations, totalMs);
        fallbackBed = Boolean(narration);
      }

      draw(0);
      const result = await recordCanvas({
        canvas: rt,
        duration: totalMs,
        fps: 30,
        draw,
        onProgress: setProgress,
        bgm: true,
        bgmVolume: narration ? 0.06 : 0.16,
        narration,
      });
      const name = `${safeFilename(persona.nickname, 'haemuri')}-reel.${extensionFor(result.mime)}`;
      downloadBlob(result.blob, name);
      onVideo?.({ blob: result.blob, name, mime: result.mime, hasVoice: Boolean(narration) && !fallbackBed });
      onNotice(
        `${name} 저장했어요. (${Math.round(result.blob.size / 1024)}KB${fallbackBed ? ' · 자막 싱크 톤 포함' : narration ? ' · 나레이션 포함' : ' · 배경음 포함'})`,
        'ok',
      );
    } catch (error) {
      onNotice(error instanceof Error ? error.message : '영상을 만들지 못했어요.', 'warn');
    } finally {
      setRecording(false);
      setProgress(0);
    }
  }, [durations, fontsReady, image, onNotice, onVideo, persona, recording, safeLines, talk.label, tags, totalMs, tts.engine, tts.voiceId]);

  useEffect(() => {
    registerRenderer?.(handleRecord);
    return () => registerRenderer?.(null);
  }, [handleRecord, registerRenderer]);

  const handleSpeak = useCallback(async () => {
    if (speaking) {
      stopSpeech();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    const result = await previewNarration(safeLines.join(' '), tts, talk, () => setSpeaking(false));
    setEngineNote(result.note);
    if (result.engine === 'none') {
      setSpeaking(false);
      onNotice(result.note, 'warn');
    }
  }, [onNotice, safeLines, speaking, talk, tts]);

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
            <span>렌더링 중 {Math.round(progress * 100)}%</span>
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
          <span className="stage__key">목소리</span>
          <strong>{voiceById(tts.voiceId).label}</strong>
        </div>
        <div>
          <span className="stage__key">컷</span>
          <strong>{safeLines.length}컷 · {Math.round(totalMs / 1000)}초</strong>
        </div>
      </div>

      <button type="button" className="btn btn--ink btn--block" onClick={handleRecord} disabled={recording}>
        {recording ? '만드는 중…' : '영상 렌더링 (MP4/WebM)'}
      </button>
      <button type="button" className="btn btn--ghost btn--block" onClick={handleSpeak}>
        {speaking ? '나레이션 멈춤' : '나레이션 미리듣기'}
      </button>
      {engineNote ? <p className="stage__engine">{engineNote}</p> : null}
      <p className="stage__foot">
        배경음·자막 싱크 톤이 함께 들어가요 · {persona.crop === 'face' ? '가까운 얼굴' : '상반신'} 구도
      </p>
    </section>
  );
}
