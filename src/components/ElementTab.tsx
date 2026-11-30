import type { ChartResult } from '../lib/engine';
import { elementInsights } from '../lib/engine';
import { ELEMENT_META, ELEMENTS, type Element } from '../lib/data';
import { ELEMENT_BALANCE, ELEMENT_POETRY } from '../lib/readings';
import { josa } from '../lib/text';
import { Hero } from './Hero';

/** 차트 전용 팔레트 — v3 오행 배지 색과 같습니다. */
const CHART_COLORS: Record<Element, string> = {
  목: '#2E9E7A',
  화: '#F1655A',
  토: '#DFA02B',
  금: '#C9A227',
  수: '#3A5BD9',
};

const CHART_LABELS: Record<Element, string> = {
  목: '청록',
  화: '코랄',
  토: '앰버',
  금: '골드',
  수: '코발트',
};

/** 많음/적음/균형을 화면 말로 */
const STATUS_WORD: Record<string, string> = {
  과다: '많아요',
  부족: '적어요',
  균형: '딱 좋아요',
};

function Donut({ chart }: { chart: ChartResult }) {
  const R = 34;
  const CIRC = 2 * Math.PI * R;
  let acc = 0;
  return (
    <svg viewBox="0 0 100 100" className="donut" role="img" aria-label="오행 비율 도넛 차트">
      <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(30,38,70,0.07)" strokeWidth="15" />
      {ELEMENTS.map((el) => {
        const frac = chart.totalChars === 0 ? 0 : chart.elementCounts[el] / chart.totalChars;
        const offset = acc;
        acc += frac;
        if (frac === 0) return null;
        return (
          <circle
            key={el}
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke={CHART_COLORS[el]}
            strokeWidth="15"
            strokeDasharray={`${Math.max(frac * CIRC - 1.2, 0)} ${CIRC}`}
            strokeDashoffset={-offset * CIRC}
            transform="rotate(-90 50 50)"
          >
            <title>{`${el} ${chart.elementCounts[el]}개 (${Math.round(frac * 100)}%)`}</title>
          </circle>
        );
      })}
      <text x="50" y="47" textAnchor="middle" className="donut-center">{chart.totalChars}</text>
      <text x="50" y="59" textAnchor="middle" className="donut-sub">글자</text>
    </svg>
  );
}

