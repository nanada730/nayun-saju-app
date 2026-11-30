import { useMemo } from 'react';
import type { ChartResult } from '../lib/engine';
import { computeDailyFortune } from '../lib/engine';
import { ELEMENT_META } from '../lib/data';
import { TEN_GOD_READING } from '../lib/readings';

export function TodayTab({ chart }: { chart: ChartResult }) {
  const fortune = useMemo(() => computeDailyFortune(chart), [chart]);
  const reading = TEN_GOD_READING[fortune.todayTenGod];
  const meta = ELEMENT_META[fortune.lucky.element];

  return (
    <div className="fade-in">
      <div className="card" style={{ marginTop: 10 }}>
        <div className="today-head">
          <div>
            <div className="today-date">{fortune.dateLabel}</div>
            <div className="today-iljin" style={{ marginTop: 4 }}>
              {fortune.dayPillar.korean} <span style={{ color: 'var(--ink-faint)', fontSize: 13 }}>{fortune.dayPillar.hanja}</span>
            </div>
            <div className="chip-row" style={{ marginTop: 8 }}>
              <span className="chip">{fortune.dayStemElement}의 날</span>
              <span className="chip gold">{fortune.todayTenGod}</span>
            </div>
          </div>
          <div className="score-ring" style={{ '--p': fortune.score } as React.CSSProperties}>
            <div className="score-value">
              <b>{fortune.score}</b>
              <span>오늘의 기운</span>
            </div>
          </div>
        </div>

        <div className="hairline" />

        <div>
          <h3 className="score-band">{fortune.headline}</h3>
          <p className="score-text">{reading.theme}</p>
        </div>
      </div>

      <div className="section-title">
        <h2>오늘의 흐름</h2>
        <span>근거 {fortune.relations.filter((r) => r.kind !== '천간' || r.weight !== 0).length}가지</span>
      </div>

      <div className="card">
        <ul className="rel-list">
          {fortune.relations.filter((r) => r.kind !== '천간' || r.weight !== 0).map((r) => (
            <li key={r.label + r.detail.slice(0, 10)}>
              <span className={`rel-kind${r.weight > 0 ? ' up' : r.weight < 0 ? ' down' : ''}`}>{r.kind}</span>
              <span>
                <b style={{ color: 'var(--ink)', fontWeight: 600 }}>{r.label}</b>
                <br />
                {r.detail}
              </span>
            </li>
          ))}
        </ul>
        <details className="evidence">
          <summary>계산 근거 펼쳐 보기</summary>
          <ul>
            {fortune.evidence.map((e) => (
              <li key={e}>{e}</li>
            ))}
            <li>같은 생년월일시와 같은 날짜에는 언제나 같은 결과가 나옵니다(난수 없음).</li>
          </ul>
        </details>
      </div>

      <div className="section-title">
        <h2>오늘의 행운</h2>
        <span>{fortune.lucky.element} 기운 보완</span>
      </div>

      <div className="lucky-grid">
        <div className="lucky-box">
          <div className="label">행운의 색</div>
          <div className="value">{fortune.lucky.color}</div>
          <div className="color-dots">
            {fortune.lucky.colors.map((c, i) => (
              <span
                key={c}
                title={c}
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 4,
                  background: [meta.color, meta.soft, meta.ink][i] ?? meta.color,
                  border: '1px solid rgba(31,28,24,0.12)',
                }}
              />
            ))}
          </div>
        </div>
        <div className="lucky-box">
          <div className="label">행운의 방향</div>
          <div className="value">{fortune.lucky.direction}</div>
          <p className="tiny" style={{ marginTop: 5 }}>{fortune.lucky.directionDetail}</p>
        </div>
      </div>
      <p className="tiny" style={{ marginTop: 8 }}>
        근거: {fortune.lucky.reason}
      </p>

      <div className="section-title">
        <h2>오늘의 조언</h2>
      </div>
      <div className="card">
        <ul className="advice-list">
          {fortune.advice.map((a, i) => (
            <li key={a}>
              <span className="n">{i + 1}</span>
              <span>{a}</span>
            </li>
          ))}
        </ul>
      </div>

      <p className="tiny" style={{ marginTop: 14 }}>
        오늘의 운세는 오늘 날짜의 일진(천간·지지)과 내 사주의 관계를 규칙표로 대조한 참고 자료입니다.
        내일이 되면 일진이 바뀌므로 결과도 달라집니다.
      </p>
    </div>
  );
}
