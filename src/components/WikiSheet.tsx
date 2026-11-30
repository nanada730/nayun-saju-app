import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { WIKI } from '../lib/storefront';

interface Props {
  initialId: string;
  onClose: () => void;
}

/** 해무리 운세백과 — 짧은 칼럼을 시트에서 읽습니다. */
export function WikiSheet({ initialId, onClose }: Props) {
  const [id, setId] = useState(initialId);
  const article = WIKI.find((w) => w.id === id) ?? WIKI[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div className="sheet-overlay" role="presentation" onClick={onClose}>
      <div
        className="sheet-panel wiki-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={article.title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-head">
          <div>
            <span className="eyebrow">해무리 운세백과 · {article.minutes}분</span>
            <h2>{article.title}</h2>
          </div>
          <button type="button" className="btn sheet-close" onClick={onClose} aria-label="닫기">
            닫기
          </button>
        </div>

        <div className="sheet-body">
          <p className="wiki-kicker">{article.kicker}</p>
          <p className="wiki-summary">{article.summary}</p>
          <div className="wiki-body">
            {article.paragraphs.map((p) => (
              <p key={p.slice(0, 20)}>{p}</p>
            ))}
          </div>
          <div className="wiki-takeaway">
            <b>한 줄로 남기면</b>
            <p>{article.takeaway}</p>
          </div>

          <div className="section-title" style={{ marginTop: 20 }}>
            <h2>다음 칼럼</h2>
            <span>4편</span>
          </div>
          <div className="wiki-nav">
            {WIKI.map((w) => (
              <button
                key={w.id}
                type="button"
                className={`wiki-nav-item${w.id === article.id ? ' on' : ''}`}
                aria-current={w.id === article.id ? 'page' : undefined}
                onClick={() => setId(w.id)}
              >
                <span className="wiki-nav-no">{w.no}</span>
                <span>{w.title}</span>
              </button>
            ))}
          </div>
          <p className="tiny" style={{ marginTop: 12 }}>
            전통 명리학을 처음 접하는 분을 위해 쉽게 쓴 참고 글이에요. 의료·재무·법률 판단을 대신하지 않아요.
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
