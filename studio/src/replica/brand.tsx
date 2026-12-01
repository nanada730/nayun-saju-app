/**
 * brand.tsx — 녹화본에 나온 로고·아이콘을 SVG로 옮긴 것.
 */
import { BRAND } from './config';

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="rp-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F7E3A6" />
          <stop offset="45%" stopColor="#E2BE79" />
          <stop offset="100%" stopColor="#B2822F" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="15" fill="none" stroke="url(#rp-gold)" strokeWidth="2" />
      <path
        d="M7 19.5c3-2.6 5.5-2.6 8 0s5 2.6 10-1"
        fill="none"
        stroke="url(#rp-gold)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="16" cy="11.6" r="2.4" fill="url(#rp-gold)" />
    </svg>
  );
}

export function SchoolLogo({ size = 30 }: { size?: number }) {
  return (
    <span className="rp-logo">
      <LogoMark size={size} />
      <span className="rp-logo-text">
        <b>{BRAND.logoTop}</b>
        <i>{BRAND.logoBottom}</i>
      </span>
    </span>
  );
}

export function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
      <path
        d="M12 3a5.5 5.5 0 0 0-5.5 5.5v3.2L5 15.2h14l-1.5-3.5V8.5A5.5 5.5 0 0 0 12 3Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M10 18a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function HomeGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
      <path
        d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-8Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BookIcon() {
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">
      <defs>
        <linearGradient id="rp-book" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE9A8" />
          <stop offset="50%" stopColor="#E8B44E" />
          <stop offset="100%" stopColor="#9C6A18" />
        </linearGradient>
      </defs>
      <rect x="8" y="6" width="30" height="36" rx="4" fill="url(#rp-book)" />
      <rect x="8" y="6" width="7" height="36" rx="3" fill="#B9822C" />
      <path d="M19 32l6-6 4 3 6-9" fill="none" stroke="#5A3B0C" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="35" cy="20" r="2.6" fill="#5A3B0C" />
    </svg>
  );
}

export function StackIcon() {
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">
      <defs>
        <linearGradient id="rp-stack" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFEFC0" />
          <stop offset="50%" stopColor="#E6B34B" />
          <stop offset="100%" stopColor="#9A6715" />
        </linearGradient>
      </defs>
      <rect x="16" y="4" width="26" height="30" rx="4" fill="url(#rp-stack)" opacity="0.75" />
      <rect x="11" y="9" width="26" height="30" rx="4" fill="url(#rp-stack)" opacity="0.88" />
      <rect x="6" y="14" width="26" height="30" rx="4" fill="url(#rp-stack)" />
      <g stroke="#5A3B0C" strokeWidth="2.2" strokeLinecap="round">
        <path d="M11 22h16M11 28h16M11 34h16" />
      </g>
    </svg>
  );
}

export function TalismanIcon() {
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true">
      <defs>
        <linearGradient id="rp-tal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE9A8" />
          <stop offset="55%" stopColor="#DFA93F" />
          <stop offset="100%" stopColor="#8F5D12" />
        </linearGradient>
      </defs>
      <rect x="7" y="6" width="34" height="36" rx="5" fill="url(#rp-tal)" />
      <rect x="11" y="10" width="26" height="28" rx="3" fill="none" stroke="#7A4E0E" strokeWidth="1.4" opacity="0.7" />
      <circle cx="24" cy="20" r="6" fill="none" stroke="#5A3B0C" strokeWidth="2" />
      <path d="M24 14a6 6 0 0 1 0 12" fill="#5A3B0C" opacity="0.85" />
      <text x="24" y="35" textAnchor="middle" fontSize="8" fill="#5A3B0C" fontWeight="700">
        年月日時
      </text>
    </svg>
  );
}
