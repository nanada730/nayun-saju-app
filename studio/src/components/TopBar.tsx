/**
 * TopBar.tsx — 상단 바. 화면 이름 · 인물 저장 · 보관함 · 새 인물 · 추천 조합, 그리고 매화 포인트.
 */
import { PlumBranch } from './PlumBranch';

export function TopBar({
  eyebrow,
  title,
  peopleCount,
  savedAt,
  onSave,
  onOpenLibrary,
  onNewPersona,
  onFillRecommended,
  canSave,
}: {
  eyebrow: string;
  title: string;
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
        <span className="topbar__eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {savedAt ? <span className="topbar__saved">{savedAt} 저장됨</span> : null}
      </div>

      <div className="topbar__actions">
        <button type="button" className="btn btn--ghost" onClick={onSave} disabled={!canSave}>
          인물 저장
        </button>
        <button type="button" className="btn btn--ghost" onClick={onOpenLibrary}>
          보관함 {peopleCount}명
        </button>
        <button type="button" className="btn btn--ghost" onClick={onNewPersona}>
          새 인물
        </button>
        <button type="button" className="btn btn--ink" onClick={onFillRecommended}>
          추천 조합 채우기
        </button>
      </div>

      <PlumBranch className="topbar__plum" />
    </header>
  );
}
