/**
 * SituationPicker.tsx — 01 상황: 지금 어떤 상황인지 고르거나 직접 적습니다.
 *
 * 자유 입력("요즘 재회하고 싶은데 연락을 못 하겠어요")을 쓰면
 * 사전 기반으로 가장 가까운 상황 3개를 추천합니다. (서버 호출 없음)
 */
import { useMemo, useState } from 'react';
import { useStore } from '../store';
import {
  ASKS,
  GROUPS,
  countByGroup,
  situationsOf,
  type GroupId,
  type Situation,
} from '../data/situations';
import { matchSituations } from '../lib/situationEngine';
import { Icon } from '../icons';

export function SituationPicker() {
  const { p, set, pickSituation, situation } = useStore();
  const [group, setGroup] = useState<GroupId | 'all'>('all');
  const [query, setQuery] = useState('');
  const [free, setFree] = useState('');
  const [showAll, setShowAll] = useState(false);

  const list = useMemo(() => situationsOf(group, query), [group, query]);
  const shown = showAll ? list : list.slice(0, 9);
  const matches = useMemo(() => matchSituations(free), [free]);
  const asks = situation ? (ASKS[situation.group] ?? []) : [];

  return (
    <div className="step-block">
      <div className="step-title">
        <Icon name="spark" size={14} />
        <b>01 · 지금 어떤 상황인가요?</b>
        <span className="count">· {countByGroup('all')}개 상황</span>
      </div>
      <p className="step-desc">
        상황을 고르면 후킹 제목·6컷 대본·자막·카드 5장·목소리 톤이 한 번에 만들어집니다. 목록에 없는 상황이면
        아래에 그대로 적어 주세요.
      </p>

      <div className="freebox">
        <div className="freebox-head">
          <Icon name="doc" size={14} />
          <b>상황을 그대로 적기</b>
          <span className="tiny muted">예) 요즘 재회하고 싶은데 연락을 못 하겠어요</span>
        </div>
        <textarea
          className="textarea"
          value={free}
          placeholder="지금 어떤 상황인지, 어떤 고민인지 편하게 적어 주세요."
          onChange={(e) => setFree(e.target.value)}
        />
        {matches.length > 0 && (
          <div className="match-row">
            <span className="tiny muted">가까운 상황</span>
            {matches.map((m) => {
              const s = situationsOf('all').find((x) => x.id === m.situationId);
              if (!s) return null;
              return (
                <button key={m.situationId} className="match" onClick={() => pickSituation(m.situationId)}>
                  <b>{s.label}</b>
                  <span>{m.why || s.signal}</span>
                </button>
              );
            })}
          </div>
        )}
        {free.trim().length >= 2 && matches.length === 0 && (
          <span className="help">
            딱 맞는 상황을 못 찾았어요. 아래에서 가장 가까운 것을 골라 주세요.
          </span>
        )}
      </div>

      <div className="chips">
        <button className={`chip ${group === 'all' ? 'on' : ''}`} onClick={() => setGroup('all')}>
          전체 · {countByGroup('all')}
        </button>
        {GROUPS.map((g) => (
          <button
            key={g.id}
            className={`chip ${group === g.id ? 'on' : ''}`}
            onClick={() => setGroup(g.id)}
            title={g.note}
          >
            {g.label} · {countByGroup(g.id)}
          </button>
        ))}
      </div>

      <div className="search-box">
        <Icon name="search" size={15} />
        <input
          className="input"
          placeholder="상황·고민 검색   예) 재회, 이직, 시댁, 월급"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {list.length === 0 ? (
        <div className="empty-block">「{query}」에 맞는 상황이 없습니다. 다른 단어로 찾아보거나 직접 적어 주세요.</div>
      ) : (
        <div className="sgrid">
          {shown.map((s) => (
            <SituationCard key={s.id} s={s} on={situation?.id === s.id} onPick={() => pickSituation(s.id)} />
          ))}
        </div>
      )}

      {list.length > 9 && (
        <button className="btn more" onClick={() => setShowAll((v) => !v)}>
          {showAll ? '접기' : `${list.length - 9}개 더 보기`}
          <Icon name="chevron" size={13} style={{ transform: showAll ? 'rotate(180deg)' : 'none' }} />
        </button>
      )}

      {situation && asks.length > 0 && (
        <div className="ask-box">
          <div className="ask-head">
            <b>상황 질문</b>
            <span className="tiny muted">
              고른 답은 말투와 첫 컷만 맞춥니다 · 여덟 글자 계산은 바뀌지 않아요
            </span>
          </div>
          {asks.map((q) => (
            <div key={q.id} className="ask-line">
              <span className="label">{q.q}</span>
              <div className="chips">
                {q.options.map((o) => {
                  const on = p.asks[q.id] === o.label;
                  return (
                    <button
                      key={o.label}
                      className={`chip small ${on ? 'on' : ''}`}
                      onClick={() => {
                        const next = { ...p.asks };
                        if (on) delete next[q.id];
                        else next[q.id] = o.label;
                        set({ asks: next, lines: null });
                      }}
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SituationCard({ s, on, onPick }: { s: Situation; on: boolean; onPick: () => void }) {
  return (
    <button className={`scard ${on ? 'on' : ''}`} onClick={onPick}>
      <span className="sc-top">
        <span className="sc-group">{GROUPS.find((g) => g.id === s.group)?.label}</span>
        {s.badge && <span className={`sc-badge ${s.badge}`}>{s.badge}</span>}
      </span>
      <b className="sc-label">{s.label}</b>
      <span className="sc-target">{s.target}</span>
      <span className="sc-worry">{s.worry}</span>
      <span className="sc-signal">
        <Icon name="chart" size={11} /> {s.signal}
      </span>
      <span className="sc-hook">“{s.hooks[0]}”</span>
      {on && <span className="pill-on">선택됨</span>}
    </button>
  );
}
