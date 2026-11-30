import type { ChartResult } from '../lib/engine';
import { elementInsights } from '../lib/engine';
import { ELEMENT_META, ELEMENTS, type Element } from '../lib/data';
import { ELEMENT_BALANCE } from '../lib/readings';
import { josa } from '../lib/text';

export function ElementTab({ chart }: { chart: ChartResult }) {
  const insights = elementInsights(chart);
  const max = Math.max(...ELEMENTS.map((e) => chart.elementCounts[e]), 1);
  const strongest = [...insights].sort((a, b) => b.count - a.count)[0];
  const weakest = [...insights].sort((a, b) => a.count - b.count)[0];
  const strongMeta = ELEMENT_META[strongest.element];
  const weakMeta = ELEMENT_META[weakest.element];

  return (
    <div className="fade-in">
      <div className="section-title" style={{ marginTop: 10 }}>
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
          천간 4글자 + 지지 4글자의 오행만 셉니다. 지장간(숨은 기운)은 원국 아래에 따로 표시했습니다.
        </p>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <div className="eyebrow">밸런스 요약</div>
        <h3 style={{ fontFamily: 'var(--serif)', fontSize: 18, margin: '10px 0 8px', lineHeight: 1.5 }}>
          {strongMeta.hanja} {strongest.element}{josa(strongest.element, '이/가')} 가장 많고, {weakMeta.hanja} {weakest.element}{josa(weakest.element, '이/가')} 가장 적은 명식
        </h3>
        <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.8, color: 'var(--ink-soft)' }}>
          {strongest.count === weakest.count
            ? '다섯 오행이 비교적 고르게 퍼져 있습니다. 어느 하나에 치우치지 않아 상황에 따라 유연하게 기운을 쓸 수 있는 구조입니다.'
            : `${strongest.element}(${strongest.count}개)${josa('개', '은/는')} ${ELEMENT_BALANCE[strongest.element].tip} 쪽으로 다스리고, ${weakest.element}(${weakest.count}개)${josa('개', '은/는')} ${ELEMENT_BALANCE[weakest.element].tip} 쪽으로 채워 주면 좋습니다.`}
        </p>
        <div className="chip-row" style={{ marginTop: 12 }}>
          {insights.filter((i) => i.status !== '균형').map((i) => (
            <span className={`chip ${i.status === '과다' ? 'warn' : 'gold'}`} key={i.element}>
              {i.element} {i.status} · {i.count}개
            </span>
          ))}
          {insights.every((i) => i.status === '균형') && <span className="chip">다섯 오행 균형</span>}
        </div>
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
                <span className={`status ${i.status}`}>{i.status}</span>
              </div>
              <p>{i.text}</p>
              <span className="balance-basis">{i.basis}</span>
            </div>
          );
        })}
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <div className="eyebrow">보완 포인트</div>
        <p style={{ margin: '8px 0 10px', fontSize: 12.5, lineHeight: 1.75, color: 'var(--ink-soft)' }}>
          부족한 {weakest.element} 기운은 일상에서 조금씩 채울 수 있습니다. 아래는 전통적인 상징에 따른 제안이며, 꼭 지켜야 하는 규칙은 아닙니다.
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
