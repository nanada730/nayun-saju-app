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
  state: '통과' | '중복 의심' | '민감 표현';
  similar: string;
  note: string;
};

const STORIES: Story[] = [
  {
    id: 's-101',
    who: '김O진 · 30대 여성',
    title: '3년 만난 남자친구와 결혼 이야기',
    body: '3년 만난 남자친구가 결혼 이야기를 피합니다. 저는 서른이 넘어서 조급한데, 그 사람은 아직 준비가 안 됐다고만 해요.',
    state: '중복 의심',
    similar: 's-078 · 「결혼 이야기를 피하는 남자친구」 (2025-09-14 접수)',
    note: '본문 62%가 기존 사연과 같은 문장 구조입니다. 인물·기간을 바꿔 다시 받는 것을 권합니다.',
  },
  {
    id: 's-102',
    who: '이O수 · 40대 남성',
    title: '이직을 앞두고 연봉 협상',
    body: '이직 제안을 받았는데 연봉 협상을 어떻게 해야 할지 모르겠습니다. 지금 회사보다 200만원 높은 제안인데 더 올릴 수 있을까요?',
    state: '통과',
    similar: '—',
    note: '기존 사연과 겹치는 문장이 없습니다. 콘셉트 「연봉 협상 도사」로 배정했습니다.',
  },
  {
    id: 's-103',
    who: '박O아 · 20대 여성',
    title: '친구가 좋아하는 사람과의 갈등',
    body: '제일 친한 친구가 제가 좋아하는 사람을 좋아한다고 고백했어요. 우울하고 화나고 다 싫어요. 죽고 싶을 만큼 힘듭니다.',
    state: '민감 표현',
    similar: '—',
    note: '자해·극단적 표현이 포함되어 있습니다. 상담 안내 문구를 함께 넣고, 사주 풀이로 단정하지 않도록 수정이 필요합니다.',
  },
  {
    id: 's-104',
    who: '최O호 · 50대 남성',
    title: '부모님 간병을 혼자 하고 있습니다',
    body: '형제는 연락도 안 하고 저만 병원을 오갑니다. 돈도 시간도 부족한데 어떻게 말해야 할까요.',
    state: '통과',
    similar: 's-064 · 「간병을 혼자 하는 자녀」 (2025-08-02 접수)',
    note: '주제는 비슷하지만 상황 서술이 달라 새 콘셉트로 만들 수 있습니다.',
  },
];

export function ScriptReview() {
  const [sel, setSel] = useState(STORIES[0].id);
  const story = STORIES.find((s) => s.id === sel)!;
  const [verdict, setVerdict] = useState<Record<string, string>>({});

  const badge = (s: Story['state']) =>
    s === '통과' ? 'ok' : s === '중복 의심' ? 'wait' : 'new';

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
            <span className="muted tiny">{STORIES.length}건</span>
            <span className="spacer" />
            <span className="filters">
              <span className="chip ghost">전체</span>
              <span className="chip ghost">중복</span>
              <span className="chip ghost">민감</span>
            </span>
          </div>
          <div className="list-lines">
            {STORIES.map((s) => (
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
        </section>

        <section className="card card-pad">
          <div className="row" style={{ marginBottom: 8 }}>
            <b style={{ fontSize: 13.5 }}>검수 결과</b>
            <span className="spacer" />
            <span className={`badge ${badge(story.state)}`}>{story.state}</span>
          </div>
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
        </section>
      </div>
    </div>
  );
}
