/**
 * PlumBranch.tsx — 상단 바 우측의 매화 포인트.
 * 이미지 없이 SVG로 그려 어떤 해상도에서도 또렷합니다.
 */
export function PlumBranch({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 260 200"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" opacity="0.55">
        <path d="M258 6 C 214 30, 186 52, 150 74" />
        <path d="M186 52 C 176 82, 158 100, 132 114" />
        <path d="M150 74 C 138 104, 112 124, 84 132" />
        <path d="M112 20 C 108 46, 96 62, 78 72" />
        <path d="M198 96 C 214 110, 232 118, 250 120" />
      </g>
      <g fill="currentColor" opacity="0.42">
        {[
          [250, 120, 7],
          [214, 118, 6],
          [186, 52, 8],
          [150, 74, 9],
          [132, 116, 7],
          [84, 132, 8],
          [78, 72, 6],
          [112, 20, 7],
          [63, 108, 5],
        ].map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} />
        ))}
      </g>
      <g fill="currentColor" opacity="0.9">
        {[
          [150, 74, 4.4],
          [84, 132, 3.6],
          [186, 52, 3.4],
          [132, 116, 3],
        ].map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} />
        ))}
      </g>
    </svg>
  );
}
