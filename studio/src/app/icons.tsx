/** icons.tsx — 앱 전체가 쓰는 아이콘·로고·장식. */
import type { CSSProperties } from 'react';

const P: Record<string, string> = {
  box: 'M4 8.4 12 4l8 4.4v7.2L12 20l-8-4.4V8.4Z M4 8.4 12 12.8l8-4.4 M12 12.8V20',
  spark: 'M12 3.6 13.7 8.9l5.3 1.7-5.3 1.7L12 17.6l-1.7-5.3L5 10.6l5.3-1.7L12 3.6Z',
  layers: 'M12 4 3.6 8.4 12 12.8l8.4-4.4L12 4Z M3.6 12.4 12 16.8l8.4-4.4 M3.6 16.4 12 20.8l8.4-4.4',
  layers2: 'M12 4 3.6 8 12 12l8.4-4L12 4Z M3.6 11.4 12 15.4l8.4-4 M3.6 14.9 12 18.9l8.4-4',
  cart: 'M3 5h2.3l2.3 9.6h9.8L18.9 8H6.3 M9.2 19.2a1.2 1.2 0 1 0 0-.1 M16.6 19.2a1.2 1.2 0 1 0 0-.1',
  coins:
    'M12 4c4.4 0 8 1.6 8 3.4S16.4 10.8 12 10.8 4 9.2 4 7.4 7.6 4 12 4Z M4 7.4v4.2c0 1.8 3.6 3.4 8 3.4s8-1.6 8-3.4V7.4 M4 11.6v4.2c0 1.8 3.6 3.4 8 3.4s8-1.6 8-3.4v-4.2',
  fb: 'M15 4h-2.4A4.6 4.6 0 0 0 8 8.6V11H6v3h2v6h3v-6h2.6l.4-3H11V8.6c0-.9.5-1.6 1.6-1.6H15V4Z',
  meta: 'M4 15c0-4 2-8 4-8s3 5 4 5 2-5 4-5 4 4 4 8-1.6 5-3 5-2.4-1.4-3.4-4c-1 2.6-2-4-3.6-4',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z M19 12a7 7 0 0 0-.2-1.4l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2.4-1.4L13.6 3H10.4L10 5.3a7 7 0 0 0-2.4 1.4l-2.3-1-2 3.4 2 1.5A7 7 0 0 0 5 12c0 .5.1 1 .2 1.4l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2.4 1.4l.4 2.3h3.2l.4-2.3a7 7 0 0 0 2.4-1.4l2.3 1 2-3.4-2-1.5c.1-.4.2-.9.2-1.4Z',
  bell: 'M18 9a6 6 0 1 0-12 0c0 4.2-1.4 5.6-1.4 5.6h14.8S18 13.2 18 9Z M10.4 18.4a1.9 1.9 0 0 0 3.2 0',
  chevron: 'M6 9.5 12 15.5l6-6',
  chevronRight: 'M9.5 6 15.5 12l-6 6',
  check: 'M4.8 12.6l4.6 4.6L19.2 7.4',
  plus: 'M12 5v14 M5 12h14',
  close: 'M6.5 6.5l11 11 M17.5 6.5l-11 11',
  search: 'M11 4.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4Z M15.6 15.6 20 20',
  play: 'M8 5.6v12.8L18.4 12 8 5.6Z',
  pause: 'M9 5.6v12.8 M15 5.6v12.8',
  upload: 'M12 16.4V4.8 M7.4 9.4 12 4.8l4.6 4.6 M4.8 16.6v2.6h14.4v-2.6',
  download: 'M12 4.6v11.6 M7.4 11.6 12 16.2l4.6-4.6 M4.8 16.8v2.4h14.4v-2.4',
  image: 'M4.6 5.4h14.8v13.2H4.6z M4.6 15.2l4.6-4.6 3.6 3.6 2.6-2.6 4 4',
  sliders: 'M5 7h9 M17 7h2 M5 12h3 M11 12h8 M5 17h9 M17 17h2 M14 5v4 M8 10v4 M14 15v4',
  clock: 'M12 4.6a7.4 7.4 0 1 0 0 14.8 7.4 7.4 0 0 0 0-14.8Z M12 8v4.4l3 1.8',
  users: 'M9 11.4a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8Z M3.4 20c0-3.3 2.5-5.4 5.6-5.4s5.6 2.1 5.6 5.4 M16 5.2a3.2 3.2 0 0 1 0 6 M17.4 14.9c2 .6 3.2 2.3 3.2 5.1',
  mic: 'M12 4.4a2.6 2.6 0 0 1 2.6 2.6v4.6a2.6 2.6 0 0 1-5.2 0V7A2.6 2.6 0 0 1 12 4.4Z M6.6 11.6a5.4 5.4 0 0 0 10.8 0 M12 17v3',
  film: 'M4.6 5.6h14.8v12.8H4.6z M4.6 9.4h14.8 M4.6 14.6h14.8 M9.2 5.6v12.8 M14.8 5.6v12.8',
  wallet: 'M4.6 7.4h13.2a1.6 1.6 0 0 1 1.6 1.6v7.4a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 16.4V9a1.6 1.6 0 0 1 1.6-1.6Z M3 9.4h13.4 M16.4 13h3.4',
  chart: 'M4.6 19.4V4.6 M4.6 19.4h15 M8 16V11 M12 16V7.4 M16 16v-6',
  doc: 'M6.4 4.6h7.2l4 4v10.8H6.4z M13.6 4.6v4h4 M9 13h6 M9 16.4h4',
  instagram: 'M7.6 4.4h8.8a3.2 3.2 0 0 1 3.2 3.2v8.8a3.2 3.2 0 0 1-3.2 3.2H7.6a3.2 3.2 0 0 1-3.2-3.2V7.6a3.2 3.2 0 0 1 3.2-3.2Z M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8Z M17 7.2v.1',
};

