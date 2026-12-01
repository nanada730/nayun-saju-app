/** PersonFigure.tsx — 인물 사진을 만들기 전, 미리보기에 서는 납작한 인물 그림. */
export function PersonFigure({
  gender,
  outfit,
  hair = '#2a2521',
}: {
  gender: '여성' | '남성';
  outfit: string;
  hair?: string;
}) {
  const skin = '#efc7a6';
  const skinShade = '#e3b490';
  return (
    <svg className="pv-svg" viewBox="0 0 200 260" aria-hidden="true">
      {/* 몸 */}
      <path
        d="M100 148c-30 0-52 18-56 46l-4 66h120l-4-66c-4-28-26-46-56-46Z"
        fill={outfit}
      />
      {/* 깃 */}
      <path d="M88 146l12 22 12-22-12-6-12 6Z" fill="#f7f1e4" />
      <path d="M100 168l-16-22 4-2 12 18 12-18 4 2-16 22Z" fill="#ffffff" opacity="0.9" />
      {/* 접은 손 */}
      <path d="M86 232c6-8 22-8 28 0-4 6-24 6-28 0Z" fill={skin} />
      <path d="M84 228c8-6 24-6 32 0" fill="none" stroke={skinShade} strokeWidth="2" strokeLinecap="round" />
      {/* 목 */}
      <path d="M92 128h16v20l-8 8-8-8v-20Z" fill={skinShade} />
      {/* 얼굴 */}
      <ellipse cx="100" cy="100" rx="30" ry="34" fill={skin} />
      {/* 머리 */}
      {gender === '여성' ? (
        <>
          <path
            d="M100 58c-22 0-34 14-35 32-1 12 1 22 3 30l7-2c-2-14-1-26 2-32 8 8 18 12 23 12s15-4 23-12c3 6 4 18 2 32l7 2c2-8 4-18 3-30-1-18-13-32-35-32Z"
            fill={hair}
          />
          <path d="M66 104c-4 16-3 30 2 40l6-2c-4-10-5-24-3-38Z" fill={hair} />
          <path d="M134 104c4 16 3 30-2 40l-6-2c4-10 5-24 3-38Z" fill={hair} />
        </>
      ) : (
        <path
          d="M100 60c-20 0-32 12-33 28 0 6 0 12 2 18l6-1c-1-8-1-16 1-22 7 7 16 11 24 11s17-4 24-11c2 6 2 14 1 22l6 1c2-6 2-12 2-18-1-16-13-28-33-28Z"
          fill={hair}
        />
      )}
      {/* 눈·코·입 */}
      <circle cx="90" cy="100" r="2.4" fill="#2b2420" />
      <circle cx="110" cy="100" r="2.4" fill="#2b2420" />
      <path d="M100 104v7" fill="none" stroke={skinShade} strokeWidth="2" strokeLinecap="round" />
      <path d="M94 118c4 3 8 3 12 0" fill="none" stroke="#b8715f" strokeWidth="2.2" strokeLinecap="round" />
      {/* 귀걸이 */}
      {gender === '여성' && (
        <>
          <circle cx="70" cy="106" r="2.2" fill="#c9a15e" />
          <circle cx="130" cy="106" r="2.2" fill="#c9a15e" />
        </>
      )}
    </svg>
  );
}
