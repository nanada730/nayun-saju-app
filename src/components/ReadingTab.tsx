import { useEffect, useRef, useState } from 'react';
import type { ChartResult } from '../lib/engine';
import { buildNarratives } from '../lib/engine';
import { luckTimeline, nextLuckDday, oneLineConclusion, yearFortune } from '../lib/forecast';
import { ELEMENT_META } from '../lib/data';
import { SAL_READING } from '../lib/readings';
import { josa } from '../lib/text';

const GROUP_META: Record<string, { hanja: string; note: string }> = {
  비겁: { hanja: '比劫', note: '나·동료의 힘' },
  식상: { hanja: '食傷', note: '표현·창작의 힘' },
  재성: { hanja: '財星', note: '현실·재물의 힘' },
  관성: { hanja: '官星', note: '책임·질서의 힘' },
  인성: { hanja: '印星', note: '배움·보호의 힘' },
};

export function ReadingTab({ chart }: { chart: ChartResult }) {
  const [why, setWhy] = useState(false);
  const timelineRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = timelineRef.current;
    const current = box?.querySelector('.tl-item.current') as HTMLElement | null;
    if (box && current) {
      box.scrollLeft = Math.max(0, current.offsetLeft - 14);
    }
  }, [chart]);
  const { personality, work, relation } = buildNarratives(chart);
  const conclusion = oneLineConclusion(chart);
  const dday = nextLuckDday(chart);
  const timeline = luckTimeline(chart);
  const year = yearFortune(chart);
  const totalGroups = Object.values(chart.groupCounts).reduce((a, b) => a + b, 0) || 1;
  const sals = Array.from(new Set(chart.pillars.flatMap((p) => p.sals)));
  const dmMeta = ELEMENT_META[chart.dayMasterElement];

  return (
    <div className="fade-in">
      <div className="card" style={{ marginTop: 10 }}>
        <div className="eyebrow">한 줄 결론</div>
        <h3 className="conclusion-title">{conclusion}</h3>
        <button className="why-toggle" aria-expanded={why} onClick={() => setWhy((v) => !v)}>
          {why ? '왜? (근거 접기)' : '왜? (근거 보기)'}
        </button>
        {why && (
          <div className="why-body">
            <ul>
              {personality.evidence.map((e) => <li key={e}>{e}</li>)}
              {work.evidence.map((e) => <li key={e}>{e}</li>)}
            </ul>
            <p className="tiny">
              일간의 결(DAY_MASTER)과 십성 분포(GROUP_READING)를 규칙표로 대조해 한 문장으로 묶었습니다.
              같은 명식이면 언제나 같은 문장이 나옵니다.
            </p>
          </div>
        )}
        <div className="chip-row" style={{ marginTop: 10 }}>
          <span className="chip gold" style={{ background: dmMeta.soft, color: dmMeta.ink, borderColor: `${dmMeta.color}44` }}>
            일간 {chart.dayMaster} · {dmMeta.keyword.join(' / ')}
          </span>
          {chart.pillars.filter((p) => p.key === 'day').map((p) => (
            <span className="chip" key="stage">일지 {p.branch} · {p.stage}</span>
          ))}
        </div>
      </div>

      {dday && (
        <div className="card dday-card" style={{ marginTop: 12 }}>
          <div className="eyebrow">다음 대운 전환</div>
          <div className="dday-row">
            <div className="dday-num">{dday.days >= 0 ? `D-${dday.days}` : `D+${Math.abs(dday.days)}`}</div>
            <div>
              <div className="dday-title">{dday.nextAge}세 · {dday.korean} 대운</div>
              <div className="tiny">{dday.targetLabel} 무렵 시작 · {dday.theme}</div>
            </div>
          </div>
          <div className="luck-progress" aria-hidden="true">
            <span style={{ width: `${Math.round(dday.progress * 100)}%` }} />
          </div>
          <p className="tiny" style={{ marginTop: 8 }}>
            {dday.current
              ? `현재 ${dday.current.age}–${dday.current.age + 10}세 ${dday.current.korean} 대운 · ${Math.round(dday.progress * 100)}% 지남`
              : '첫 대운이 시작되기 전입니다.'}
            {' '}대운은 만 나이 기준 10년 단위이며, 시작일은 생일을 기준으로 어림한 날짜입니다.
          </p>
        </div>
      )}

      {timeline && (
        <>
          <div className="section-title">
            <h2>대운 타임라인</h2>
            <span>0세 → 현재 → 미래</span>
          </div>
          <div className="card">
            <div className="timeline" ref={timelineRef}>
              {timeline.items[0]?.age > 0 && (
                <div className="tl-item past">
                  <div className="tl-age">0–{timeline.items[0].age}세</div>
                  <div className="tl-gz">유년</div>
                  <div className="tl-theme">자라는 시기</div>
                </div>
              )}
              {timeline.items.map((item) => (
                <div
                  className={`tl-item${item.isCurrent ? ' current' : ''}${item.isPast ? ' past' : ''}`}
                  key={item.age}
                >
                  <div className="tl-age">{item.age}–{item.endAge}세{item.isCurrent ? ' · 지금' : ''}</div>
                  <div className="tl-gz">{item.korean}</div>
                  <div className="tl-theme">{item.theme}</div>
                </div>
              ))}
            </div>
            <p className="tiny" style={{ marginTop: 8 }}>
              대운 천간이 내 일간에게 어떤 십성인지로 10년 테마를 한 줄로 묶었습니다. 실제 체감은 해마다 오는 세운과 함께 달라집니다.
            </p>
          </div>
        </>
      )}

      <div className="section-title">
        <h2>올해 세운</h2>
        <span>{year.year}년 · {year.pillar.korean}</span>
      </div>
      <div className="card year-card">
        <div className="year-head">
          <div className="year-hanja">{year.pillar.hanja}</div>
          <div>
            <div className="eyebrow">세운 카드</div>
            <h3 className="year-title">{year.headline}</h3>
            <div className="chip-row" style={{ marginTop: 6 }}>
              <span className="chip gold">{year.tenGod}</span>
              <span className="chip">{year.score}점</span>
              <span className="chip">{year.theme}</span>
            </div>
          </div>
        </div>
        <ul className="year-points">
          {year.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <details className="evidence">
          <summary>계산 근거 보기</summary>
          <ul>
            {year.evidence.map((e) => <li key={e}>{e}</li>)}
          </ul>
        </details>
      </div>

      <div className="section-title">
        <h2>이 명식의 결</h2>
        <span>일간 · 십성</span>
      </div>
      <div className="card">
        <h3 style={{ fontFamily: 'var(--serif)', fontSize: 19, margin: '0 0 6px', lineHeight: 1.5 }}>
          {personality.title}
        </h3>
        {personality.body.split('\n\n').map((para) => (
          <p key={para.slice(0, 12)} style={{ margin: '0 0 8px', fontSize: 12.5, lineHeight: 1.8, color: 'var(--ink-soft)' }}>
            {para}
          </p>
        ))}
      </div>

      <div className="section-title">
        <h2>일과 돈</h2>
        <span>십성 분포</span>
      </div>

      <div className="card">
        <h3 style={{ fontFamily: 'var(--serif)', fontSize: 17, margin: '0 0 8px' }}>{work.title}</h3>
        <p style={{ margin: '0 0 14px', fontSize: 12.5, lineHeight: 1.8, color: 'var(--ink-soft)' }}>{work.body}</p>

        {Object.entries(chart.groupCounts).map(([group, count]) => {
          const meta = GROUP_META[group];
          const pct = (count / totalGroups) * 100;
          return (
            <div className="el-row" key={group} style={{ gridTemplateColumns: '52px 1fr 46px' }}>
              <div className="el-name" style={{ gap: 4 }}>
                <span className="hanja" style={{ fontSize: 12, color: 'var(--gold)' }}>{meta.hanja}</span>
                <span style={{ fontSize: 11.5 }}>{group}</span>
              </div>
              <div className="el-track" style={{ height: 8 }}>
                <div
                  className="el-fill"
                  style={{ width: `${count === 0 ? 0 : Math.max(6, pct)}%`, background: count > 0 ? 'linear-gradient(90deg, #c9a24dcc, #b8860b)' : 'transparent' }}
                />
              </div>
              <div className="el-count">{count}개</div>
            </div>
          );
        })}
        <p className="tiny" style={{ marginTop: 6 }}>{GROUP_META[dominantOf(chart)].note}이 가장 큰 비중을 차지합니다.</p>
        <details className="evidence">
          <summary>근거 보기</summary>
          <ul>
            {work.evidence.map((e) => <li key={e}>{e}</li>)}
          </ul>
        </details>
      </div>

      <div className="section-title">
        <h2>사람과의 관계</h2>
        <span>일지·신살</span>
      </div>

      <div className="card">
        <h3 style={{ fontFamily: 'var(--serif)', fontSize: 17, margin: '0 0 8px' }}>{relation.title}</h3>
        <p style={{ margin: '0 0 8px', fontSize: 12.5, lineHeight: 1.8, color: 'var(--ink-soft)' }}>{relation.body}</p>
        <details className="evidence">
          <summary>근거 보기</summary>
          <ul>
            {relation.evidence.map((e) => <li key={e}>{e}</li>)}
          </ul>
        </details>
      </div>

      {sals.length > 0 && (
        <div className="card" style={{ marginTop: 12 }}>
          <div className="eyebrow">신살 풀이</div>
          <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
            {sals.map((s) => (
              <div key={s}>
                <div className="chip-row" style={{ marginBottom: 4 }}>
                  <span className={`chip ${s === '공망' ? '' : 'gold'}`}>{s}</span>
                </div>
                <p className="tiny" style={{ margin: 0 }}>{SAL_READING[s] ?? '자체 규칙표에 따라 잡힌 자리입니다.'}</p>
              </div>
            ))}
          </div>
          <p className="tiny" style={{ marginTop: 12 }}>
            신살은 년지·일지의 삼합국과 일간을 기준으로 잡았습니다. 학파에 따라 채택하는 신살과 기준 지지가 달라,
            여기서는 참고용으로만 표시합니다.
          </p>
        </div>
      )}

      <div className="card" style={{ marginTop: 12 }}>
        <div className="eyebrow">한 줄 정리</div>
        <p style={{ margin: '8px 0 0', fontSize: 13, lineHeight: 1.85 }}>
          {chart.dayMaster}{josa(chart.dayMaster, '은/는')} {chart.dayMasterElement}의 결을 가진 사람입니다.
          일에서는 ‘{work.title}’ 쪽으로 움직이고, 관계에서는 일지 {chart.pillars.find((p) => p.key === 'day')?.branch}의 기운을 따라갑니다.
        </p>
      </div>
    </div>
  );
}

function dominantOf(chart: ChartResult): string {
  return (Object.entries(chart.groupCounts) as Array<[string, number]>).sort((a, b) => b[1] - a[1])[0][0];
}
