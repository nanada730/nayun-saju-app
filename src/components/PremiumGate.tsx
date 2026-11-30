import { useMemo } from 'react';
import { gateBlurLines, type PremiumId, type PremiumInput, type PremiumProduct } from '../lib/premium';

interface Props {
  product: PremiumProduct;
  /** 블러에 넣을 실제 리포트 문장을 만들 입력 */
  input: PremiumInput;
  onOpen: (id: PremiumId) => void;
}

/**
 * 잠금 블록 — 소제목과 질문형 후킹은 선명하게, 본문은 읽을 수 없는 블러로.
 * 블러 안에는 **실제 리포트의 첫 두 줄**이 들어가고, 화면 낭독기·복사에서는 빠집니다.
 */
export function PremiumGate({ product, input, onOpen }: Props) {
  const blur = useMemo(() => gateBlurLines(input, product.id), [input, product.id]);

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
              <p className="pg-part-hook">{part.hook}</p>
              <div className="pg-blur" aria-hidden="true" data-blur-source="report">
                {(blur[part.no] ?? []).map((line, i) => (
                  <span key={i}>{line}</span>
                ))}
              </div>
            </div>
            <span className="pg-part-count">
              {part.lines}
              {part.unit}
            </span>
          </li>
        ))}
      </ol>

      <button className="btn btn-primary btn-block pg-cta" onClick={() => onOpen(product.id)}>
        <span className="pg-cta-label">{product.parts.length}파트 내용 보기</span>
        <span className="pg-cta-price">{product.priceLabel}</span>
      </button>
      <p className="pg-note">버튼을 누르면 목차·분량·고지를 먼저 보여 드려요. 지금은 결제가 이뤄지지 않아요.</p>
    </section>
  );
}
