/** Maker.tsx — 상품조합생성기 · 사연 비교 검수 */
import { useMemo, useState } from 'react';
import { CONCEPTS, categoryLabel, type Concept } from '../data/concepts';
import { Icon } from '../icons';

/* ── 상품조합생성기 ───────────────────────────────────── */
export function ComboMaker() {
  const [picked, setPicked] = useState<string[]>(['love-01', 'farewell-02', 'money-02']);
  const [saved, setSaved] = useState<string[]>([]);

  const toggle = (id: string) =>
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 3 ? prev : [...prev, id],
    );

  const chosen = picked.map((id) => CONCEPTS.find((c) => c.id === id)).filter(Boolean) as Concept[];
  const comboName = useMemo(() => {
    if (chosen.length === 0) return '아직 고른 콘셉트가 없습니다';
    const first = chosen[0].title.split(' ')[0];
    const last = chosen[chosen.length - 1].title.split(' ')[0];
    return chosen.length === 1 ? `${first} 단품` : `${first} → ${last} 3주 코스`;
  }, [chosen]);

  return (
    <div className="main-inner">
      <div className="page-head">
        <h2>상품조합생성기</h2>
        <p>콘셉트를 2~3개 묶으면 한 번에 파는 코스 상품이 됩니다.</p>
      </div>

      <section className="card card-pad">
        <div className="row" style={{ marginBottom: 10 }}>
          <b style={{ fontSize: 13.5 }}>콘셉트 고르기</b>
          <span className="muted tiny">최대 3개</span>
          <span className="spacer" />
          <span className="badge hold">고른 콘셉트 {picked.length}/3</span>
        </div>
        <div className="cgrid">
          {CONCEPTS.slice(0, 10).map((c) => (
            <button
              key={c.id}
              className={`ccard ${picked.includes(c.id) ? 'on' : ''}`}
              onClick={() => toggle(c.id)}
            >
              <span className="cat">{categoryLabel(c.cat)}</span>
              <h4>{c.title}</h4>
              <p>{c.covers.join(' · ')}</p>
              {picked.includes(c.id) && <span className="pill-on">조합에 포함</span>}
            </button>
          ))}
        </div>
      </section>

      <section className="card card-pad">
        <div className="row">
          <b style={{ fontSize: 13.5 }}>조합 결과</b>
          <span className="spacer" />
          <button
            className="btn btn-dark"
            disabled={picked.length < 2}
            onClick={() => setSaved((s) => (s.includes(comboName) ? s : [...s, comboName]))}
          >
            <Icon name="plus" size={14} />
            조합 저장
          </button>
        </div>
        <div className="line-item" style={{ marginTop: 6 }}>
          <span className="thumb-sm" style={{ background: '#eef2e7' }} />
          <div className="grow">
            <b>{comboName}</b>
            <span>
              {chosen.map((c) => c.title).join(' + ') || '콘셉트를 2개 이상 골라 주세요'}
            </span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <b>{chosen.length ? `${(12900 * chosen.length - 4000).toLocaleString('ko-KR')}원` : '—'}</b>
            <span>묶음 할인 4,000원</span>
          </div>
        </div>
        <div className="row" style={{ marginTop: 10 }}>
          <span className="chip ghost">릴스 {chosen.length}편</span>
          <span className="chip ghost">리포트 {chosen.length}종</span>
          <span className="chip ghost">자막 대본 포함</span>
        </div>
        {saved.length > 0 && (
          <div className="note-banner" style={{ marginTop: 12 }}>
            <Icon name="check" size={15} />
            <span>저장된 조합 {saved.length}개 · {saved.join(' / ')}</span>
          </div>
        )}
      </section>
    </div>
  );
}

/* ── 사연 비교 검수 ───────────────────────────────────── */
type Story = {
  id: string;
  who: string;
  title: string;
  body: string;
  state: '검수 전' | '통과' | '중복 의심' | '민감 표현';
  similar: string;
  note: string;
};

/** 아직 받은 사연이 없습니다. 아래 입력창에 붙여넣은 사연만 이 브라우저에 임시로 쌓입니다. */
const STORIES: Story[] = [];

