/**
 * Sidebar.tsx — 좌측 4개 메뉴. (AI 컨셉 만들기 · 인물 보관함 · 사주 콘텐츠 스튜디오 · 계정·AI 설정)
 */
export type ViewKey = 'concept' | 'library' | 'studio' | 'settings';

const ITEMS: { key: ViewKey; label: string; hint: string; mark: string }[] = [
  { key: 'concept', label: 'AI 컨셉 만들기', hint: '컨셉 → 인물 → 영상', mark: '✦' },
  { key: 'library', label: '인물 보관함', hint: '저장·불러오기·복제', mark: '❑' },
  { key: 'studio', label: '사주 콘텐츠 스튜디오', hint: '5대 카테고리 · 20주제', mark: '◈' },
  { key: 'settings', label: '계정 · AI 설정', hint: '내 키로 AI 붙이기', mark: '⚙' },
];

export function Sidebar({
  view,
  onView,
  peopleCount,
  aiReady,
}: {
  view: ViewKey;
  onView: (key: ViewKey) => void;
  peopleCount: number;
  aiReady: boolean;
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__seal">解</span>
        <div>
          <strong>해무리</strong>
          <span>콘텐츠 스튜디오</span>
        </div>
      </div>

      <nav className="sidebar__nav" aria-label="스튜디오 메뉴">
        {ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`navitem${view === item.key ? ' is-active' : ''}`}
            onClick={() => onView(item.key)}
            aria-current={view === item.key ? 'page' : undefined}
          >
            <span className="navitem__mark" aria-hidden="true">
              {item.mark}
            </span>
            <span className="navitem__text">
              <span className="navitem__label">
                {item.label}
                {item.key === 'library' && peopleCount > 0 ? (
                  <em className="navitem__count">{peopleCount}</em>
                ) : null}
              </span>
              <span className="navitem__hint">{item.hint}</span>
            </span>
            {item.key === 'settings' ? (
              <span className={`dot${aiReady ? ' is-on' : ''}`} title={aiReady ? 'AI 키 설정됨' : 'AI 키 없음 · 로컬 모드'} />
            ) : null}
          </button>
        ))}
      </nav>

      <div className="sidebar__note">
        <p>영상은 이 브라우저에서 만들어집니다. 인물 보관함은 이 기기의 저장소에만 남습니다.</p>
        <span className="sidebar__version">해무리 스튜디오 v2.0</span>
      </div>
    </aside>
  );
}
