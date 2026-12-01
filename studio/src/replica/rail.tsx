/**
 * rail.tsx — 영상 오른쪽 기둥: 광고(선물 리스트 ↔ 매출 포스터 교대)와 강사 화면.
 */
import { BRAND, MEDIA } from './config';
import { asset } from '../lib/base';
import { BookIcon, StackIcon, TalismanIcon } from './brand';

const GIFTS = [
  { n: 'Gift 1', a: '사주 수익화', b: '로드맵 비법서', icon: <BookIcon /> },
  { n: 'Gift 2', a: '사주 기초 용어', b: '치트 시트', icon: <StackIcon /> },
  { n: 'Gift 3', a: '내 사주 원국', b: '뽑는 법', icon: <TalismanIcon /> },
];

export function Rail({ t }: { t: number }) {
  const variant = Math.floor(t / 13) % 2 === 0 ? 'gift' : 'poster';
  return (
    <div className="rp-rail">
      <div className={`rp-ad rp-ad-${variant}`}>
        {variant === 'gift' ? <GiftPanel /> : <PosterPanel />}
      </div>
      <div className="rp-cam">
        <img src={asset(MEDIA.lecturer)} alt={`${BRAND.lecturerName} 강의 화면`} />
        <span className="rp-cam-live">● LIVE</span>
      </div>
    </div>
  );
}

function GiftPanel() {
  return (
    <>
      <div className="rp-rays" aria-hidden="true" />
      <p className="rp-gift-kicker">{BRAND.railKicker}</p>
      <p className="rp-gift-title">선물 리스트</p>
      <ul className="rp-gift-list">
        {GIFTS.map((g) => (
          <li key={g.n}>
            <span className="rp-gift-badge">{g.n}</span>
            <span className="rp-gift-text">
              <b>{g.a}</b>
              <i>{g.b}</i>
            </span>
            <span className="rp-gift-icon">{g.icon}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function PosterPanel() {
  return (
    <>
      <div className="rp-poster-lines" aria-hidden="true" />
      <div className="rp-poster-wheel" aria-hidden="true">
        <svg viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="92" fill="none" stroke="#4b3d16" strokeWidth="2" />
          <circle cx="100" cy="100" r="66" fill="none" stroke="#4b3d16" strokeWidth="2" />
          <path d="M100 8v40M100 152v40M8 100h40M152 100h40M35 35l28 28M137 137l28 28M165 35l-28 28M63 137l-28 28" stroke="#4b3d16" strokeWidth="2" />
          <circle cx="100" cy="100" r="34" fill="none" stroke="#5a4a1c" strokeWidth="3" />
          <path d="M100 66a34 34 0 0 1 0 68" fill="#4b3d16" />
        </svg>
      </div>
      <p className="rp-poster-top">사주를 하나도 몰라도 가능한</p>
      <p className="rp-poster-main">{BRAND.posterHeadline}</p>
      <p className="rp-poster-sub">
        {BRAND.posterSub[0]}
        <br />
        {BRAND.posterSub[1]}
      </p>
      <img className="rp-poster-man" src={asset(MEDIA.posterLecturer)} alt="" />
      <div className="rp-poster-badges">
        <span className="rp-badge-light">{BRAND.lecturerRole}</span>
        <span className="rp-badge-gold">{BRAND.lecturerName}</span>
      </div>
    </>
  );
}
