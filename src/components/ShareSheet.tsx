import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { drawShareCard, shareOrSaveCard, type ShareResult } from '../lib/shareCanvas';
import type { ShareCardModel } from '../lib/shareCard';

interface Props {
  /** 생년월일 마스킹 · 이름 숨김 (기본) */
  masked: ShareCardModel;
  /** 내 이름 표시를 켠 카드 */
  named: ShareCardModel;
  /** 궁합 카드 — 두 사람 이름을 모두 켠 카드 */
  partnerNamed?: ShareCardModel;
  onClose: () => void;
}

const MESSAGE: Record<ShareResult, string> = {
  shared: '공유했어요. 인스타에 바로 올릴 수 있어요.',
  saved: '이미지로 저장했어요. 인스타에 붙여넣기만 하면 돼요.',
  cancelled: '공유를 취소했어요.',
  manual: '이미지를 길게 눌러 저장해 주세요. 사진 앱에 저장한 뒤 인스타에 올리면 돼요.',
};

/**
 * 공유 카드 미리보기 — 저장/공유.
 * 카드에는 생년월일시가 남지 않고, 이름은 사용자가 켤 때만 들어갑니다.
 */
export function ShareSheet({ masked, named, partnerNamed, onClose }: Props) {
  const [showName, setShowName] = useState(false);
  const [showPartner, setShowPartner] = useState(false);
  const [result, setResult] = useState<ShareResult | null>(null);
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const model = showName ? (showPartner && partnerNamed ? partnerNamed : named) : masked;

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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let alive = true;
    drawShareCard(canvas, model).catch(() => {
      if (alive) setResult('manual');
    });
    return () => {
      alive = false;
    };
  }, [model]);

  async function handleSave() {
    const canvas = canvasRef.current;
    if (!canvas || busy) return;
    setBusy(true);
    try {
      const r = await shareOrSaveCard(canvas, model);
      setResult(r);
    } catch {
      setResult('manual');
    } finally {
      setBusy(false);
    }
  }

  // 본문(.fade-in)의 transform 애니메이션 안에서도 화면에 고정되도록 body로 보냅니다.
  return createPortal(
    <div className="sheet-overlay" role="presentation" onClick={onClose}>
      <div
        className="sheet-panel share-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="공유 카드"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-head">
          <div>
            <span className="eyebrow">인스타 공유 카드</span>
            <h2>{model.kind === 'compat' ? '우리 궁합 카드' : model.kind === 'person' ? '내 캐릭터 카드' : '오늘 카드'}</h2>
          </div>
          <button type="button" className="btn sheet-close" onClick={onClose} aria-label="닫기">
            닫기
          </button>
        </div>

        <div className="sheet-body share-body">
          <div className="share-preview">
            <canvas
              ref={canvasRef}
              className={`share-canvas ${model.kind}`}
              aria-label="공유 카드 미리보기"
              role="img"
            />
          </div>

          <label className="share-toggle">
            <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} />
            <span>내 이름 표시</span>
          </label>
          {partnerNamed && (
            <label className="share-toggle">
              <input type="checkbox" checked={showPartner} onChange={(e) => setShowPartner(e.target.checked)} />
              <span>상대 이름 표시</span>
            </label>
          )}
          <p className="tiny share-note">
            생년월일과 태어난 시각은 카드에 넣지 않아요 ({model.meta}). 계산은 기기 안에서만 했어요.
            {partnerNamed && !showPartner ? ' 상대 이름은 기본으로 가려 두었어요.' : ''}
          </p>

          <button className="btn btn-primary btn-block" onClick={handleSave} disabled={busy}>
            {busy ? '카드 만드는 중…' : '이미지 저장 · 공유'}
          </button>
          {result && <p className={`share-result${result === 'manual' ? ' warn' : ''}`}>{MESSAGE[result]}</p>}
          <p className="tiny share-note">
            카드 하단에는 늘 ‘달빛사주 · 같은 사주엔 같은 답 · 광고 없음’과 인스타 핸들이 들어가요.
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
