/** PreviewPanel.tsx — 오른쪽 「내 영상 미리보기 / 세로 9:16」. */
import { useStore } from '../store';
import { EXPRESSION_TILES } from '../data/styles';
import { Icon } from '../icons';
import { PersonFigure } from './PersonFigure';
import type { Modal } from './modals';

export function PreviewPanel({ open }: { open: (m: Modal) => void }) {
  const { p, set, style, palette, displayName, script } = useStore();
  const idx = Math.max(
    0,
    EXPRESSION_TILES.findIndex((t) => t.id === p.pickedTile),
  );
  const tile = EXPRESSION_TILES[idx] ?? EXPRESSION_TILES[0];
  const tint = p.colorMode === 'keep' ? undefined : palette.filter;
  const caption = script[p.captionIndex] ?? script[0] ?? '';

  const move = (d: number) => {
    if (!p.generated) return;
    const next = (idx + d + EXPRESSION_TILES.length) % EXPRESSION_TILES.length;
    set({ pickedTile: EXPRESSION_TILES[next].id });
  };

  return (
    <aside className="side">
      <div className="side-head">
        <b>내 영상 미리보기</b>
        <span>세로 9:16</span>
      </div>

      <div className="pv-frame">
        <div className="arch" style={{ background: palette.frame }} />
        <span className="pv-chip">
          {displayName} · {p.age}
        </span>
        <span className="pv-note">
          {p.age} 인물 · {style.name} 예시
        </span>

        <div className="pv-body">
          {p.generated ? (
            <img className="pv-photo" src={tile.img} alt={tile.label} style={{ filter: tint }} />
          ) : (
            <PersonFigure gender={p.gender} outfit="#2e4a3b" />
          )}
        </div>

        {p.subtitleOn && <div className={`pv-cap ${p.subtitleStyle}`}>{caption}</div>}

        {p.generated && (
          <>
            <button className="pv-nav l" onClick={() => move(-1)} aria-label="이전 인물">
              <Icon name="chevron" size={14} style={{ transform: 'rotate(90deg)' }} />
            </button>
            <button className="pv-nav r" onClick={() => move(1)} aria-label="다음 인물">
              <Icon name="chevron" size={14} style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </>
        )}

        <button className="pv-pill" onClick={() => open({ kind: 'subtitle' })}>
          자막 넣기 보기
        </button>
      </div>

      <p className="side-caption">{script[1] ?? ''}</p>

      <div className="side-actions">
        <button className="btn-reels" onClick={() => open({ kind: 'reels' })}>
          <Icon name="film" size={16} />
          릴스 만들기
        </button>
        <div className="row" style={{ gap: 6 }}>
          <button className="btn" style={{ flex: 1 }} onClick={() => open({ kind: 'script' })}>
            <Icon name="doc" size={14} />
            대본 보기
          </button>
          <button className="btn" style={{ flex: 1 }} onClick={() => open({ kind: 'subtitle' })}>
            <Icon name="sliders" size={14} />
            자막
          </button>
        </div>
      </div>

      <div className="side-meta">
        <div className="kv">
          콘셉트
          <b>{p.name}</b>
        </div>
        <div className="kv">
          인물
          <b>
            {p.gender} · {p.age}
          </b>
        </div>
        <div className="kv">
          스타일
          <b>{style.name}</b>
        </div>
        <div className="kv">
          팔레트
          <b>{p.colorMode === 'keep' ? '원본 유지' : palette.name}</b>
        </div>
      </div>

      {!p.generated && (
        <button
          className="btn btn-sage btn-block"
          onClick={() => document.getElementById('step-05')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
        >
          <Icon name="spark" size={14} />
          인물 사진 만들고 미리보기 완성
        </button>
      )}
    </aside>
  );
}
