import { useMemo, useState } from 'react';
import type { ChartResult } from '../lib/engine';
import { computeDailyFortune } from '../lib/engine';
import { dailyForecast, groupByMonth, hourlyFlow, scoreDelta } from '../lib/forecast';
import { ELEMENT_META } from '../lib/data';
import { josa } from '../lib/text';
import { todayActions, todayBubble } from '../lib/voice';
import { todayCardModel } from '../lib/shareCard';
import { Hero } from './Hero';
import { ShareSheet } from './ShareSheet';
import { IconCheck, IconShare, IconX } from './Icons';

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

/** '2026년 11월 30일 (월)' → ['2026년 11월 30일', '월요일'] */
function splitDateLabel(label: string): [string, string] {
  const at = label.lastIndexOf(' ');
  if (at < 0) return [label, ''];
  const short = label.slice(at + 1).replace(/[()]/g, '').replace(/요일$/, '');
  return [label.slice(0, at), short ? `${short}요일` : ''];
}

/** 근거 목록의 종류를 화면 말로 */
const KIND_LABEL: Record<string, string> = {
  천간: '그날 글자',
  지지: '짝',
  삼합: '모임',
  신살: '특별 자리',
  기본: '기본',
};

export function TodayTab({ chart }: { chart: ChartResult }) {
  const fortune = useMemo(() => computeDailyFortune(chart), [chart]);
  const delta = useMemo(() => scoreDelta(chart), [chart]);
  const forecast = useMemo(() => dailyForecast(chart, 30), [chart]);
  const [selected, setSelected] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);
  const selectedDay = forecast[selected] ?? forecast[0];

  // 캘린더에서 고른 날이 있으면 아래 흐름·행운·조언을 그날 기준으로 다시 계산합니다.
  const shownFortune = useMemo(
    () => (selected === 0 ? fortune : computeDailyFortune(chart, selectedDay)),
    [chart, fortune, selected, selectedDay],
  );
  const flow = useMemo(() => hourlyFlow(chart, shownFortune), [chart, shownFortune]);
  const actions = useMemo(() => todayActions(shownFortune), [shownFortune]);
  const meta = ELEMENT_META[shownFortune.lucky.element];
  const [todayDate, todayWeekday] = splitDateLabel(fortune.dateLabel);
  const dayName = selected === 0 ? '오늘' : `${selectedDay.month}월 ${selectedDay.day}일`;
  const months = useMemo(() => groupByMonth(forecast), [forecast]);
  const shareMasked = useMemo(() => todayCardModel(chart, shownFortune), [chart, shownFortune]);
  const shareNamed = useMemo(() => todayCardModel(chart, shownFortune, { showName: true }), [chart, shownFortune]);

  const n = flow.slots.length;
  const W = 320;
  const PLOT_LEFT = 18;
  const PLOT_RIGHT = W - 18;
  const TOP = 34;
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

  return (
    <div className="fade-in">
      <Hero
        image="/illustrations/today.webp"
        alt="달을 든 달빛 토끼 도사"
        bubble={todayBubble(shownFortune)}
        eyebrow={
          <>
            <span className="today-date">{todayDate}</span>{' '}
            <span className="today-weekday">{todayWeekday}</span>
          </>
        }
        title={<>{shownFortune.band.label}</>}
        sub={`${shownFortune.dayPillar.korean}일 · ${shownFortune.dayStemElement} 기운의 날`}
      >
        <div className="hero-score-row">
          <div className="big-score">
            <b>{shownFortune.score}</b>
            <small>/100</small>
          </div>
          <div className={`score-delta${delta > 0 ? ' up' : delta < 0 ? ' down' : ''}`}>
            {delta > 0 ? `▲ +${delta}` : delta < 0 ? `▼ ${delta}` : '변화 없음'}
            <span>어제보다</span>
          </div>
        </div>
        <p className="conclusion">{shownFortune.conclusion}</p>
        <div className="basis-chain" aria-label="점수 근거 3단">
          <span className="basis-step">{shownFortune.basis[0]}</span>
          <span className="basis-arrow" aria-hidden="true">→</span>
          <span className="basis-step">{shownFortune.basis[1]}</span>
          <span className="basis-arrow" aria-hidden="true">→</span>
          <span className="basis-step gold">{shownFortune.basis[2]}</span>
        </div>
      </Hero>

      <button className="btn btn-share btn-block" onClick={() => setShareOpen(true)}>
        <IconShare width={15} height={15} /> 인스타 공유 카드 저장
      </button>

      <div className="section-title">
        <h2>{dayName} 딱 이것만</h2>
        <span>해볼 1가지 · 피할 1가지</span>
      </div>
      <div className="card action-card">
        <div className="action-row do">
          <span className="action-icon"><IconCheck width={16} height={16} /></span>
          <div>
            <b>꼭 해볼 1가지</b>
            <p>{actions.do}</p>
          </div>
        </div>
        <div className="action-row avoid">
          <span className="action-icon"><IconX width={14} height={14} /></span>
          <div>
            <b>피할 1가지</b>
            <p>{actions.avoid}</p>
          </div>
        </div>
        <p className="action-why">
          이렇게 본 이유 — {shownFortune.advice[0]}
        </p>
      </div>

      <div className="section-title">
        <h2>30일 운세 캘린더</h2>
        <span>날짜를 누르면 그날 이야기</span>
      </div>
      <div className="card">
        {months.map((m) => {
          const firstDow = new Date(Date.UTC(m.days[0].year, m.days[0].month - 1, m.days[0].day, 3)).getUTCDay();
          return (
            <div className="cal-month" key={`${m.year}-${m.month}`}>
              <div className="cal-month-head">
                <b>{m.year}년 {m.month}월</b>
              </div>
              <div className="cal-weekhead" aria-hidden="true">
                {WEEK_HEAD.map((w) => (
                  <span key={w}>{w}</span>
                ))}
              </div>
              <div className="cal-grid">
                {Array.from({ length: firstDow }, (_, i) => (
                  <span className="cal-blank" key={`b-${m.year}-${m.month}-${i}`} />
                ))}
                {m.days.map((day, j) => {
                  const index = m.startIndex + j;
                  return (
                    <button
                      key={`${day.year}-${day.month}-${day.day}`}
                      className={`cal-cell ${day.score >= 65 ? 'good' : day.score >= 50 ? 'calm' : 'care'}${
                        index === selected ? ' selected' : ''
                      }${index === 0 ? ' today' : ''}`}
                      onClick={() => setSelected(index)}
                      aria-label={`${day.label} ${day.score}점 ${day.band.label}`}
                      aria-pressed={index === selected}
                    >
                      <b>{day.day}</b>
                      <span>{day.score}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {selectedDay && (
          <div className="cal-detail">
            <div className="cal-detail-head">
              <b>{selectedDay.label}</b>
              <span className="chip gold">{selectedDay.score}점 · {selectedDay.band.label}</span>
            </div>
            <p className="cal-detail-iljin">
              그날의 첫 글자 {selectedDay.dayPillar.korean} ({selectedDay.dayPillar.hanja})
            </p>
            <p className="cal-detail-title">{selectedDay.headline}</p>
            <p className="tiny">가장 크게 작용한 것 · {selectedDay.topRelation}</p>
          </div>
        )}
        {selected !== 0 && (
          <div className="selection-note">
            <span>아래 흐름·행운·조언은 <b>{selectedDay.month}월 {selectedDay.day}일</b> 기준이에요.</span>
            <button type="button" className="link-btn" onClick={() => setSelected(0)}>오늘로 돌아가기</button>
          </div>
        )}
      </div>

      <div className="section-title">
        <h2>{dayName}의 시간대별 흐름</h2>
        <span>6구간 · {flow.best.label}이 제일 좋아요</span>
      </div>
      <div className="card">
        <svg className="flow-chart" viewBox="0 0 320 128" role="img" aria-label={`${dayName} 시간대별 운세 흐름 그래프`}>
          <defs>
            <linearGradient id="flowGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C9A24D" stopOpacity="0.36" />
              <stop offset="100%" stopColor="#C9A24D" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <line x1={PLOT_LEFT} y1={baseY} x2={PLOT_RIGHT} y2={baseY} stroke="rgba(30,38,70,0.14)" strokeDasharray="3 4" />
          <text x={PLOT_LEFT} y={baseY - 4} className="flow-base-label">50</text>
          <path d={area} fill="url(#flowGrad)" />
          <path d={line} fill="none" stroke="#C9A24D" strokeWidth="2.2" strokeLinecap="round" />
          {pts.map((p, i) => {
            const slot = flow.slots[i];
            const isBest = slot.key === flow.best.key;
            return (
              <g key={slot.key}>
                <circle cx={p.x} cy={p.y} r={isBest ? 4.4 : 3} fill={isBest ? '#C9A24D' : '#FFFFFF'} stroke="#C9A24D" strokeWidth="1.6" />
                <text x={p.x} y={p.y - 9} textAnchor="middle" className={`flow-score${isBest ? ' best' : ''}`}>{slot.score}</text>
                <text x={p.x} y={112} textAnchor="middle" className="flow-label">{slot.label}</text>
                <text x={p.x} y={122} textAnchor="middle" className="flow-range">{slot.range}</text>
              </g>
            );
          })}
        </svg>
        <p className="flow-summary">{flow.summary}</p>
        <div className="chip-row" style={{ marginTop: 8 }}>
          <span className="chip gold">가장 좋은 때 · {flow.best.label} {flow.best.range}</span>
          <span className="chip warn">힘 빼기 · {flow.worst.label} {flow.worst.range}</span>
        </div>
        <p className="tiny" style={{ marginTop: 8 }}>
          근거: {dayName} 첫 글자 지지 {shownFortune.dayPillar.branch}{josa(shownFortune.dayPillar.branch, '과/와')}{' '}
          각 시간대 지지의 합·충, 내 중심 글자 {chart.dayMaster}({chart.dayMasterElement}){josa(`${chart.dayMaster}(${chart.dayMasterElement})`, '과/와')}의 관계를 더해 계산했어요.
          03시부터 다음 날 03시까지 두 시간씩 여섯 구간으로 나눴어요.
        </p>
      </div>

      <div className="section-title">
        <h2>{dayName}에 크게 작용한 것</h2>
        <span>{shownFortune.relations.filter((r) => r.kind !== '천간' || r.weight !== 0).length}가지</span>
      </div>

      <div className="card">
        <ul className="rel-list">
          {shownFortune.relations.filter((r) => r.kind !== '천간' || r.weight !== 0).map((r) => (
            <li className="rel-item" key={r.label + r.detail.slice(0, 10)}>
              <span className={`rel-kind${r.weight > 0 ? ' up' : r.weight < 0 ? ' down' : ''}`}>{KIND_LABEL[r.kind] ?? r.kind}</span>
              <div className="rel-body">
                <b>{r.label}</b>
                <p>{r.detail}</p>
              </div>
            </li>
          ))}
        </ul>
        <details className="evidence">
          <summary>왜? (명리 근거 보기)</summary>
          <ul>
            {shownFortune.evidence.map((e) => (
              <li key={e}>{e}</li>
            ))}
            <li>같은 생년월일시와 같은 날짜에는 언제나 같은 결과가 나옵니다(난수 없음).</li>
          </ul>
        </details>
      </div>

      <div className="section-title">
        <h2>행운의 색과 방향</h2>
        <span>내 사주 보완 · 날짜와 무관</span>
      </div>

      <div className="lucky-grid">
        <div className="lucky-box">
          <div className="label">행운의 색</div>
          <div className="value">{shownFortune.lucky.color}</div>
          <div className="color-dots">
            {shownFortune.lucky.colors.map((c, i) => (
              <span
                key={c}
                title={c}
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 5,
                  background: [meta.color, meta.soft, meta.ink][i] ?? meta.color,
                  border: '1px solid rgba(30,38,70,0.12)',
                }}
              />
            ))}
          </div>
        </div>
        <div className="lucky-box">
          <div className="label">행운의 방향</div>
          <div className="value">{shownFortune.lucky.direction}</div>
          <p className="tiny" style={{ marginTop: 5 }}>{shownFortune.lucky.directionDetail}</p>
        </div>
      </div>
      <p className="tiny" style={{ marginTop: 8 }}>
        근거: {shownFortune.lucky.reason} 행운의 색과 방향은 내 사주에서 부족한 기운을 보완하는 값이라 날짜를 바꿔도 같아요.
      </p>

      <div className="tender-note" style={{ marginTop: 14 }}>
        <span aria-hidden="true">🐰</span>
        <div>
          <b>도사의 한마디</b>
          <ul className="advice-list">
            {shownFortune.advice.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      </div>

      <p className="tiny" style={{ marginTop: 14 }}>
        {dayName}의 운세는 그날의 글자와 내 사주를 규칙표로 맞춰 본 참고 자료예요.
        날짜가 바뀌면 결과도 달라져요. 중요한 결정은 스스로 판단하세요.
      </p>

      {shareOpen && (
        <ShareSheet masked={shareMasked} named={shareNamed} onClose={() => setShareOpen(false)} />
      )}
    </div>
  );
}
