import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { WaitlistSheet } from './WaitlistSheet';
import {
  PREMIUM_NOTICE,
  PREMIUM_PRODUCTS,
  PREVIEW_LABEL,
  PREVIEW_NOTE,
  PREVIEW_ON_LABEL,
  premiumById,
  premiumReport,
  type PremiumId,
  type PremiumInput,
  type PremiumReport,
} from '../lib/premium';

interface Props {
  input: PremiumInput;
  /** null이면 상품 목록(전용 프리미엄 리포트 시트) */
  initialId?: PremiumId | null;
  preview: boolean;
  onPreviewChange: (v: boolean) => void;
  onClose: () => void;
}

/** 실제 심화 내용 — 기획자 미리보기에서만 보입니다. */
export function PremiumReportView({ report }: { report: PremiumReport }) {
  return (
    <div className="pr-view">
      <div className="pr-head">
        <span className="chip gold">실제 리포트 내용</span>
        <h4>{report.title}</h4>
        <p className="tiny">{report.subtitle}</p>
      </div>
      {report.sections.map((section) => (
        <section className="pr-section" key={section.no}>
          <div className="pr-sec-head">
            <span className="pr-sec-no">{section.no}</span>
            <h5>{section.heading}</h5>
            <span className="pr-sec-badge">{section.badge}</span>
          </div>
          {section.paragraphs.map((p) => (
            <p key={p.slice(0, 24)} className="pr-p">{p}</p>
          ))}
          {section.bullets.length > 0 && (
            <ul className="pr-list">
              {section.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <div className="pr-closing">{report.closing}</div>
      <details className="evidence">
        <summary>왜? (계산 근거 보기)</summary>
        <ul>
          {report.evidence.map((e) => (
            <li key={e}>{e}</li>
          ))}
          <li>모든 문장은 규칙표 대조로만 만들고, 같은 사주면 언제 봐도 같은 내용이 나옵니다.</li>
        </ul>
      </details>
    </div>
  );
}

/**
 * 프리미엄 리포트 시트.
 * 결제 버튼 → 이 시트(포함 내용 + 청약철회/참고용 고지 + 정식 출시 안내) + 작은 '기획자 미리보기' 토글.
 */
export function PremiumSheet({ input, initialId = null, preview, onPreviewChange, onClose }: Props) {
  const [id, setId] = useState<PremiumId | null>(initialId);
  const [waitlistOpen, setWaitlistOpen] = useState(false);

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

  const product = id ? premiumById(id, input) : null;
  const report = useMemo(() => (id ? premiumReport(input, id) : null), [id, input]);

  return createPortal(
    <div className="sheet-overlay" role="presentation" onClick={onClose}>
      <div
        className="sheet-panel premium-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={product ? product.title : '프리미엄 리포트'}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-head">
          <div>
            {product && (
              <button type="button" className="link-btn sheet-back" onClick={() => setId(null)}>
                ← 리포트 4종
              </button>
            )}
            <span className="eyebrow">{product ? '프리미엄 리포트' : '프리미엄 리포트 4종'}</span>
            <h2>{product ? product.title : '더 깊이 볼 수 있는 리포트'}</h2>
          </div>
          <button type="button" className="btn sheet-close" onClick={onClose} aria-label="닫기">
            닫기
          </button>
        </div>

        <div className="sheet-body">
          {!product && (
            <>
              <p className="body-text">
                무료 풀이는 <b>4블록 전체</b>를 이미 보여 드렸어요. 아래 리포트는 그 뒤에 이어지는 <b>심화 내용</b>만 담았어요.
                목차와 분량은 결제 전에 모두 보여 드려요.
              </p>
              <div className="premium-list">
                {PREMIUM_PRODUCTS.map((p) => (
                  <button key={p.id} className="premium-list-item" onClick={() => setId(p.id)}>
                    <div className="pli-top">
                      <span className="pg-badge">{p.partLabel}</span>
                      {p.badge && <span className="pg-season">{p.badge}</span>}
                    </div>
                    <b>{p.title}</b>
                    <span className="pli-hook">{p.hook}</span>
                    <span className="pli-price">{p.priceLabel}</span>
                  </button>
                ))}
              </div>
              <p className="tiny" style={{ marginTop: 12 }}>
                한 번 산 리포트는 기기에 보관돼요. 구독·코인 없이 단건 결제만 있어요.
              </p>
            </>
          )}

          {product && (
            <>
              <div className="ps-price-row">
                <div>
                  <span className="pg-badge">{product.partLabel}</span>
                  <div className="ps-price">{product.priceLabel}</div>
                </div>
                {product.badge && <span className="pg-season">{product.badge}</span>}
              </div>
              <p className="pg-hook">{product.hook}</p>

              <div className="section-title" style={{ marginTop: 18 }}>
                <h2>이런 내용이 들어 있어요</h2>
                <span>{product.includes.length}가지</span>
              </div>
              <ul className="ps-includes">
                {product.includes.map((inc) => (
                  <li key={inc}>{inc}</li>
                ))}
              </ul>

              <div className="section-title" style={{ marginTop: 18 }}>
                <h2>목차</h2>
                <span>결제 전 공개</span>
              </div>
              <ol className="ps-parts">
                {product.parts.map((part) => (
                  <li key={part.no}>
                    <span className="ps-part-no">{part.no}</span>
                    <div>
                      <b>{part.title}</b>
                      <p>{part.hook}</p>
                    </div>
                    <span className="ps-part-lines">
                      {part.lines}
                      {part.unit}
                    </span>
                  </li>
                ))}
              </ol>

              <div className="ps-notice">
                <b>결제 전 확인해 주세요</b>
                <ul>
                  {PREMIUM_NOTICE.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>

              <div className="ps-cta-area">
                <p className="tiny" style={{ marginTop: 8 }}>
                  지금은 스토어 출시 전이라 결제가 열리지 않아요. 출시 알림을 신청해 두시면 오픈 특가를 가장 먼저
                  알려 드려요.
                </p>
                <button
                  type="button"
                  className={`preview-toggle${preview ? ' on' : ''}`}
                  onClick={() => onPreviewChange(!preview)}
                  aria-pressed={preview}
                >
                  {preview ? PREVIEW_ON_LABEL : PREVIEW_LABEL}
                </button>
                <p className="tiny preview-note">{PREVIEW_NOTE}</p>
              </div>

              {preview && report && (
                <>
                  <div className="pr-divider" aria-hidden="true" />
                  <PremiumReportView report={report} />
                </>
              )}
            </>
          )}
        </div>

        {product && (
          <div className="sheet-foot sheet-foot-cta">
            <button className="btn btn-primary btn-block" onClick={() => setWaitlistOpen(true)}>
              출시 알림 받기 (오픈 특가) · {product.priceLabel}
            </button>
            <p className="tiny">지금은 출시 전이라 결제가 이뤄지지 않아요. 신청은 이 기기에만 저장돼요.</p>
          </div>
        )}
      </div>
      {waitlistOpen && product && (
        <WaitlistSheet product={product.id} onClose={() => setWaitlistOpen(false)} />
      )}
    </div>,
    document.body,
  );
}