function Radar({ chart }: { chart: ChartResult }) {
  const cx = 70;
  const cy = 66;
  const R = 42;
  const max = Math.max(...ELEMENTS.map((e) => chart.elementCounts[e]), 1);
  const n = ELEMENTS.length;
  const pt = (i: number, ratio: number) => {
    const rad = ((-90 + i * (360 / n)) * Math.PI) / 180;
    return { x: cx + Math.cos(rad) * R * ratio, y: cy + Math.sin(rad) * R * ratio };
  };
  const ring = (ratio: number) =>
    ELEMENTS.map((_, i) => {
      const p = pt(i, ratio);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');
  const values = ELEMENTS.map((el, i) => pt(i, chart.elementCounts[el] / max))
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  return (
    <svg viewBox="0 0 140 132" className="radar" role="img" aria-label="오행 오각 레이더 차트">
      {[0.25, 0.5, 0.75, 1].map((ratio) => (
        <polygon key={ratio} points={ring(ratio)} fill="none" stroke="rgba(30,38,70,0.12)" strokeWidth="0.8" />
      ))}
      {ELEMENTS.map((el, i) => {
        const p = pt(i, 1);
        return <line key={el} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="rgba(30,38,70,0.1)" strokeWidth="0.8" />;
      })}
      <polygon points={values} fill="rgba(201,162,77,0.18)" stroke="#C9A24D" strokeWidth="1.6" strokeLinejoin="round" />
      {ELEMENTS.map((el, i) => {
        const p = pt(i, 1);
        const lp = pt(i, 1.24);
        return (
          <g key={el}>
            <circle cx={p.x} cy={p.y} r="2.6" fill={CHART_COLORS[el]} />
            <text
              x={lp.x}
              y={lp.y + 2.5}
              textAnchor="middle"
              className="radar-label"
              fill={CHART_COLORS[el]}
            >
              {ELEMENT_META[el].hanja}
            </text>
            <text x={lp.x} y={lp.y + 10} textAnchor="middle" className="radar-count">
              {chart.elementCounts[el]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function ElementTab({ chart }: { chart: ChartResult }) {
  const insights = elementInsights(chart);
  const max = Math.max(...ELEMENTS.map((e) => chart.elementCounts[e]), 1);
  const strongest = [...insights].sort((a, b) => b.count - a.count)[0];
  const weakest = [...insights].sort((a, b) => a.count - b.count)[0];
  const strongMeta = ELEMENT_META[strongest.element];
  const weakMeta = ELEMENT_META[weakest.element];

  return (
    <div className="fade-in">
      <Hero
        plain
        image=""
        alt=""
        bubble=""
        eyebrow="오행의 지도"
        title={<>내 안의 다섯 기운</>}
        sub="목·화·토·금·수가 얼마씩 들어 있는지 봐요. 많고 적음이 좋고 나쁨은 아니에요."
      >
        <div className="el-hero-badges">
          {ELEMENTS.map((el) => {
            const meta = ELEMENT_META[el];
            return (
              <span className="el-hero-badge" key={el} style={{ background: meta.soft, color: meta.ink, borderColor: `${meta.color}55` }}>
                <b>{meta.hanja}</b>
                {el}
                <i>{chart.elementCounts[el]}</i>
              </span>
            );
          })}
        </div>
      </Hero>

      <div className="section-title" style={{ marginTop: 16 }}>
        <h2>오행의 모양</h2>
        <span>{chart.totalChars}글자 기준</span>
      </div>

      <div className="card el-charts-card">
        <div className="el-charts">
          <div className="chart-box">
            <div className="chart-title">비율 도넛</div>
            <Donut chart={chart} />
          </div>
          <div className="chart-box">
            <div className="chart-title">오각 레이더</div>
            <Radar chart={chart} />
          </div>
        </div>
        <div className="chip-row el-legend">
          {ELEMENTS.map((el) => (
            <span className="el-legend-item" key={el}>
              <span className="dot" style={{ background: CHART_COLORS[el] }} />
              {ELEMENT_META[el].hanja} {el} · {CHART_LABELS[el]}
            </span>
          ))}
        </div>
        <p className="tiny" style={{ marginTop: 8 }}>
          도넛은 {chart.totalChars}글자 중 각 오행의 비율, 레이더는 가장 많은 오행을 100으로 두고 비교한 모양이에요.
        </p>
      </div>

      <div className="section-title">
        <h2>오행 분포</h2>
        <span>{chart.totalChars}글자 기준</span>
      </div>

      <div className="card">
        {ELEMENTS.map((el) => {
          const meta = ELEMENT_META[el];
          const count = chart.elementCounts[el];
          const pct = (count / chart.totalChars) * 100;
          return (
            <div className="el-row" key={el} data-element={el}>
              <div className="el-name">
                <span className="hanja" style={{ color: meta.color }}>{meta.hanja}</span>
                <span style={{ color: 'var(--ink-soft)', fontSize: 12 }}>{el}</span>
              </div>
              <div className="el-track">
                <div
                  className="el-fill"
                  style={{ width: `${Math.max(count === 0 ? 0 : 8, (count / max) * 100)}%`, background: `linear-gradient(90deg, ${meta.color}cc, ${meta.color})` }}
                />
              </div>
              <div className="el-count">{count}개 · {Math.round(pct)}%</div>
            </div>
          );
        })}
        <p className="tiny" style={{ marginTop: 8 }}>
          천간 4글자 + 지지 4글자의 오행만 세요. 숨어 있는 기운(지장간)은 명식 탭의 ‘전문 용어 보기’에서 볼 수 있어요.
        </p>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <div className="eyebrow">한눈에 정리</div>
        <h3 className="balance-title">
          {strongMeta.hanja} {strongest.element}{josa(strongest.element, '이/가')} 가장 많고, {weakMeta.hanja} {weakest.element}{josa(weakest.element, '이/가')} 가장 적어요
        </h3>
        <p className="body-text">
          {strongest.count === weakest.count
            ? '다섯 기운이 비교적 고르게 퍼져 있어요. 어느 하나에 치우치지 않아서 상황에 따라 유연하게 쓸 수 있는 구조예요.'
            : `${strongest.element}(${strongest.count}개)${josa(`${strongest.element}(${strongest.count}개)`, '은/는')} ${ELEMENT_BALANCE[strongest.element].tip} 쪽으로 다스리고, ${weakest.element}(${weakest.count}개)${josa(`${weakest.element}(${weakest.count}개)`, '은/는')} ${ELEMENT_BALANCE[weakest.element].tip} 쪽으로 채워 주면 좋아요.`}
        </p>
        <div className="chip-row" style={{ marginTop: 12 }}>
          {insights.filter((i) => i.status !== '균형').map((i) => (
            <span className={`chip ${i.status === '과다' ? 'warn' : 'gold'}`} key={i.element}>
              {i.element} {STATUS_WORD[i.status]} · {i.count}개
            </span>
          ))}
          {insights.every((i) => i.status === '균형') && <span className="chip">다섯 기운이 고르게 있어요</span>}
        </div>
      </div>

      <div className="section-title">
        <h2>오행별 한 마디</h2>
        <span>비유 · 보완법</span>
      </div>

      <div className="card">
        {insights.map((i) => {
          const meta = ELEMENT_META[i.element];
          const poetry = ELEMENT_POETRY[i.element];
          const word = STATUS_WORD[i.status] ?? i.status;
          const balanceLine =
            i.status === '과다'
              ? `보완: ${ELEMENT_BALANCE[i.element].tip}처럼 기운을 고르게 돌리는 활동이 도움이 돼요.`
              : i.status === '부족'
                ? `보완: ${poetry.boost}`
                : `보완: 지금의 균형을 지키면 돼요. ${poetry.boost}`;
          return (
            <div className="el-poem" key={i.element}>
              <div className="el-poem-head">
                <span className="el-badge" style={{ background: meta.soft, color: meta.ink, border: `1px solid ${meta.color}55` }}>{meta.hanja}</span>
                <b>{i.element}</b>
                <span className={`status ${i.status}`}>{word}</span>
                <span className="tiny" style={{ marginLeft: 'auto' }}>{i.count}개 · {Math.round(i.ratio * 100)}%</span>
              </div>
              <p className="metaphor">“{poetry.metaphor}”</p>
              <p className="boost">{balanceLine}</p>
            </div>
          );
        })}
        <p className="tiny" style={{ marginTop: 10 }}>
          많고 적음은 {chart.totalChars}글자 중 5분의 1(약 {Math.round(chart.totalChars / 5)}개)을 기준으로 나눠요.
        </p>
      </div>

      <div className="section-title">
        <h2>오행별 해설</h2>
        <span>근거 함께 보기</span>
      </div>

      <div className="card">
        {insights.map((i) => {
          const meta = ELEMENT_META[i.element];
          return (
            <div className="balance-item" key={i.element}>
              <div className="balance-head">
                <span style={{ color: meta.color, fontFamily: 'var(--serif)', fontSize: 15 }}>{meta.hanja}</span>
                <b style={{ fontWeight: 600 }}>{i.element}</b>
                <span className="tiny">{i.count}개 · {Math.round(i.ratio * 100)}%</span>
                <span className={`status ${i.status}`}>{STATUS_WORD[i.status] ?? i.status}</span>
              </div>
              <p>{i.text}</p>
              <span className="balance-basis">{i.basis}</span>
            </div>
          );
        })}
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <div className="eyebrow">채워 주는 법</div>
        <p className="body-text" style={{ marginTop: 8 }}>
          적은 {weakest.element} 기운은 일상에서 조금씩 채울 수 있어요. 전통적인 상징에 따른 제안이니 꼭 지켜야 하는 규칙은 아니에요.
        </p>
        <div className="chip-row">
          <span className="chip gold">{weakMeta.directionDetail}</span>
          <span className="chip gold">{weakMeta.luckyColors[0]} 계열</span>
          <span className="chip gold">{weakMeta.season}의 기운</span>
          <span className="chip gold">{weakMeta.taste}</span>
        </div>
        <p className="tiny" style={{ marginTop: 10 }}>
          근거: 가장 적은 오행 {weakest.element} {weakest.count}개 — {weakest.basis}
        </p>
      </div>
    </div>
  );
}

export function elementColor(el: Element) {
  return ELEMENT_META[el].color;
}