export function ScriptReview() {
  const [stories, setStories] = useState<Story[]>(STORIES);
  const [sel, setSel] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [verdict, setVerdict] = useState<Record<string, string>>({});
  const story = stories.find((s) => s.id === sel) ?? null;

  const badge = (s: Story['state']) =>
    s === '통과' ? 'ok' : s === '중복 의심' ? 'wait' : s === '민감 표현' ? 'new' : 'hold';

  const add = () => {
    const body = draft.trim();
    if (!body) return;
    const firstLine = body.split('\n')[0].trim();
    const next: Story = {
      id: `s-${stories.length + 1}`,
      who: '직접 입력',
      title: firstLine.length > 30 ? `${firstLine.slice(0, 30)}…` : firstLine,
      body,
      state: '검수 전',
      similar: '—',
      note: '직접 붙여넣은 사연입니다. 기존 사연과 겹치는 부분, 민감한 표현은 직접 확인해 주세요.',
    };
    setStories((prev) => [...prev, next]);
    setSel(next.id);
    setDraft('');
  };

  return (
    <div className="main-inner">
      <div className="page-head">
        <h2>사연 비교 검수</h2>
        <p>받은 사연이 기존 콘텐츠와 겹치는지, 민감한 표현이 있는지 먼저 확인합니다.</p>
      </div>

      <div className="two-col">
        <section className="card card-pad">
          <div className="row" style={{ marginBottom: 8 }}>
            <b style={{ fontSize: 13.5 }}>검수 대기</b>
            <span className="muted tiny">{stories.length}건</span>
            <span className="spacer" />
            {story && (
              <button className="btn" onClick={() => setSel(null)}>
                선택 해제
              </button>
            )}
          </div>
          {stories.length === 0 ? (
            <div className="empty-block">
              <p style={{ margin: 0, fontWeight: 600, color: '#6d6a61' }}>아직 받은 사연이 없어요.</p>
              <p style={{ margin: '6px 0 0' }}>
                사연이 들어오면 여기에 쌓입니다. 아래에 붙여넣어 직접 확인해 볼 수도 있어요.
              </p>
            </div>
          ) : (
            <div className="list-lines">
              {stories.map((s) => (
                <button
                  key={s.id}
                  className="line-item"
                  style={{ background: s.id === sel ? '#faf9f4' : undefined, borderRadius: 8, padding: '10px 8px' }}
                  onClick={() => setSel(s.id)}
                >
                  <div className="grow">
                    <b>{s.title}</b>
                    <span>
                      {s.id} · {s.who}
                    </span>
                  </div>
                  <span className={`badge ${badge(s.state)}`}>{s.state}</span>
                </button>
              ))}
            </div>
          )}

          <div className="field" style={{ marginTop: 14 }}>
            <span className="label">사연 붙여넣기</span>
            <textarea
              className="input"
              rows={4}
              style={{ height: 'auto', resize: 'vertical', lineHeight: 1.6 }}
              placeholder="받은 사연을 붙여넣어 검수 대기열에 추가합니다. (이 브라우저에만 저장)"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn btn-dark" disabled={!draft.trim()} onClick={add}>
                <Icon name="plus" size={14} />
                대기열에 추가
              </button>
            </div>
          </div>
        </section>

        <section className="card card-pad">
          <div className="row" style={{ marginBottom: 8 }}>
            <b style={{ fontSize: 13.5 }}>검수 결과</b>
            <span className="spacer" />
            {story && <span className={`badge ${badge(story.state)}`}>{story.state}</span>}
          </div>
          {story ? (
            <>
              <p style={{ fontSize: 12.5, lineHeight: 1.65, color: '#3e3c36' }}>{story.body}</p>
              <div className="field" style={{ marginTop: 12 }}>
                <span className="label">비슷한 사연</span>
                <div className="input" style={{ height: 'auto', padding: '9px 11px', fontSize: 12 }}>
                  {story.similar}
                </div>
              </div>
              <div className="note-banner" style={{ marginTop: 10 }}>
                <Icon name={story.state === '통과' ? 'check' : 'sliders'} size={15} />
                <span>{story.note}</span>
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                <button
                  className="btn btn-sage"
                  onClick={() => setVerdict((v) => ({ ...v, [story.id]: '통과 처리' }))}
                >
                  <Icon name="check" size={14} />
                  통과 처리
                </button>
                <button
                  className="btn"
                  onClick={() => setVerdict((v) => ({ ...v, [story.id]: '사연 수정 요청' }))}
                >
                  사연 수정 요청
                </button>
                {verdict[story.id] && <span className="help ok">{verdict[story.id]} 완료</span>}
              </div>
            </>
          ) : (
            <div className="empty-block">사연을 고르면 검수 결과가 여기에 표시됩니다.</div>
          )}
        </section>
      </div>
    </div>
  );
}
