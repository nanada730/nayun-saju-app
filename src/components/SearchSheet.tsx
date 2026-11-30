import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { searchStore, type StoreEntry } from '../lib/storefront';
import { IconSparkle } from './Icons';

interface Props {
  onClose: () => void;
  onPick: (entry: StoreEntry) => void;
}

const SUGGESTIONS = ['오늘 운세', '2027 신년', '연애', '궁합', '재물', '대운', '무료', '백과'];

/** 헤더 돋보기 — 운세 주제·키워드를 실시간으로 찾습니다. */
export function SearchSheet({ onClose, onPick }: Props) {
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => searchStore(q), [q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      window.clearTimeout(t);
    };
  }, [onClose]);

  return createPortal(
    <div className="sheet-overlay search-overlay" role="presentation" onClick={onClose}>
      <div
        className="sheet-panel search-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="운세 검색"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="search-head">
          <span className="search-icon" aria-hidden="true">
            <SearchGlyph />
          </span>
          <input
            ref={inputRef}
            className="search-input"
            type="search"
            value={q}
            placeholder="오늘 운세, 연애, 2027 신년…"
            aria-label="운세 검색어"
            onChange={(e) => setQ(e.target.value)}
          />
          <button type="button" className="btn sheet-close" onClick={onClose} aria-label="검색 닫기">
            닫기
          </button>
        </div>

        <div className="sheet-body search-body">
          {!q.trim() && (
            <>
              <p className="search-label">이런 걸 찾으셨어요?</p>
              <div className="chip-row">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" className="chip search-chip" onClick={() => setQ(s)}>
                    {s}
                  </button>
                ))}
              </div>
              <div className="search-tip">
                <IconSparkle width={15} height={15} />
                <p>찾고 싶은 마음 그대로 적어 보세요. “돈”, “이별”, “대운”처럼 짧아도 괜찮아요.</p>
              </div>
            </>
          )}

          {q.trim() && results.length === 0 && (
            <div className="search-empty">
              <p>
                <b>“{q.trim()}”</b>에 딱 맞는 항목을 찾지 못했어요.
              </p>
              <p className="tiny">운세백과에서 사주 용어를 먼저 읽어 보거나, 아래 추천으로 둘러보세요.</p>
              <div className="chip-row" style={{ justifyContent: 'center' }}>
                {['오늘 운세', '궁합', '백과'].map((s) => (
                  <button key={s} type="button" className="chip search-chip" onClick={() => setQ(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {q.trim() && results.length > 0 && (
            <>
              <p className="search-label">
                검색 결과 <b>{results.length}</b>
              </p>
              <ul className="search-results">
                {results.map((r) => (
                  <li key={r.id}>
                    <button type="button" className="search-result" onClick={() => onPick(r)}>
                      <span className="search-result-body">
                        <b>{r.title}</b>
                        <span>{r.sub}</span>
                      </span>
                      <span className="search-result-arrow" aria-hidden="true">
                        →
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function SearchGlyph({ width = 20, height = 20 }: { width?: number; height?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={width} height={height} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 21 21" />
    </svg>
  );
}
