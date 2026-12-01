import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { copyText, downloadBlob } from '../lib/ui';
import { totalDuration } from '../lib/compose';
import { canRecord, exportFrames, pickMimeType, recordVideo } from '../lib/recorder';
import { Ambient, makeNarrator } from '../lib/audio';
import { drawVideoFrame } from '../render/draw';
import { timecode } from '../render/timeline';
import type { ContentPack } from '../lib/types';

interface Props {
  pack: ContentPack;
  onToast: (msg: string) => void;
}

export default function VideoStage({ pack, onToast }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [bgm, setBgm] = useState(true);
  const [voice, setVoice] = useState(true);
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [recNote, setRecNote] = useState<string | null>(null);

  const rafRef = useRef<number | null>(null);
  const sceneTimerRef = useRef<number | null>(null);
  const startedRef = useRef(0);
  const sceneRef = useRef(-1);
  const ambientRef = useRef<Ambient | null>(null);
  const narratorRef = useRef(makeNarrator());

  const total = useMemo(() => totalDuration(pack.scenes), [pack]);

  // 그림이 바뀌면 미리보기 갱신
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = 1080;
    c.height = 1920;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawVideoFrame(ctx, pack, Math.min(t, total));
  }, [pack, t, total]);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (sceneTimerRef.current !== null) {
      window.clearInterval(sceneTimerRef.current);
      sceneTimerRef.current = null;
    }
  }, []);

  const play = useCallback(() => {
    setPlaying(true);
    startedRef.current = performance.now() - t * 1000;
    sceneRef.current = -1;
    if (bgm) {
      if (!ambientRef.current) ambientRef.current = new Ambient();
      ambientRef.current.start(pack.categoryId, 0.5);
    }
    const tick = () => {
      const now = (performance.now() - startedRef.current) / 1000;
      if (now >= total) {
        setT(total);
        setPlaying(false);
        stopLoop();
        narratorRef.current.stop();
        ambientRef.current?.stop();
        return;
      }
      setT(now);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    if (sceneTimerRef.current !== null) window.clearInterval(sceneTimerRef.current);
    sceneTimerRef.current = window.setInterval(() => {
      const cur = performance.now();
      let acc = 0;
      for (let i = 0; i < pack.scenes.length; i++) {
        acc += pack.scenes[i].dur;
        if ((cur - startedRef.current) / 1000 < acc) {
          if (sceneRef.current !== i) {
            sceneRef.current = i;
            if (voice) {
              const s = pack.scenes[i];
              narratorRef.current.speak([s.head, ...s.lines].join('. '));
            }
          }
          break;
        }
      }
    }, 120);
  }, [bgm, pack, stopLoop, t, total, voice]);

  const pause = useCallback(() => {
    setPlaying(false);
    stopLoop();
    narratorRef.current.stop();
    ambientRef.current?.stop();
  }, [stopLoop]);

  useEffect(() => () => { stopLoop(); narratorRef.current.stop(); ambientRef.current?.stop(); }, [stopLoop]);

  const record = async () => {
    const c = canvasRef.current;
    if (!c) return;
    if (!canRecord(c)) {
      setRecNote('이 브라우저는 영상 녹화를 지원하지 않아요. 아래 「프레임 PNG」로 장면을 저장해 카드처럼 쓸 수 있어요.');
      return;
    }
    pause();
    setT(0);
    setRecording(true);
    setProgress(0);
    setRecNote(null);
    const ambient = new Ambient();
    ambient.ensure(pack.categoryId, 0.5);
    ambient.start(pack.categoryId, 0.5);
    try {
      const res = await recordVideo(c, pack, {
        onProgress: setProgress,
        audio: ambient.stream,
      });
      const ext = res.mimeType.includes('mp4') ? 'mp4' : 'webm';
      downloadBlob(res.blob, `haemuri-reels-${pack.id}.${ext}`);
      const mb = (res.blob.size / 1024 / 1024).toFixed(1);
      setRecNote(`영상 ${res.seconds.toFixed(1)}초 · ${mb}MB ${ext.toUpperCase()} 저장 완료 (배경음 포함)`);
      onToast('릴스 영상 WebM을 저장했어요');
    } catch (e) {
      setRecNote(`녹화가 중간에 끊겼어요: ${(e as Error).message}. 프레임 PNG로도 저장할 수 있어요.`);
    } finally {
      ambient.stop();
      setRecording(false);
      setProgress(0);
    }
  };

  const frames = () => {
    const c = canvasRef.current;
    if (!c) return;
    pause();
    exportFrames(c, pack, (blob, name) => downloadBlob(blob, name));
    onToast('장면별 PNG 프레임을 저장했어요');
  };

  const copyScript = async () => {
    const ok = await copyText(pack.narration);
    onToast(ok ? '나레이션 대본을 복사했어요' : '복사가 막혔어요. 대본을 길게 눌러 복사해 주세요.');
  };

  return (
    <div className="video">
      <div className="video__stage">
        <canvas ref={canvasRef} className="video__canvas" aria-label="릴스 9대16 미리보기" />
        <div className="video__badge">9:16 · 1080×1920</div>
      </div>

      <div className="video__controls">
        <div className="video__row">
          <button type="button" className="btn btn--primary" onClick={playing ? pause : play}>
            {playing ? '⏸ 일시정지' : '▶ 미리보기 재생'}
          </button>
          <button type="button" className="btn" onClick={record} disabled={recording}>
            {recording ? `녹화 중 ${Math.round(progress * 100)}%` : '⬇ 영상 저장'}{' '}
          </button>
          <button type="button" className="btn btn--ghost" onClick={frames}>프레임 PNG</button>
        </div>

        <input
          className="video__seek"
          type="range"
          min={0}
          max={Math.round(total * 10)}
          value={Math.round(t * 10)}
          onChange={(e) => { pause(); setT(Number(e.target.value) / 10); }}
          aria-label="재생 위치"
        />
        <div className="video__meta">
          <span>{timecode(t)} / {timecode(total)}</span>
          <span>{total.toFixed(1)}초 · 장면 {pack.scenes.length}개</span>
        </div>

        <div className="video__row video__row--toggles">
          <label className="check check--tight">
            <input type="checkbox" checked={bgm} onChange={(e) => { setBgm(e.target.checked); if (!e.target.checked) ambientRef.current?.stop(); }} />
            <span>배경음 (직접 합성, 무료)</span>
          </label>
          <label className="check check--tight">
            <input type="checkbox" checked={voice} onChange={(e) => { setVoice(e.target.checked); if (!e.target.checked) narratorRef.current.stop(); }} />
            <span>나레이션 미리듣기</span>
          </label>
          <button type="button" className="btn btn--ghost btn--sm" onClick={copyScript}>나레이션 대본 복사</button>
        </div>

        <p className="note">
          저장되는 영상 파일에는 <strong>영상 + 배경음</strong>이 들어가요. 나레이션 목소리는 휴대폰·브라우저가 밖으로만 내보내서
          파일에 담기지 않아요. 대본을 복사해 릴스·캡컷에서 TTS로 입히면 돼요.
          {!pickMimeType() && ' 이 브라우저는 영상 녹화를 지원하지 않아 프레임 PNG로 저장해 주세요.'}
        </p>
        {recNote && <p className="note note--ok">{recNote}</p>}
      </div>
    </div>
  );
}
