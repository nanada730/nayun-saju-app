/**
 * TopBar.tsx — 상단 바. 인물 저장 · 보관함 보기 · 새 인물 · 추천 조합, 그리고 매화 포인트.
 */
import { PlumBranch } from './PlumBranch';

export function TopBar({
  peopleCount,
  savedAt,
  onSave,
  onOpenLibrary,
  onNewPersona,
  onFillRecommended,
  canSave,
}: {
  peopleCount: number;
  savedAt: string | null;
  onSave: () => void;
  onOpenLibrary: () => void;
  onNewPersona: () => void;
  onFillRecommended: () => void;
  canSave: boolean;
}) {
  return (
    <header className="topbar">
      <div className="topbar__title">
        <span className="topbar__eyebrow">HAEMURI STUDIO</span>
        <h1>AI 컨셉 빌더</h1>
        {savedAt ? <span className="topbar__saved">{savedAt} 저장됨</span> : null}
      </div>

      <div className="topbar__actions">
        <button type="button" className="btn btn--ghost" onClick={onSave} disabled={!canSave}>
          인물 저장
        </button>
        <button type="button" className="btn btn--ghost" onClick={onOpenLibrary}>
          보관함 {peopleCount}명 보기
        </button>
        <button type="button" className="btn btn--ghost" onClick={onNewPersona}>
          새 인물 만들기
        </button>
        <button type="button" className="btn btn--ink" onClick={onFillRecommended}>
          추천 조합으로 채우기
        </button>
      </div>

      <PlumBranch className="topbar__plum" />
    </header>
  );
}