export type IconName = keyof typeof P | 'chevron' | 'chevronRight';

export function Icon({
  name,
  size = 18,
  className,
  style,
}: {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg
      className={`ic ${className ?? ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={style}
    >
      <path d={P[name]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ size = 26 }: { size?: number }) {
  return (
    <span className="logo" style={{ width: size, height: size, borderRadius: size * 0.28 }}>
      <svg viewBox="0 0 24 24" width={size * 0.66} height={size * 0.66} aria-hidden="true">
        <path d="M4 12.6 12 5.2l8 7.4" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="12" cy="16.6" r="2.5" fill="#fff" />
      </svg>
    </span>
  );
}

/** 상단 오른쪽 매화 가지 장식 */
export function PlumBranch() {
  return (
    <div className="tb-plum" aria-hidden="true">
    <svg className="plum" viewBox="0 0 240 120">
      <g fill="none" stroke="#8b6b57" strokeWidth="1.5" strokeLinecap="round">
        <path d="M238 14c-26 4-48 12-64 26-14 12-24 30-30 52" />
        <path d="M196 26c-6-9-8-16-8-24" />
        <path d="M168 44c-12-4-20-10-26-18" />
        <path d="M150 66c-14 2-24 0-32-4" />
        <path d="M132 88c-8 0-14-1-20-4" />
      </g>
      <g>
        <circle cx="204" cy="30" r="7" fill="#f2c3ce" />
        <circle cx="204" cy="30" r="3.2" fill="#e59aa9" />
        <circle cx="184" cy="38" r="5.4" fill="#f7d3db" />
        <circle cx="184" cy="38" r="2.4" fill="#eaa9b6" />
        <circle cx="166" cy="54" r="6.4" fill="#f2c3ce" />
        <circle cx="166" cy="54" r="2.8" fill="#e59aa9" />
        <circle cx="150" cy="40" r="4.6" fill="#f7d3db" />
        <circle cx="138" cy="72" r="5.6" fill="#f2c3ce" />
        <circle cx="138" cy="72" r="2.6" fill="#e59aa9" />
        <circle cx="124" cy="52" r="4.2" fill="#f7d3db" />
        <circle cx="118" cy="96" r="5" fill="#f2c3ce" />
        <circle cx="98" cy="72" r="4" fill="#f7d3db" />
      </g>
    </svg>
    </div>
  );
}
