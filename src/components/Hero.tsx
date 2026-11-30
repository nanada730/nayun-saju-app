import type { ReactNode } from 'react';

interface HeroProps {
  image: string;
  alt: string;
  /** 말풍선 한 마디 */
  bubble: string;
  eyebrow: ReactNode;
  title: ReactNode;
  /** 제목 아래 한 줄 */
  sub?: ReactNode;
  /** 히어로 아래에 붙는 배지·칩 줄 */
  children?: ReactNode;
  /** 이미지 없이 텍스트만 (오행 탭) */
  plain?: boolean;
}

/**
 * 상단 히어로 배너 — 딥 네이비 카드 + 마스코트 + 말풍선.
 * 다섯 탭이 같은 틀을 쓰도록 한 곳에 둡니다.
 */
export function Hero({ image, alt, bubble, eyebrow, title, sub, children, plain = false }: HeroProps) {
  return (
    <section className={`hero${plain ? ' hero-plain' : ''}`}>
      <div className="hero-text">
        <p className="hero-eyebrow">{eyebrow}</p>
        <div className="hero-title">{title}</div>
        {sub && <p className="hero-sub">{sub}</p>}
        {children}
      </div>
      {!plain && (
        <div className="hero-art">
          <span className="hero-bubble">{bubble}</span>
          <span className="hero-photo">
            <img src={image} alt={alt} width={220} height={220} />
          </span>
        </div>
      )}
    </section>
  );
}
