/**
 * stage.tsx — 영상 화면 한 장면을 그립니다(금색 띠 · 슬라이드 · 오른쪽 기둥 · 자막 띠).
 */
import { BRAND } from './config';
import { CUES, NOTICE_LINES, type Cue } from './script';
import { HomeGlyph } from './brand';
import { Rail } from './rail';
import { SellerApp } from './scenes/sellerApp';
import { SlideClick, SlideDoubt, SlideEmblem, SlideIntro, SlideTrust } from './scenes/slides';

const STEP_POINT: Record<string, { x: number; y: number }> = {
  concept: { x: 34, y: 54 },
  gender: { x: 40, y: 58 },
  color: { x: 38, y: 54 },
  upload: { x: 40, y: 52 },
  style: { x: 44, y: 58 },
  generate: { x: 40, y: 60 },
};

const SCENE_POINT: Record<string, { x: number; y: number }> = {
  intro: { x: 47, y: 47 },
  doubt: { x: 50, y: 55 },
  trust: { x: 50, y: 58 },
  click: { x: 60, y: 58 },
  emblem: { x: 50, y: 60 },
};

function pointerOf(cue: Cue, progress: number) {
  const target = cue.scene.kind === 'app' ? STEP_POINT[cue.scene.step ?? 'concept'] : SCENE_POINT[cue.scene.id] ?? SCENE_POINT.intro;
  const ease = Math.min(1, progress / 0.22);
  const from = { x: 52, y: 74 };
  return {
    x: from.x + (target.x - from.x) * ease,
    y: from.y + (target.y - from.y) * ease,
    clicked: progress > 0.3 && progress < 0.42,
  };
}

export function Stage({
  cue,
  progress,
  t,
  captions,
  onClose,
}: {
  cue: Cue;
  progress: number;
  t: number;
  captions: boolean;
  onClose: () => void;
}) {
  const pointer = pointerOf(cue, progress);
  const notice = NOTICE_LINES[Math.floor(t / 9) % NOTICE_LINES.length];
  const scene = cue.scene;

  return (
    <div className="rp-stage">
      <div className="rp-goldbar">
        <span className="rp-goldbar-left">
          <i className="rp-glyph">
            <HomeGlyph />
          </i>
          {BRAND.barLabel}
        </span>
        <button className="rp-goldbar-x" onClick={onClose} aria-label="강의 화면 닫기">
          ✕
        </button>
      </div>

      <div className="rp-body">
        <div className="rp-slide-wrap" key={scene.id}>
          {scene.kind === 'intro' && <SlideIntro />}
          {scene.kind === 'doubt' && <SlideDoubt />}
          {scene.kind === 'trust' && <SlideTrust />}
          {scene.kind === 'click' && <SlideClick />}
          {scene.kind === 'emblem' && <SlideEmblem />}
          {scene.kind === 'app' && <SellerApp step={scene.step ?? 'concept'} progress={progress} />}
        </div>
        <Rail t={t} />
      </div>

      {scene.annotation && (
        <div className="rp-note" key={`note-${scene.id}`}>
          {scene.annotation}
        </div>
      )}

      {scene.kind === 'app' && (
      <div
        className="rp-pointer"
        style={{ left: `${pointer.x}%`, top: `${pointer.y}%` }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 30">
          <path d="M3 2 20 15.5 13 16.4l3.6 8.2-3.4 1.5-3.6-8.3L4.6 22Z" fill="#fff" stroke="#111" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
        {pointer.clicked && <span className="rp-ripple" />}
      </div>
      )}

      <p className="rp-watermark">{BRAND.barLabel}</p>

      <div className="rp-subtitle">
        <span key={captions ? `n-${scene.id}` : `m-${notice}`}>
          {captions ? scene.narration : notice}
        </span>
      </div>
    </div>
  );
}

export const CHAPTERS = CUES.map((c) => ({ id: c.scene.id, label: c.scene.chapter, start: c.start }));
