import { useMemo, useState } from 'react';
import type { ChartResult } from '../lib/engine';
import { computeDailyFortune } from '../lib/engine';
import { dailyForecast, hourlyFlow, scoreDelta } from '../lib/forecast';
import { ELEMENT_META } from '../lib/data';
import { TEN_GOD_READING } from '../lib/readings';

function smoothPath(points: Array<{ x: number; y: number }>) {
  if (points.length === 0) return '';
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p = points[i];
    const n = points[i + 1];
    const mx = (p.x + n.x) / 2;
    d += ` C ${mx.toFixed(1)} ${p.y.toFixed(1)}, ${mx.toFixed(1)} ${n.y.toFixed(1)}, ${n.x.toFixed(1)} ${n.y.toFixed(1)}`;
  }
  return d;
}

const WEEK_HEAD = ['일', '월', '화', '수', '목', '금', '토'];

export function TodayTab({ chart }: { chart: ChartResult }) {
  const fortune = useMemo(() => computeDailyFortune(chart), [chart]);
  const flow = useMemo(() => hourlyFlow(chart, fortune), [chart, fortune]);
  const delta = useMemo(() => scoreDelta(chart), [chart]);
  const forecast = useMemo(() => dailyForecast(chart, 30), [chart]);
  const [selected, setSelected] = useState(0);
  const reading = TEN_GOD_READING[fortune.todayTenGod];
  const meta = ELEMENT_META[fortune.lucky.element];
  const selectedDay = forecast[selected] ?? forecast[0];

  const n = flow.slots.length;
  const W = 320;
  const PLOT_LEFT = 18;
  const PLOT_RIGHT = W - 18;
  const TOP = 30;
  const BOTTOM = 96;
  const scores = flow.slots.map((s) => s.score);
  const lo = Math.max(0, Math.min(...scores) - 6);
  const hi = Math.min(100, Math.max(...scores) + 6);
  const span = Math.max(1, hi - lo);
  const pts = flow.slots.map((s, i) => ({
    x: PLOT_LEFT + (i * (PLOT_RIGHT - PLOT_LEFT)) / (n - 1),
    y: BOTTOM - ((s.score - lo) / span) * (BOTTOM - TOP),
  }));
  const line = smoothPath(pts);
  const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${BOTTOM} L ${pts[0].x.toFixed(1)} ${BOTTOM} Z`;
  const baseY = BOTTOM - ((50 - lo) / span) * (BOTTOM - TOP);

  const firstDow = new Date(Date.UTC(forecast[0].year, forecast[0].month - 1, forecast[0].day, 3)).getUTCDay();
  const cells: Array<(typeof forecast)[number] | null> = [
    ...Array.from({ length: firstDow }, () => null),
    ...forecast,
  ];

  return (
    <div className="fade-in">
      <div className="card score-hero" style={{ marginTop: 10 }}>
        <div className="today-head">
          <div>
            <div className="today-date">{fortune.dateLabel}</div>
            <div className="today-iljin" style={{ marginTop: 4 }}>
              {fortune.dayPillar.korean}{' '}
              <span style={{ color: 'var(--ink-faint)', fontSize: 13 }}>{fortune.dayPillar.hanja}</span>
            </div>
            <div className="chip-row" style={{ marginTop: 8 }}>
              <span className="chip">{fortune.dayStemElement}의 날</span>
              <span className="chip gold">{fortune.todayTenGod}</span>
            </div>
          </div>
          <div className="big-score-box">
            <div className="big-score">
              <b>{fortune.score}</b>
              <small>/100</small>
            </div>
            <div className={`score-delta${delta > 0 ? ' up' : delta < 0 ? ' down' : ''}`}>
              {delta > 0 ? `▲ +${delta}` : delta < 0 ? `▼ ${delta}` : '– 0'}
              <span>어제보다</span>
            </div>
          </div>
        </div>

        <p className="conclusion">{fortune.conclusion}</p>

        <div className="basis-chain" aria-label="점수 근거 3단">
          <span className="basis-step">{fortune.basis[0]}</span>
          <span className="basis-arrow" aria-hidden="true">→</span>
          <span className="basis-step">{fortune.basis[1]}</span>
          <span className="basis-arrow" aria-hidden="true">→</span>
          <span className="basis-step gold">{fortune.basis[2]}</span>
        </div>
      </div>

      <div className="section-title">
        <h2>시간대별 흐름</h2>
        <span>6구간 · {flow.best.label} 최고</span>
      </div>
      <div className="card">
        <svg className="flow-chart" viewBox="0 0 320 128" role="img" aria-label="시간대별 운세 흐름 그래프">
          <defs>
            <linearGradient id="flowGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C9A24D" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#C9A24D" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <line x1={PLOT_LEFT} y1={baseY} x2={PLOT_RIGHT} y2={baseY} stroke="rgba(31,28,24,0.12)" strokeDasharray="3 4" />
          <text x={PLOT_LEFT} y={baseY - 4} className="flow-base-label">50</text>
          <path d={area} fill="url(#flowGrad)" />
          <path d={line} fill="none" stroke="#B8860B" strokeWidth="2" strokeLinecap="round" />
          {pts.map((p, i) => {
            const slot = flow.slots[i];
            const isBest = slot.key === flow.best.key;
            return (
              <g key={slot.key}>
                <circle cx={p.x} cy={p.y} r={isBest ? 4.2 : 3} fill={isBest ? '#B8860B' : '#FFFDF8'} stroke="#B8860B" strokeWidth="1.5" />
                <text x={p.x} y={p.y - 9} textAnchor="middle" className={`flow-score${isBest ? ' best' : ''}`}>{slot.score}</text>
                <text x={p.x} y={112} textAnchor="middle" className="flow-label">{slot.label}</text>
                <text x={p.x} y={122} textAnchor="middle" className="flow-range">{slot.range}</text>
              </g>
            );
          })}
        </svg>
        <p className="flow-summary">{flow.summary}</p>
        <div className="chip-row" style={{ marginTop: 8 }}>
          <span className="chip gold">가장 좋은 때 · {flow.best.label} {flow.best.range}시</span>
          <span className="chip">힘 빼기 · {flow.worst.label} {flow.worst.range}시</span>
        </div>
        <p className="tiny" style={{ marginTop: 8 }}>
          근거: 오늘 일진 지지 {fortune.dayPillar.branch}와 각 시간대 지지의 합·충, 내 일간 {chart.dayMaster}({chart.dayMasterElement})과의 생극을 더해 계산했습니다.
        </p>
      </div>

      <div className="section-title">
        <h2>30일 운세 캘린더</h2>
        <span>날짜를 누르면 그날 운세</span>
      </div>
      <div className="card">
        <div className="cal-weekhead" aria-hidden="true">
          {WEEK_HEAD.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <div className="cal-grid">
          {cells.map((day, i) =>
            day === null ? (
              <span className="cal-blank" key={`b-${i}`} />
            ) : (
              <button
                key={`${day.year}-${day.month}-${day.day}`}
                className={`cal-cell ${day.score >= 65 ? 'good' : day.score >= 50 ? 'calm' : 'care'}${
                  i - firstDow === selected ? ' selected' : ''
                }${i - firstDow === 0 ? ' today' : ''}`}
                onClick={() => setSelected(i - firstDow)}
                aria-label={`${day.label} ${day.score}점 ${day.band.label}`}
                aria-pressed={i - firstDow === selected}
              >
                <b>{day.day}</b>
                <span>{day.score}</span>
              </button>
            ),
          )}
        </div>
        {selectedDay && (
          <div className="cal-detail">
            <div className="cal-detail-head">
              <b>{selectedDay.label}</b>
              <span className="chip gold">{selectedDay.score}점 · {selectedDay.band.label}</span>
            </div>
            <p className="cal-detail-iljin">
              일진 {selectedDay.dayPillar.korean} ({selectedDay.dayPillar.hanja})
            </p>
            <p className="cal-detail-title">{selectedDay.headline}</p>
            <p className="tiny">가장 큰 관계 · {selectedDay.topRelation}</p>
          </div>
        )}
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
      <p className="tiny" style={{ marginTop: 8 }}>근거: {fortune.lucky.reason}</p>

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
        내일이 되면 일진이 바뀌므로 결과도 달라집니다. {reading.title}의 결을 참고하되, 중요한 결정은 스스로 판단하세요.
      </p>
    </div>
  );
}
