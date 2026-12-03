/**
 * ReelEditor.tsx — 「🎬 릴스 편집기」. 9:16 토킹 영상을 크게 보며
 * 대문글·자막을 끌어 옮기고, 폰트·크기·스타일·컷별 표정·CTA·배경을 한 화면에서 맞춥니다.
 * 오른쪽 미리보기(작게)와 같은 상태를 씁니다 — 어디서 바꿔도 영상 결과는 같습니다.
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import { useReelPreview } from '../hooks/useReelPreview';
import { fitExpressions, hookOf, type ReelEdit, type TextCard } from '../lib/editor';
import { buildTimeline, renderReelVideo, type RenderedVideo } from '../lib/reel-video';
import { recordingSupported } from '../lib/recorder';
import { talkById } from '../lib/styles';
import type { ExpressionImages } from '../hooks/useImageSource';
import type { Persona } from '../lib/types';
import type { TtsSettings } from '../lib/tts';
import { EXPRESSION_BADGE } from '../render/motion';
import { TextDragLayer, type TextKey } from './reel/TextDragLayer';
import { CtaBuilder, CutExpressions, MotionPicker, ReelTextControls, ScenePicker } from './reel/ReelControls';

export function ReelEditor({
  persona,
  lines,
  image,
  images,
  fontsReady,
  tags,
  edit,
  onEditChange,
  tts,
  onNotice,
  onVideo,
  onBack,
}: {
  persona: Persona;
  lines: string[];
  image: HTMLImageElement | null;
  images?: ExpressionImages;
  fontsReady: boolean;
  tags?: string[];
  edit: ReelEdit;
  onEditChange: (next: ReelEdit) => void;
  tts: TtsSettings;
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
  onVideo?: (video: RenderedVideo | null) => void;
  onBack?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<TextKey>('hook');
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const talk = talkById(persona.talkId);

  const safeLines = useMemo(() => {
    const cleaned = lines.map((l) => l.trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : ['아직 대본이 없어요'];
  }, [lines]);
  const expressions = useMemo(() => fitExpressions(edit.cutExpressions, safeLines.length), [edit.cutExpressions, safeLines.length]);
  const hookText = useMemo(() => hookOf(edit, persona.conceptTitle), [edit, persona.conceptTitle]);
  const timeline = useMemo(() => buildTimeline(safeLines), [safeLines]);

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
    }),
    [image, images, persona.palette, persona.nickname, persona.conceptTitle, talk.label, safeLines, persona.crop, persona.expression, edit, expressions, hookText, tags, fontsReady],
  );

  useReelPreview(canvasRef, { source, playing, manualIndex: index, onIndexChange: setIndex });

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
      onNotice('이 브라우저는 영상 녹화를 지원하지 않아요.', 'warn');
      return;
    }
    setRecording(true);
    setProgress(0);
    try {
      const result = await renderReelVideo({ ...source, tts, onProgress: setProgress });
      onVideo?.(result);
      onNotice(`${result.name} 저장했어요 (${Math.round(result.blob.size / 1024)}KB).`, 'ok');
    } catch (error) {
      onNotice(error instanceof Error ? error.message : '영상을 만들지 못했어요.', 'warn');
    } finally {
      setRecording(false);
      setProgress(0);
    }
  }, [onNotice, onVideo, recording, source, tts]);

  const currentExpression = expressions[Math.min(index, expressions.length - 1)] ?? 'neutral';
  const badge = EXPRESSION_BADGE[currentExpression];

  return (
    <div className="reelEditor">
      <div className="reelEditor__head">
        <div>
          <span className="tag">9:16 · 토킹 릴스</span>
          <h2>말하고 움직이는 릴스 편집기</h2>
          <p>
            {safeLines.length}컷 · {Math.round(timeline.totalMs / 1000)}초 · 컷마다 표정이 바뀌고, 대사에 맞춰 입이 움직입니다.
          </p>
        </div>
        <div className="reelEditor__headActions">
          {onBack ? (
            <button type="button" className="btn btn--ghost" onClick={onBack}>
              ← 돌아가기
            </button>
          ) : null}
          <button type="button" className="btn btn--ink" onClick={handleRecord} disabled={recording}>
            {recording ? `만드는 중 ${Math.round(progress * 100)}%` : '🎬 영상 저장 (MP4/WebM)'}
          </button>
        </div>
      </div>

      <div className="reelEditor__body">
        <div className="reelEditor__stageWrap">
          <div className="reelEditor__stage">
            <canvas ref={canvasRef} className="reelEditor__canvas" aria-label="릴스 편집 캔버스" />
            <TextDragLayer
              canvasRef={canvasRef}
              hookText={hookText}
              subText={safeLines[Math.min(index, safeLines.length - 1)]}
              edit={{ ...edit, cutExpressions: expressions }}
              fontsReady={fontsReady}
              selected={selected}
              onSelect={(key) => { if (key) setSelected(key); }}
              onMove={(key, x, y) => setCard(key, { x, y })}
              onNotice={onNotice}
            />
            {recording ? (
              <div className="stage__recording">
                <span>토킹 영상 만드는 중 {Math.round(progress * 100)}%</span>
                <div className="stage__bar">
                  <i style={{ width: `${progress * 100}%` }} />
                </div>
              </div>
            ) : null}
          </div>

          <div className="reelEditor__playbar">
            <button type="button" className="btn btn--line" onClick={() => setPlaying((p) => !p)}>
              {playing ? '⏸ 일시정지' : '▶ 재생'}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setPlaying(false);
                setIndex((i) => Math.max(0, i - 1));
              }}
            >
              ← 이전 컷
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setPlaying(false);
                setIndex((i) => Math.min(safeLines.length - 1, i + 1));
              }}
            >
              다음 컷 →
            </button>
            <span className="reelEditor__now">
              {index + 1}/{safeLines.length}컷 · <em style={{ color: badge.color }}>{badge.emoji} {badge.label}</em>
            </span>
          </div>

          <div className="reelEditor__cuts">
            {safeLines.map((line, i) => (
              <button
                key={`${i}-${line.slice(0, 6)}`}
                type="button"
                className={`cutCard${i === index ? ' is-active' : ''}`}
                onClick={() => {
                  setPlaying(false);
                  setIndex(i);
                }}
              >
                <span className="cutCard__no">{i + 1}</span>
                <span className="cutCard__text">{line}</span>
                <em style={{ color: EXPRESSION_BADGE[expressions[i] ?? 'neutral'].color }}>
                  {EXPRESSION_BADGE[expressions[i] ?? 'neutral'].emoji} {EXPRESSION_BADGE[expressions[i] ?? 'neutral'].label}
                </em>
              </button>
            ))}
          </div>
        </div>

        <div className="reelEditor__panel">
          <section className="editSection">
            <h3>
              <span>01</span> 대문글 · 자막
            </h3>
            <p className="hint">미리보기에서 글자를 직접 끌어 옮기면 그 좌표가 영상에 그대로 저장됩니다.</p>
            <ReelTextControls edit={edit} onChange={onEditChange} selected={selected} onSelect={(key) => { if (key) setSelected(key); }} />
          </section>

          <section className="editSection">
            <h3>
              <span>02</span> 컷별 표정 5종
            </h3>
            <CutExpressions lines={safeLines} expressions={expressions} onChange={(next) => onEditChange({ ...edit, cutExpressions: next })} />
          </section>

          <section className="editSection">
            <h3>
              <span>03</span> 댓글 DM 유도 CTA
            </h3>
            <CtaBuilder edit={edit} onChange={onEditChange} />
          </section>

          <section className="editSection">
            <h3>
              <span>04</span> 배경 · 카메라 무빙
            </h3>
            <ScenePicker edit={edit} onChange={onEditChange} />
            <MotionPicker edit={edit} onChange={onEditChange} />
            <label className="switchRow reelEditor__mouth">
              <span>입 위치 미세조정</span>
              <input
                type="range"
                min={-0.08}
                max={0.08}
                step={0.005}
                value={edit.mouthOffset}
                onChange={(event) => onEditChange({ ...edit, mouthOffset: Number(event.target.value) })}
              />
              <em>{edit.mouthOffset > 0 ? '+' : ''}{Math.round(edit.mouthOffset * 100)}%</em>
            </label>
            <p className="hint">올린 사진에서 입이 조금 위/아래로 보이면 여기서 맞춰 주세요.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
