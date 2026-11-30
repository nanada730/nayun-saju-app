import { blurPreviewLines, type PremiumId, type PremiumProduct } from '../lib/premium';

interface Props {
  product: PremiumProduct;
  onOpen: (id: PremiumId) => void;
  /** 기획자 미리보기가 켜져 있으면 표시를 바꿉니다 */
  previewUnlocked?: boolean;
}

/**
 * 잠금 블록 — 소제목은 선명하게, 본문은 읽을 수 없는 블러로.
 * 세일즈 문장은 블러 안에 넣지 않습니다. 안내는 버튼 아래 한 줄로만.
 */
export function PremiumGate({ product, onOpen, previewUnlocked }: Props) {
  return (
    <section className="card premium-gate" aria-label={`${product.title} 잠금 안내`}>
      <div className="pg-top">
        <span className="pg-badge">{product.partLabel}</span>
        {product.badge && <span className="pg-season">{product.badge}</span>}
      </div>
      <h3 className="pg-title">{product.title}</h3>
      <p className="pg-hook">{product.hook}</p>

      <ol className="pg-parts">
        {product.parts.map((part) => (
          <li key={part.no} className="pg-part">
            <span className="pg-part-no">{part.no}</span>
            <div className="pg-part-body">
              <b>{part.title}</b>
              <div className="pg-blur" aria-hidden="true">
                {blurPreviewLines(part).slice(0, 2).map((line, i) => (
                  <span key={i}>{line}</span>
                ))}
              </div>
            </div>
            <span className="pg-part-count">{part.lines}줄</span>
          </li>
        ))}
      </ol>

      <button className="btn btn-primary btn-block pg-cta" onClick={() => onOpen(product.id)}>
        <span className="pg-cta-label">잠긴 {product.parts.length}파트 보기</span>
        <span className="pg-cta-price">{product.priceLabel}</span>
      </button>
      <p className="pg-note">
        {previewUnlocked ? '기획자 미리보기가 켜져 있어요 — 버튼을 누르면 실제 내용을 볼 수 있어요.' : '버튼을 누르면 목차·분량·고지를 먼저 보여 드려요. 지금은 결제가 이뤄지지 않아요.'}
      </p>
    </section>
  );
}
