/**
 * PersonLibrary.tsx — 「인물 보관함」. localStorage에 남은 인물을 불러오기·복제·삭제합니다.
 */
import { avatarById, talkById } from '../lib/styles';
import type { Persona } from '../lib/types';

function when(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PersonLibrary({
  people,
  onLoad,
  onDuplicate,
  onDelete,
  onCreate,
}: {
  people: Persona[];
  onLoad: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onCreate: () => void;
}) {
  return (
    <div className="library">
      <div className="library__head">
        <div>
          <h2>인물 보관함</h2>
          <p>{people.length}명 저장됨 · 이 기기의 브라우저 저장소에만 남습니다.</p>
        </div>
        <button type="button" className="btn btn--ink" onClick={onCreate}>
          새 인물 만들기
        </button>
      </div>

      {people.length === 0 ? (
        <div className="library__empty">
          <p>아직 저장한 인물이 없어요.</p>
          <p className="hint">
            ‘AI 컨셉 만들기’에서 이름과 사진을 고른 뒤 상단 ‘인물 저장’을 누르면 여기에 쌓입니다.
          </p>
        </div>
      ) : (
        <ul className="people">
          {people.map((persona) => {
            const avatar = avatarById(persona.avatarId);
            return (
              <li key={persona.id} className="person">
                <span
                  className="person__thumb"
                  style={{
                    background: `linear-gradient(140deg, ${persona.palette.main}, ${persona.palette.sub})`,
                  }}
                >
                  {persona.uploadDataUrl ? (
                    <img src={persona.uploadDataUrl} alt="" />
                  ) : avatar ? (
                    <img
                      src={avatar.profileSrc ?? avatar.src}
                      alt=""
                      onError={(event) => {
                        event.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : null}
                  <em>{persona.palette.point}</em>
                </span>
                <span className="person__body">
                  <strong>{persona.nickname || '이름 없음'}</strong>
                  {avatar?.featured ? <span className="person__pick">대표 캐릭터 · 5표정</span> : null}
                  <span className="person__concept">{persona.conceptTitle || '컨셉 미선택'}</span>
                  <span className="person__meta">
                    {talkById(persona.talkId).label} · {persona.palette.name} · {when(persona.updatedAt)}
                  </span>
                </span>
                <span className="person__actions">
                  <button type="button" className="btn btn--line" onClick={() => onLoad(persona.id)}>
                    불러오기
                  </button>
                  <button type="button" className="btn btn--ghost" onClick={() => onDuplicate(persona.id)}>
                    복제
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={() => {
                      if (window.confirm(`‘${persona.nickname || '이름 없음'}’을(를) 보관함에서 지울까요?`)) {
                        onDelete(persona.id);
                      }
                    }}
                  >
                    삭제
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
