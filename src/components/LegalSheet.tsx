import { useEffect } from 'react';

export type LegalKind = 'privacy' | 'terms';

const TITLE: Record<LegalKind, string> = {
  privacy: '개인정보처리방침',
  terms: '이용약관',
};

const SRC: Record<LegalKind, string> = {
  privacy: 'privacy.html',
  terms: 'terms.html',
};

/**
 * 방침·약관을 앱 위에 겹쳐서(모달) 보여 줍니다.
 * 링크를 그냥 누르면 네이티브 WebView가 앱 화면을 약관 페이지로 바꿔 버리기 때문에,
 * 같은 기기 안의 문서를 iframe으로 띄우고 닫기 버튼으로 돌아옵니다.
 */
export function LegalSheet({ kind, onClose }: { kind: LegalKind; onClose: () => void }) {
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

  return (
    <div className="legal-overlay" role="presentation" onClick={onClose}>
      <div
        className="legal-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={TITLE[kind]}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="legal-head">
          <h2>{TITLE[kind]}</h2>
          <div className="legal-actions">
            <a href={SRC[kind]} target="_blank" rel="noopener noreferrer">새 창에서 열기</a>
            <button type="button" className="btn" onClick={onClose} aria-label={`${TITLE[kind]} 닫기`}>
              닫기
            </button>
          </div>
        </div>
        <iframe className="legal-frame" title={`${TITLE[kind]} 문서`} src={SRC[kind]} />
      </div>
    </div>
  );
}
