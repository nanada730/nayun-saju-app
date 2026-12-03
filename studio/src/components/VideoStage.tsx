/**
 * VideoStage.tsx — 우측 고정 「내 영상 미리보기 (세로 9:16)」.
 * 정지 이미지가 아니라 매 프레임 그리는 토킹 캐릭터 미리보기이며, 대문글·자막을 직접 끌어 옮길 수 있습니다.
 * [영상 렌더링]은 같은 drawReel()로 MP4/WebM을 뽑습니다(reel-video.ts).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReelPreview } from '../hooks/useReelPreview';
import { downloadBlob, recordingSupported } from '../lib/recorder';
import { frameAt, buildTimeline, renderReelVideo, type RenderedVideo } from '../lib/reel-video';
import type { ExpressionImages } from '../hooks/useImageSource';
import { fitExpressions, hookOf, type ReelEdit, type TextCard } from '../lib/editor';
import { talkById } from '../lib/styles';
import type { Persona } from '../lib/types';
import { previewNarration, stopSpeech, voiceById, type TtsSettings } from '../lib/tts';
import { EXPRESSION_BADGE } from '../render/motion';
import { EXPRESSIONS } from '../lib/styles';
import { TextDragLayer, type TextKey } from './reel/TextDragLayer';
import { CutExpressions, ReelTextControls } from './reel/ReelControls';

export type { RenderedVideo } from '../lib/reel-video';

function stageSize(fallback = 300): number {
  return fallback;
}

export function VideoStage({
  persona,
  lines,
  image,
  images,
  fontsReady,
  tags,
  edit,
  onEditChange,
  onNotice,
  registerRenderer,
  onVideo,
  tts,
  onOpenEditor,
}: {
  persona: Persona;
  lines: string[];
  image: HTMLImageElement | null;
  images?: ExpressionImages;
  fontsReady: boolean;
  tags?: string[];
  edit: ReelEdit;
  onEditChange: (next: ReelEdit) => void;
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
  registerRenderer?: (fn: (() => Promise<void>) | null) => void;
  onVideo?: (video: RenderedVideo | null) => void;
  tts: TtsSettings;
  onOpenEditor?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [lineIndex, setLineIndex] = useState(0);
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [engineNote, setEngineNote] = useState('');
  const [selected, setSelected] = useState<TextKey>('hook');
  const [showControls, setShowControls] = useState(false);
  const [tab, setTab] = useState<'text' | 'cut'>('text');
  const talk = talkById(persona.talkId);

  const safeLines = useMemo(() => {
    const cleaned = lines.map((l) => l.trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : ['아직 대본이 없어요', '컨셉을 고르면 대본이 채워집니다'];
  }, [lines]);

  const timeline = useMemo(() => buildTimeline(safeLines), [safeLines]);
  const hookText = useMemo(() => hookOf(edit, persona.conceptTitle), [edit, persona.conceptTitle]);
  const expressions = useMemo(() => fitExpressions(edit.cutExpressions, safeLines.length), [edit.cutExpressions, safeLines.length]);
  const currentExpression = expressions[Math.min(lineIndex, expressions.length - 1)] ?? persona.expression;

  const speakingOverride = useMemo(() => {
    if (typeof window === 'undefined') return undefined;
    const raw = new URLSearchParams(window.location.search).get('mouthTest');
    const value = raw ? Number(raw) : NaN;
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : undefined;
  }, []);

  const source = useMemo(
    () => ({
      image,
      images,
      palette: persona.palette,
      nickname: persona.nickname || '해무리',
      conceptTitle: persona.conceptTitle,
      talkLabel: talk.label,
      lines: safeLines,
      crop: persona.crop,
      expression: persona.expression,
      edit: { ...edit, cutExpressions: expressions },
      hookText,
      tags,
      fontsReady,
      speakingOverride,
    }),
    [speakingOverride, image, images, persona.palette, persona.nickname, persona.conceptTitle, talk.label, safeLines, persona.crop, persona.expression, edit, expressions, hookText, tags, fontsReady],
  );

  useReelPreview(canvasRef, {
    source,
    playing,
    manualIndex: lineIndex,
    onIndexChange: setLineIndex,
  });

  useEffect(() => {
    setLineIndex(0);
  }, [safeLines.length]);

  const setCard = useCallback(
    (key: TextKey, patch: Partial<TextCard>) => {
      const target = key === 'hook' ? edit.hook : edit.sub;
      onEditChange(key === 'hook' ? { ...edit, hook: { ...target, ...patch } } : { ...edit, sub: { ...target, ...patch } });
    },
    [edit, onEditChange],
  );

  const handleRecord = useCallback(async () => {
    if (recording) return;
    if (!recordingSupported()) {
      onNotice('이 브라우저는 영상 녹화를 지원하지 않아요. 카드뉴스 ZIP으로 저장해 보세요.', 'warn');
      return;
    }
    setRecording(true);
    setProgress(0);
    try {
      const result = await renderReelVideo({ ...source, tts, onProgress: setProgress });
      onVideo?.(result);
      onNotice(
        `${result.name} 저장했어요. (${Math.round(result.blob.size / 1024)}KB${result.hasVoice ? ' · 나레이션 포함' : ' · 자막 싱크 톤 포함'})`,
        'ok',
      );
    } catch (error) {
      onNotice(error instanceof Error ? error.message : '영상을 만들지 못했어요.', 'warn');
    } finally {
      setRecording(false);
      setProgress(0);
    }
  }, [onNotice, onVideo, recording, source, tts]);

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

  const seconds = Math.round(timeline.totalMs / 1000);
  const current = frameAt(timeline, lineIndex * 1000);

  return (
    <section className="stage">
      <div className="stage__head">
        <h2>내 영상 미리보기</h2>
        <span className="stage__ratio">세로 9:16 · 토킹</span>
      </div>

      <div className="stage__frame">
        <canvas ref={canvasRef} className="stage__canvas" aria-label="말하고 움직이는 릴스 미리보기" />
        <TextDragLayer
          canvasRef={canvasRef}
          hookText={hookText}
          subText={safeLines[Math.min(lineIndex, safeLines.length - 1)]}
          edit={{ ...edit, cutExpressions: expressions }}
          fontsReady={fontsReady}
          selected={selected}
          onSelect={(key) => { if (key) setSelected(key); }}
          onMove={(key, x, y) => setCard(key, { x, y })}
        />
        <div className="stage__live">
          <span className={`stage__pulse${playing ? ' is-on' : ''}`} />
          {playing ? '재생 중' : '일시정지'} · {currentExpression ? EXPRESSION_BADGE[currentExpression].label : '기본'} 표정
        </div>
        {recording ? (
          <div className="stage__recording">
            <span>토킹 영상 만드는 중 {Math.round(progress * 100)}%</span>
            <div className="stage__bar">
              <i style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        ) : null}
      </div>

      <div className="stage__play">
        <button type="button" className="btn btn--line" onClick={() => setPlaying((p) => !p)}>
          {playing ? '⏸ 일시정지' : '▶ 재생'}
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => { setPlaying(false); setLineIndex((i) => (i + 1) % safeLines.length); }}>
          다음 컷
        </button>
        <span className="stage__playInfo">
          {Math.min(lineIndex + 1, safeLines.length)}/{safeLines.length}컷 · {seconds}초
        </span>
      </div>

      <div className="stage__subs">
        <span className="stage__subsLabel">
          자막 {Math.min(lineIndex + 1, safeLines.length)}/{safeLines.length} ·{' '}
          <em style={{ color: EXPRESSION_BADGE[currentExpression].color }}>{EXPRESSION_BADGE[currentExpression].emoji} {EXPRESSION_BADGE[currentExpression].label}</em>
        </span>
        <p>{safeLines[Math.min(lineIndex, safeLines.length - 1)]}</p>
        <div className="stage__exprRow">
          {EXPRESSIONS.map((def) => (
            <button
              key={def.key}
              type="button"
              className={`exprChip${currentExpression === def.key ? ' is-active' : ''}`}
              onClick={() =>
                onEditChange({
                  ...edit,
                  cutExpressions: expressions.map((value, i) => (i === lineIndex ? def.key : value)),
                })
              }
              title={`${lineIndex + 1}컷 표정을 ${def.label}(으)로`}
            >
              {def.label}
            </button>
          ))}
        </div>
      </div>

      <button type="button" className="btn btn--ink btn--block" onClick={handleRecord} disabled={recording}>
        {recording ? '만드는 중…' : '🎬 토킹 영상 렌더링 (MP4/WebM)'}
      </button>

      <div className="stage__row2">
        <button type="button" className="btn btn--ghost" onClick={() => setShowControls((v) => !v)}>
          {showControls ? '문구 조절 닫기' : '✥ 대문글·자막 조절'}
        </button>
        {onOpenEditor ? (
          <button type="button" className="btn btn--ghost" onClick={onOpenEditor}>
            편집기 크게
          </button>
        ) : null}
      </div>

      {showControls ? (
        <div className="stage__controls">
          <div className="stage__tabs">
            <button type="button" className={`miniChip${tab === 'text' ? ' is-active' : ''}`} onClick={() => setTab('text')}>
              문구 꾸미기
            </button>
            <button type="button" className={`miniChip${tab === 'cut' ? ' is-active' : ''}`} onClick={() => setTab('cut')}>
              컷별 표정
            </button>
          </div>
          {tab === 'text' ? (
            <ReelTextControls edit={edit} onChange={onEditChange} selected={selected} onSelect={(key) => { if (key) setSelected(key); }} />
          ) : (
            <CutExpressions
              lines={safeLines}
              expressions={expressions}
              onChange={(next) => onEditChange({ ...edit, cutExpressions: next })}
              compact
            />
          )}
          <p className="hint">미리보기 위 글자를 직접 끌어 옮겨도 됩니다. 저장한 위치 그대로 영상에 들어가요.</p>
        </div>
      ) : null}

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
          <span className="stage__key">장면</span>
          <strong>{edit.scene === 'shrine' ? '신당' : edit.scene === 'hanok' ? '한옥' : edit.scene === 'moonnight' ? '밤하늘' : edit.scene === 'studio' ? '스튜디오' : '한지'}</strong>
        </div>
      </div>

      <button type="button" className="btn btn--ghost btn--block" onClick={handleSpeak}>
        {speaking ? '나레이션 멈춤' : '나레이션 미리듣기'}
      </button>
      {engineNote ? <p className="stage__engine">{engineNote}</p> : null}
      <p className="stage__foot">
        숨·고개·입 모양이 계속 움직이는 토킹 영상이에요 · {persona.crop === 'face' ? '가까운 얼굴' : '상반신'} 구도 ·{' '}
        {seconds}초
      </p>
    </section>
  );
}
