/**
 * slides.tsx — 녹화본 앞부분의 슬라이드 5장(intro·doubt·trust·click·emblem).
 */
import { BRAND, MEDIA } from '../config';
import { asset } from '../../lib/base';

export function SlideIntro() {
  return (
    <div className="rp-slide rp-slide-cream">
      <div className="rp-bullets">
        <div className="rp-bullet">
          1. AI 사주 <em>전문가 영상</em> 만들기
        </div>
        <div className="rp-bullet">
          2. AI 사주 <em>리포트 자동화</em> 만들기
        </div>
      </div>
      <img className="rp-hand" src={asset(MEDIA.hand)} alt="" />
    </div>
  );
}

export function SlideDoubt() {
  return (
    <div className="rp-slide rp-slide-cream">
      <div className="rp-bubble">하, 어려운 거 아니야?ㅠㅠ</div>
      <img className="rp-girl" src={asset(MEDIA.girl)} alt="" />
    </div>
  );
}

export function SlideTrust() {
  return (
    <div className="rp-slide rp-slide-cream rp-slide-center">
      <img className="rp-shield" src={asset(MEDIA.shield)} alt="" />
      <p className="rp-trust-line">
        <span className="rp-mark-red">저만 믿으라고</span> 말씀드렸습니다.
      </p>
    </div>
  );
}

export function SlideClick() {
  return (
    <div className="rp-slide rp-slide-cream rp-slide-center">
      <p className="rp-click-line">
        여러분은 <b>마우스</b>로 <span className="rp-chip-yellow">딸깍</span> 하면 됩니다
      </p>
      <svg className="rp-big-cursor" viewBox="0 0 40 52" aria-hidden="true">
        <path
          d="M6 3 34 26 21 28l7 14-6 3-7-14-9 7Z"
          fill="#fff"
          stroke="#1b1b1b"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function SlideEmblem() {
  return (
    <div className="rp-slide rp-slide-cream rp-slide-center">
      <img className="rp-emblem" src={asset(MEDIA.emblem)} alt="" />
      <p className="rp-emblem-line">
        <span className="rp-chip-yellow">AI 사주</span> <span className="rp-mark-red rp-underline">전문가 만들기</span>
      </p>
    </div>
  );
}

export function SlideOutro() {
  return (
    <div className="rp-slide rp-slide-cream rp-slide-center">
      <p className="rp-emblem-line">
        <span className="rp-chip-yellow">지금</span> 시작하면 됩니다
      </p>
      <p className="rp-outro-sub">{BRAND.barLabel} · {BRAND.lectureTitle}</p>
    </div>
  );
}
