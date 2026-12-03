/**
 * StepPhoto.tsx — 「05 · AI 인물 사진 · 표정 5종 · 이미 준비한 이미지가 있다면」
 * 키가 있으면 실시간 생성, 없으면 Canvas 크롭·필터로 즉시 미리보기.
 */
import { useEffect, useRef, useState } from 'react';
import { aiReady, generateSceneImage, type AiSettings } from '../../lib/ai';
import { buildScenePrompt } from '../../lib/prompt';
import { AVATARS, AVATAR_EXPRESSION_KEY, EXPRESSIONS, avatarById } from '../../lib/styles';
import { drawExpressionThumb, drawSceneThumb } from '../../render/expressions';
import type { CropKey, ExpressionKey, Persona } from '../../lib/types';
import type { ExpressionImages } from '../../hooks/useImageSource';
import { fitExpressions, type ReelEdit } from '../../lib/editor';
import { CutExpressions } from '../reel/ReelControls';
import { Field, Spinner } from '../ui';

function ExpressionThumb({
  image,
  expression,
  crop,
  persona,
  dedicated,
  label,
  active,
  onClick,
}: {
  image: HTMLImageElement | null;
  expression: ExpressionKey;
  crop: CropKey;
  persona: Persona;
  dedicated: boolean;
  label?: string;
  active: boolean;
  onClick: () => void;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (ref.current) {
      drawExpressionThumb(ref.current, image, { expression, crop, palette: persona.palette, dedicated });
    }
  }, [image, expression, crop, persona.palette, dedicated]);

  return (
    <button type="button" className={`expr${active ? ' is-active' : ''}`} onClick={onClick}>
      <canvas ref={ref} className="expr__canvas" />
      <span>{label ?? EXPRESSIONS.find((e) => e.key === expression)?.label}</span>
    </button>
  );
}

function SceneThumb({
  image,
  persona,
  crop,
  active,
  onClick,
}: {
  image: HTMLImageElement | null;
  persona: Persona;
  crop: CropKey;
  active: boolean;
  onClick: () => void;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (ref.current) {
      drawSceneThumb(ref.current, image, { expression: persona.expression, crop, palette: persona.palette });
    }
  }, [image, persona.expression, persona.palette, crop]);

  return (
    <button type="button" className={`scene${active ? ' is-active' : ''}`} onClick={onClick}>
      <canvas ref={ref} className="scene__canvas" />
      <span>{crop === 'face' ? '가까운 얼굴' : '상반신'}</span>
    </button>
  );
}

