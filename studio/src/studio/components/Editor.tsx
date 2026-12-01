import { useState } from 'react';
import type { ContentPack, Scene, Slide } from '../lib/types';

interface Props {
  pack: ContentPack;
  onScene: (index: number, patch: Partial<Scene>) => void;
  onSlide: (index: number, patch: Partial<Slide>) => void;
  onReset: () => void;
}

export default function Editor({ pack, onScene, onSlide, onReset }: Props) {
  const [mode, setMode] = useState<'video' | 'card'>('video');

  return (
    <div className="editor">
      <div className="editor__head">
        <h3>✏️ 자유 편집</h3>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onReset}>처음 문구로</button>
      </div>
      <div className="seg seg--full" role="group" aria-label="편집 대상">
        <button type="button" className={mode === 'video' ? 'on' : ''} onClick={() => setMode('video')}>
          릴스 자막
        </button>
        <button type="button" className={mode === 'card' ? 'on' : ''} onClick={() => setMode('card')}>
          카드 문구
        </button>
      </div>

      {mode === 'video' ? (
        <div className="editor__list">
          {pack.scenes.map((s, i) => (
            <details key={i} className="editor__item" open={i === 0}>
              <summary>
                <span className="editor__idx">{String(i + 1).padStart(2, '0')}</span>
                <span className="editor__sum">{s.head.split('\n')[0]}</span>
                <span className="editor__dur">{s.dur.toFixed(1)}s</span>
              </summary>
              <label className="field">
                <span>큰 글씨</span>
                <textarea
                  rows={2}
                  value={s.head}
                  onChange={(e) => onScene(i, { head: e.target.value })}
                />
              </label>
              <label className="field">
                <span>자막 (한 줄 = 한 장)</span>
                <textarea
                  rows={Math.max(2, s.lines.length + 1)}
                  value={s.lines.join('\n')}
                  onChange={(e) => onScene(i, { lines: e.target.value.split('\n') })}
                />
              </label>
            </details>
          ))}
        </div>
      ) : (
        <div className="editor__list">
          {pack.slides.map((s, i) => (
            <details key={i} className="editor__item" open={i === 0}>
              <summary>
                <span className="editor__idx">{String(i + 1).padStart(2, '0')}</span>
                <span className="editor__sum">{s.label} · {s.big.split('\n')[0]}</span>
              </summary>
              <label className="field">
                <span>큰 글씨 (줄바꿈은 Enter)</span>
                <textarea
                  rows={2}
                  value={s.big}
                  onChange={(e) => onSlide(i, { big: e.target.value })}
                />
              </label>
              <label className="field">
                <span>본문</span>
                <textarea
                  rows={4}
                  value={s.body}
                  onChange={(e) => onSlide(i, { body: e.target.value })}
                />
              </label>
            </details>
          ))}
        </div>
      )}
      <p className="note">고치면 옆 미리보기가 바로 바뀌어요. 저장 직전에 한 번만 눈으로 확인해 주세요.</p>
    </div>
  );
}
