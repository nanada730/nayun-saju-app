/**
 * Sidebar.tsx — 좌측 메뉴.
 * 🔥 터진 영상 복제기 · 🎬 릴스 편집기 · ⚡ 딸각! 원클릭 · ✦ AI 컨셉 · ◈ 바이럴 뱅크 · ❑ 인물 보관함 · ↗ 업로드
 */
export type ViewKey = 'cloner' | 'reel' | 'oneclick' | 'concept' | 'viral' | 'library' | 'publish' | 'settings';

const ITEMS: { key: ViewKey; label: string; hint: string; mark: string; badge?: 'people' | 'cases'; hot?: boolean }[] = [
  { key: 'cloner', label: '터진 영상 복제기', hint: 'URL → 대사 → 내 캐릭터', mark: '🔥', hot: true },
  { key: 'reel', label: '릴스 편집기', hint: '토킹 캐릭터 · 자막 드래그', mark: '🎬' },
  { key: 'oneclick', label: '딸각! 원클릭 스튜디오', hint: '한 번에 영상·카드·글', mark: '⚡' },
  { key: 'concept', label: 'AI 컨셉 만들기', hint: '6단계 캐릭터 빌더', mark: '✦' },
  { key: 'viral', label: '바이럴 사례 뱅크', hint: '검증된 후킹 17개', mark: '◈', badge: 'cases' },
  { key: 'library', label: '인물 보관함', hint: '저장·불러오기·복제', mark: '❑', badge: 'people' },
  { key: 'publish', label: '자동 업로드 연동', hint: '유튜브·인스타·스레드', mark: '↗' },
];

export function Sidebar({
  view,
  onView,
  peopleCount,
  aiReady,
  caseCount,
  connectedCount,
}: {
  view: ViewKey;
  onView: (key: ViewKey) => void;
  peopleCount: number;
  aiReady: boolean;
  caseCount: number;
  connectedCount: number;
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__seal">解</span>
        <div>
          <strong>해무리</strong>
          <span>AI 사주 자동화 스튜디오</span>
        </div>
      </div>

      <nav className="sidebar__nav" aria-label="스튜디오 메뉴">
        {ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`navitem${view === item.key ? ' is-active' : ''}${item.hot ? ' is-hot' : ''}`}
            onClick={() => onView(item.key)}
            aria-current={view === item.key ? 'page' : undefined}
          >
            <span className="navitem__mark" aria-hidden="true">
              {item.mark}
            </span>
            <span className="navitem__text">
              <span className="navitem__label">
                {item.label}
                {item.badge === 'people' && peopleCount > 0 ? <em className="navitem__count">{peopleCount}</em> : null}
                {item.badge === 'cases' ? <em className="navitem__count">{caseCount}</em> : null}
              </span>
              <span className="navitem__hint">{item.hint}</span>
            </span>
            {item.key === 'publish' ? (
              <span className={`dot${connectedCount > 0 ? ' is-on' : ''}`} title={connectedCount > 0 ? `${connectedCount}개 채널 연결됨` : '연결된 채널 없음'} />
            ) : null}
          </button>
        ))}
      </nav>

      <button
        type="button"
        className={`sidebar__settings${view === 'settings' ? ' is-active' : ''}`}
        onClick={() => onView('settings')}
      >
        <span aria-hidden="true">⚙</span> 계정 · AI 설정
        <i className={`dot${aiReady ? ' is-on' : ''}`} />
      </button>

      <div className="sidebar__note">
        <p>영상·카드·글은 이 브라우저에서 만들어집니다. 인물과 연동 정보는 이 기기의 저장소에만 남습니다.</p>
        <span className="sidebar__version">해무리 스튜디오 v3.1</span>
      </div>
    </aside>
  );
}
