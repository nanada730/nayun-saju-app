import type { SVGProps } from 'react';

export function MoonMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <circle cx="24" cy="24" r="21" stroke="currentColor" strokeOpacity="0.18" />
      <path
        d="M31.5 10.5a15 15 0 1 0 6 20.4A15.8 15.8 0 0 1 31.5 10.5Z"
        fill="url(#moonGrad)"
        stroke="#B8860B"
        strokeOpacity="0.55"
        strokeWidth="0.9"
      />
      <circle cx="35.5" cy="14.5" r="1.4" fill="#C9A24D" />
      <circle cx="38.5" cy="22" r="0.9" fill="#C9A24D" fillOpacity="0.8" />
      <circle cx="13" cy="15" r="0.9" fill="#C9A24D" fillOpacity="0.6" />
      <defs>
        <linearGradient id="moonGrad" x1="16" y1="8" x2="34" y2="38" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F4E3B8" />
          <stop offset="1" stopColor="#E0C48A" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** 해무리 브랜드 마크 — 해와 달이 겹친 듯한 이중 테두리(햇무리·달무리) */
export function SunHalo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <circle cx="24" cy="24" r="22" stroke="currentColor" strokeOpacity="0.16" />
      <circle cx="24" cy="24" r="17.5" stroke="currentColor" strokeOpacity="0.28" strokeDasharray="2 5" />
      <circle cx="24" cy="24" r="10.5" fill="#EBD49B" stroke="#B8860B" strokeOpacity="0.6" strokeWidth="1" />
      <circle cx="21.5" cy="21.5" r="4.2" fill="#FBF3DC" fillOpacity="0.75" />
      <path d="M24 2.6v3.2M24 42.2v3.2M2.6 24h3.2M42.2 24h3.2" stroke="#C9A24D" strokeOpacity="0.65" strokeLinecap="round" />
      <path d="M9 9l2.3 2.3M36.7 36.7 39 39M39 9l-2.3 2.3M11.3 36.7 9 39" stroke="#C9A24D" strokeOpacity="0.45" strokeLinecap="round" />

    </svg>
  );
}

export function IconSearch(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" {...props}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.5 15.5 21 21" />
    </svg>
  );
}

export function IconChart(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="4" y="3.5" width="16" height="17" rx="3" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </svg>
  );
}

export function IconElement(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M4 19V9M9.4 19V5M14.8 19v-7M20.2 19v-4" />
      <path d="M3 21h18" strokeOpacity="0.4" />
    </svg>
  );
}

export function IconBook(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M4 5.2A2.2 2.2 0 0 1 6.2 3H19v15.6H6.2A2.2 2.2 0 0 0 4 20.8V5.2Z" />
      <path d="M4 18.6c0-1.2 1-2.2 2.2-2.2H19" strokeOpacity="0.45" />
      <path d="M8.5 7.5h6M8.5 10.5h4" />
    </svg>
  );
}

export function IconToday(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6" />
    </svg>
  );
}

export function IconProfile(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <circle cx="12" cy="8.5" r="3.6" />
      <path d="M4.8 20c.9-3.6 3.8-5.6 7.2-5.6s6.3 2 7.2 5.6" />
    </svg>
  );
}

export function IconPlus(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" {...props}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function IconEdit(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
      <path d="M14.5 6.5l3 3" />
    </svg>
  );
}

export function IconTrash(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M4.5 7h15M9.5 7V5h5v2M6.5 7l.8 12.2a1.8 1.8 0 0 0 1.8 1.8h5.8a1.8 1.8 0 0 0 1.8-1.8L17.5 7" />
      <path d="M10.5 11v6M13.5 11v6" strokeOpacity="0.5" />
    </svg>
  );
}

export function IconCheck(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M5 12.5l4.5 4.5L19 7" />
    </svg>
  );
}

export function IconBack(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M14.5 5.5 8 12l6.5 6.5" />
    </svg>
  );
}

export function IconHeart(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M12 20s-7.2-4.4-7.2-9.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.2 3C19.2 15.6 12 20 12 20Z" />
    </svg>
  );
}

/** 반짝임 — 섹션 장식·강조 */
export function IconSparkle(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9L12 3.5Z" />
      <path d="M18.5 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" strokeOpacity="0.55" />
    </svg>
  );
}

/** 해볼 것 / 피할 것 표시 */
export function IconX(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" {...props}>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    </svg>
  );
}

/** 초승달 별 — 브랜드·로딩 */
export function IconMoonStar(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M16.4 4.4a8 8 0 1 0 3.2 11.2 8.4 8.4 0 0 1-3.2-11.2Z" />
      <path d="M18.4 4.2l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7.7-1.9Z" />
    </svg>
  );
}

/** 공유 — 위로 향한 화살표가 달린 네모 */
export function IconShare(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M12 3v12" />
      <path d="M8 6.6 12 2.9l4 3.7" />
      <path d="M5.5 12.5v6.3A2.2 2.2 0 0 0 7.7 21h8.6a2.2 2.2 0 0 0 2.2-2.2v-6.3" />
    </svg>
  );
}

/** 잠금 — 프리미엄 리포트 표시 */
export function IconLock(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7" />
      <path d="M12 14.5v2.2" />
    </svg>
  );
}

/** 별 반짝 — 프리미엄 배지 */
export function IconGem(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M7 3.5h10l4 5.5-9 11.5L3 9l4-5.5Z" />
      <path d="M3 9h18M9.5 9 12 20.5 14.5 9 12 3.5 9.5 9Z" strokeOpacity="0.55" />
    </svg>
  );
}