export function StepPhoto({
  persona,
  update,
  image,
  images,
  imageStatus,
  ai,
  onNotice,
  edit,
  onEditChange,
  reelLines,
}: {
  persona: Persona;
  update: (patch: Partial<Persona>) => void;
  image: HTMLImageElement | null;
  images?: ExpressionImages;
  imageStatus: 'empty' | 'loading' | 'ready' | 'missing';
  ai: AiSettings;
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
  edit: ReelEdit;
  onEditChange: (next: ReelEdit) => void;
  reelLines: string[];
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState<string | null>(null);
  const avatar = avatarById(persona.avatarId);
  /** 대표 캐릭터처럼 표정별 사진이 준비된 경우 — 필터가 아니라 진짜 표정 사진을 보여 줍니다. */
  const dedicated = Boolean(avatar?.expressions) && !persona.uploadDataUrl;
  const stillOf = (key: ExpressionKey): HTMLImageElement | null =>
    (dedicated ? images?.[AVATAR_EXPRESSION_KEY[key]] : null) ?? image;

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotice('이미지 파일만 올릴 수 있어요 (PNG·JPG·WEBP).', 'warn');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      onNotice('8MB 이하 이미지를 올려 주세요.', 'warn');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) return;
      update({ uploadDataUrl: dataUrl, avatarId: null });
      onNotice('올린 이미지로 표정 5종과 장면을 다시 맞췄어요.', 'ok');
    };
    reader.onerror = () => onNotice('이미지를 읽지 못했어요.', 'warn');
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    if (!aiReady(ai)) {
      onNotice('계정·AI 설정에서 본인 API 키를 넣으면 실시간 생성이 켜집니다. 지금은 Canvas 프리뷰로 동작해요.', 'warn');
      return;
    }
    setGenerating(true);
    try {
      const dataUrl = await generateSceneImage(buildScenePrompt(persona), ai);
      if (!dataUrl) {
        onNotice('이미지가 오지 않았어요. 계정·AI 설정의 모델을 확인하거나 Canvas 프리뷰를 쓰세요.', 'warn');
        return;
      }
      setGenerated(dataUrl);
      update({ uploadDataUrl: dataUrl, avatarId: null });
      onNotice('AI 인물 사진을 받아 미리보기에 넣었어요.', 'ok');
    } catch (error) {
      onNotice(error instanceof Error ? error.message : '이미지 생성에 실패했어요.', 'warn');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="stack">
      <Field label="기본 인물 7종 · 대표 캐릭터가 1순위" hint="대표 캐릭터 5표정 + 내장 아바타 6종">
        <div className="avatarRow">
          {AVATARS.map((avatar) => (
            <button
              key={avatar.id}
              type="button"
              className={`avatar${persona.avatarId === avatar.id && !persona.uploadDataUrl ? ' is-active' : ''}`}
              onClick={() => update({ avatarId: avatar.id, uploadDataUrl: null, gender: avatar.gender })}
            >
              <span
                className="avatar__frame"
                style={{ background: `linear-gradient(140deg, ${avatar.fallback[0]}, ${avatar.fallback[1]})` }}
              >
                <img
                  src={avatar.profileSrc ?? avatar.src}
                  alt={avatar.label}
                  loading="lazy"
                  style={avatar.featured ? { objectPosition: '50% 20%' } : undefined}
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                />
              </span>
              {avatar.featured ? <em className="avatar__pick">1순위</em> : null}
              <strong>{avatar.label}</strong>
              <span>{avatar.note}</span>
            </button>
          ))}
        </div>
      </Field>

      <div className="inlineRow">
        <button
          type="button"
          className="btn btn--ink"
          onClick={handleGenerate}
          disabled={generating}
        >
          {generating ? <Spinner label="생성 중" /> : 'AI 인물 사진 만들기'}
        </button>
        <span className="inlineRow__hint">
          {aiReady(ai)
            ? '키가 연결되어 실시간 생성으로 동작해요'
            : '키 미설정 — 올린 사진·내장 인물로 표정과 장면을 바로 만듭니다'}
        </span>
      </div>

      <Field
        label="정면 표정 5종"
        hint={
          imageStatus === 'missing'
            ? '이미지를 찾지 못해 대체 그림으로 표시합니다'
            : dedicated
              ? '대표 캐릭터는 5표정 실사 사진으로 바뀝니다 · 표정을 눌러 확인'
              : '표정을 눌러 미리보기에 적용'
        }
      >
        <div className={`exprRow${images?.talking ? ' exprRow--six' : ''}`}>
          {EXPRESSIONS.map((def) => (
            <ExpressionThumb
              key={def.key}
              image={stillOf(def.key)}
              expression={def.key}
              crop={persona.crop}
              persona={persona}
              dedicated={dedicated}
              active={persona.expression === def.key}
              onClick={() => update({ expression: def.key })}
            />
          ))}
          {images?.talking ? (
            <ExpressionThumb
              image={images.talking}
              expression={persona.expression}
              crop={persona.crop}
              persona={persona}
              dedicated
              label="말하는 중"
              active={false}
              onClick={() => onNotice('말하는 중 표정은 대사가 나가는 동안 자동으로 바뀝니다.', 'ok')}
            />
          ) : null}
        </div>
        <p className="hint">
          {dedicated
            ? '기본·말하는중·웃음·경고·단호 5표정을 그대로 씁니다. 대사가 흐르면 입이 벌어진 ‘말하는 중’ 사진으로 자동 전환됩니다.'
            : '정면 표정 5종을 준비했습니다. 표정을 눌러 확인해 보세요.'}
        </p>
      </Field>

      <Field label="컷별 표정 (토킹 영상에서 실제로 바뀝니다)" hint="대사 컷마다 기본·웃음·강조·찡그림·행복">
        <CutExpressions
          lines={reelLines.slice(0, 8)}
          expressions={fitExpressions(edit.cutExpressions, reelLines.length)}
          onChange={(next) => onEditChange({ ...edit, cutExpressions: next })}
          compact
        />
        <p className="hint">1컷 경고 → 찡그림, 2컷 희망 → 웃음, 마지막 → 행복처럼 감정을 따라가게 맞춀 수 있어요.</p>
      </Field>

      <Field label="영상에 사용할 장면" hint="세로 9:16에 들어갈 구도">        <div className="sceneRow">
          <SceneThumb
            image={stillOf(persona.expression)}
            persona={persona}
            crop="face"
            active={persona.crop === 'face'}
            onClick={() => update({ crop: 'face' })}
          />
          <SceneThumb
            image={stillOf(persona.expression)}
            persona={persona}
            crop="upper"
            active={persona.crop === 'upper'}
            onClick={() => update({ crop: 'upper' })}
          />
          <div className="sceneRow__note">
            <strong>{persona.crop === 'face' ? '가까운 얼굴' : '상반신'}</strong>
            <p>
              {persona.crop === 'face'
                ? '자막이 얼굴 아래에 놓여 표정이 먼저 읽힙니다.'
                : '어깨와 손까지 보여 상담 장면처럼 보입니다.'}
            </p>
            {generated ? <span className="tag">AI 생성본 사용 중</span> : null}
          </div>
        </div>
      </Field>

      <Field label="이미 준비한 이미지가 있다면" hint="PNG · JPG · WEBP, 8MB 이하">
        <div
          className={`dropzone${persona.uploadDataUrl ? ' has-file' : ''}`}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            handleFile(event.dataTransfer.files?.[0]);
          }}
        >
          <p>{persona.uploadDataUrl ? '올린 이미지를 쓰고 있어요.' : '파일을 여기로 끌어다 놓거나,'}</p>
          <button type="button" className="btn btn--line" onClick={() => fileRef.current?.click()}>
            내 사진 올리기
          </button>
          {persona.uploadDataUrl ? (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                update({ uploadDataUrl: null });
                setGenerated(null);
              }}
            >
              올린 이미지 빼기
            </button>
          ) : null}
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={(event) => handleFile(event.target.files?.[0])}
          />
        </div>
        <p className="hint">올린 사진은 이 브라우저 밖으로 나가지 않아요.</p>
      </Field>
    </div>
  );
}
