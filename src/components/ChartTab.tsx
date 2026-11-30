import { useState } from 'react';
import type { ChartResult } from '../lib/engine';
import { currentAge, formatBirth, internalRelations } from '../lib/engine';
import { DAY_MASTER, SAL_READING } from '../lib/readings';
import { plainSal } from '../lib/voice';
import {
  BRANCH_ANIMAL,
  BRANCH_ELEMENT,
  ELEMENT_META,
  STEM_ELEMENT,
  type Branch,
  type Element,
  type Stem,
} from '../lib/data';
import type { Profile } from '../lib/profiles';
import { Hero } from './Hero';
import { IconEdit, IconPlus } from './Icons';

export function ElementBadge({ element, size = 'sm' }: { element: Element; size?: 'sm' | 'md' }) {
  const meta = ELEMENT_META[element];
  return (
    <span
      className="el-badge"
      style={{
        background: meta.soft,
        color: meta.ink,
        border: `1px solid ${meta.color}55`,
        fontSize: size === 'md' ? 12 : undefined,
        height: size === 'md' ? 24 : undefined,
        minWidth: size === 'md' ? 26 : undefined,
      }}
      title={`${element}(${meta.hanja})`}
    >
      {element}
    </span>
  );
}

/** 명식 안의 관계를 화면 말로 */
const PLAIN_RELATION: Record<string, string> = {
  육합: '잘 맞아요',
  충: '부딪혀요',
  형: '예민하게 엮여요',
  파: '어긋나요',
  해: '오해가 생겨요',
};

/** 관계 한 줄 설명 — 제목과 설명을 같은 구조로 보여 줍니다. */
const PLAIN_RELATION_NOTE: Record<string, string> = {
  육합: '두 자리가 서로를 도와요. 사람과 일이 부드럽게 이어지는 구조예요.',
  충: '두 자리가 정면으로 부딪혀요. 계획이 바뀌기 쉬우니 여유를 두세요.',
  형: '두 자리가 예민하게 엮여요. 말이 세지지 않게 한 박자 쉬어 가세요.',
  파: '두 자리가 살짝 어긋나요. 약속은 한 번 더 확인하는 게 좋아요.',
  해: '두 자리가 미묘하게 어긋나요. 오해는 그때그때 풀어 두세요.',
};

interface Props {
  chart: ChartResult;
  profiles: Profile[];
  activeId: string | null;
  onSwitch: (id: string) => void;
  onAdd: () => void;
  onEdit: () => void;
}

export function ChartTab({ chart, profiles, activeId, onSwitch, onAdd, onEdit }: Props) {
  const [showRules, setShowRules] = useState(false);
  const [showTech, setShowTech] = useState(false);
  const dm = DAY_MASTER[chart.dayMaster];
  const dmMeta = ELEMENT_META[chart.dayMasterElement];
  const age = currentAge(chart.solar);
  const relations = internalRelations(chart.pillars);
  const sals = Array.from(new Set(chart.pillars.flatMap((p) => p.sals)));
  const isSamju = chart.pillars.length === 3;

  return (
    <div className="fade-in">
      <div className="profile-strip" role="tablist" aria-label="저장한 프로필">
        {profiles.map((p) => (
          <button
            key={p.id}
            className="profile-chip"
            aria-pressed={p.id === activeId}
            onClick={() => onSwitch(p.id)}
          >
            <span className="swatch" style={{ background: p.id === activeId ? '#C9A24D' : 'rgba(30,38,70,0.18)' }} />
            {p.name}
          </button>
        ))}
        <button className="profile-chip add" onClick={onAdd}>
          <IconPlus width={13} height={13} /> 추가
        </button>
      </div>

      <Hero
        image="/illustrations/reading.webp"
        alt="명식을 펼쳐 든 달빛 토끼 도사"
        bubble={isSamju ? '세 기둥(여섯 글자)으로 봤어요' : '이게 네 여덟 글자야'}
        eyebrow={`${chart.input.name || '나'}의 사주 명식`}
        title={<>{dm.title}의 결을{' '}<br />가진 사람이에요</>}
        sub={`${formatBirth(chart.input)} · 만 ${age}세${isSamju ? ' · 시각을 몰라 세 기둥으로 봤어요' : ''}`}
      >
        <div className="hero-chips">
          <span className="hero-chip">중심 글자 {chart.dayMaster}({chart.dayMasterElement})</span>
          <span className="hero-chip">{dm.keywords[0]}</span>
          <span className="hero-chip">{isSamju ? '삼주' : '사주'}</span>
        </div>
      </Hero>

      <div className="section-title">
        <h2>사주 원국</h2>
        <span>{chart.pillars.length === 4 ? '연 · 월 · 일 · 시' : '연 · 월 · 일 (삼주)'}</span>
      </div>

      <div className="card pillars-card">
        <div className="pillars" style={{ '--cols': chart.pillars.length } as React.CSSProperties}>
          {chart.pillars.map((p) => (
            <div className={`pillar${p.key === 'day' ? ' is-day' : ''}`} key={p.key} data-pillar={p.key}>
              <div className="pillar-label">{p.label}</div>
              {showTech && <div className="pillar-god">{p.stemTenGod === '일간' ? '일간' : p.stemTenGod}</div>}
              <div className="pillar-hanja">
                <span>{p.stemHanja}</span>
                <span>{p.branchHanja}</span>
              </div>
              <div className="pillar-korean">{p.stem}{p.branch}</div>
              <div className="pillar-el">
                <ElementBadge element={p.stemElement} />
                <ElementBadge element={p.branchElement} />
              </div>
              <div className="pillar-animal">{BRANCH_ANIMAL[p.branch]}</div>
              {showTech && (
                <>
                  <div className="pillar-hidden">
                    {p.hidden.map((h) => (
                      <div className="hrow" key={h.role + h.stem}>
                        {h.role === '여기' ? '여' : h.role === '중기' ? '중' : '정'} <b>{h.stem}</b> {h.tenGod}
                      </div>
                    ))}
                  </div>
                  <div className="pillar-stage">{p.stage}</div>
                  {p.sals.length > 0 && (
                    <div className="pillar-sals">
                      {p.sals.map((s) => (
                        <span className={`sal${s === '공망' ? ' void' : ''}`} key={s}>{s}</span>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>

        <button className="why-toggle tech-toggle" aria-expanded={showTech} onClick={() => setShowTech((v) => !v)}>
          {showTech ? '명식의 숨은 정보 접기' : '명식의 숨은 정보 보기 (숨은 기운·단계·자리)'}
        </button>
        {showTech && (
          <div className="why-body">
            <ul>
              <li>십성: 내 중심 글자와 다른 글자의 관계를 여덟 가지 이름으로 나눈 것이에요.</li>
              <li>지장간(여·중·정): 지지 안에 숨어 있는 기운을 여기·중기·정기로 나눠 적었어요.</li>
              <li>12운성: 중심 글자 기준으로 그 자리가 얼마나 힘을 받는지 단계로 나타낸 값이에요.</li>
              <li>신살: 삼합과 중심 글자를 기준으로 잡은 특별한 자리예요. 학파마다 조금 달라 참고로만 봐요.</li>
            </ul>
          </div>
        )}
        <p className="tiny pillars-note">
          가운데 금색 테두리가 ‘나’를 뜻하는 일주예요. 글자 아래 작은 배지는 오행(목·화·토·금·수)이에요.
        </p>
      </div>

      <div className="card badge-card" style={{ marginTop: 12 }}>
        <div className="badge-head">
          <h3>적용된 계산 규칙표</h3>
          <button className="badge-toggle" onClick={() => setShowRules((v) => !v)}>
            {showRules ? '접기' : '자세히'}
          </button>
        </div>
        <div className="chip-row">
          {chart.badges.map((b) => (
            <span className="chip" key={b}>{b}</span>
          ))}
        </div>
        {showRules && (
          <ul className="rule-list">
            {chart.ruleNotes.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        )}
        {chart.warnings.length > 0 && (
          <div className="warn-list">
            {chart.warnings.map((w) => (
              <div className="warn-item" key={w}>
                <span aria-hidden="true">!</span>
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="section-title">
        <h2>나의 중심</h2>
        <span>{chart.dayMaster}{chart.dayMasterElement} · {dm.title}</span>
      </div>

      <div className="card">
        <div className="dm-card">
          <div className="dm-seal" style={{ background: `linear-gradient(160deg, ${dmMeta.color}, ${dmMeta.ink})` }}>
            {chart.dayMaster === '갑' ? '甲' : chart.dayMaster === '을' ? '乙' : chart.dayMaster === '병' ? '丙' : chart.dayMaster === '정' ? '丁' : chart.dayMaster === '무' ? '戊' : chart.dayMaster === '기' ? '己' : chart.dayMaster === '경' ? '庚' : chart.dayMaster === '신' ? '辛' : chart.dayMaster === '임' ? '壬' : '癸'}
          </div>
          <div className="dm-body">
            <h3 className="dm-title">
              {chart.dayMaster}{chart.dayMasterElement} · {dm.title}
            </h3>
            <div className="dm-keywords">
              {dm.keywords.map((k) => (
                <span className="chip gold" key={k}>{k}</span>
              ))}
            </div>
            <p>{dm.summary}</p>
          </div>
        </div>
        <div className="soft-block">
          <h4>이런 점이 강해요</h4>
          <p>{dm.strength}</p>
        </div>
        <div className="soft-block">
          <h4>이런 점은 조심해요</h4>
          <p>{dm.shadow}</p>
        </div>
        <div className="tender-note">
          <span aria-hidden="true">🐰</span>
          <p>{dm.note}</p>
        </div>
        <button className="btn btn-block" style={{ marginTop: 12 }} onClick={onEdit}>
          <IconEdit width={15} height={15} /> 이 프로필 수정하기
        </button>
      </div>

      {relations.length > 0 || sals.length > 0 ? (
        <>
          <div className="section-title">
            <h2>명식 안의 관계</h2>
            <span>서로 어떻게 얽혀 있는지</span>
          </div>
          <div className="card">
            {relations.length > 0 || sals.length > 0 ? (
              <ul className="rel-list">
                {relations.map((r) => (
                  <li className="rel-item" key={r.label}>
                    <span className={`rel-kind${r.type === '충' || r.type === '형' ? ' down' : ' up'}`}>
                      {PLAIN_RELATION[r.type] ?? r.type}
                    </span>
                    <div className="rel-body">
                      <b>{r.a} · {r.b}</b>
                      <p>{PLAIN_RELATION_NOTE[r.type] ?? '두 자리가 서로 영향을 줘요.'}</p>
                    </div>
                  </li>
                ))}
                {sals.map((s) => (
                  <li className="rel-item" key={`sal-${s}`}>
                    <span className="rel-kind">{plainSal(s)}</span>
                    <div className="rel-body">
                      <b>{s}</b>
                      <p>{SAL_READING[s] ?? ''}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="body-text">기둥끼리 크게 부딪히는 자리가 없어요. 편안한 구조예요.</p>
            )}
            {(relations.length > 0 || sals.length > 0) && (
              <details className="evidence">
                <summary>왜? (명리 근거 보기)</summary>
                <ul>
                  {relations.map((r) => (
                    <li key={r.label}>{r.label}</li>
                  ))}
                  {sals.length > 0 && <li>명식에 잡힌 신살: {sals.join(', ')}</li>}
                </ul>
              </details>
            )}
          </div>
        </>
      ) : null}

      {chart.luck && (
        <>
          <div className="section-title">
            <h2>대운 흐름</h2>
            <span>10년마다 바뀌는 큰 흐름 · {chart.luck.startAge}세 시작</span>
          </div>
          <div className="card">
            <div className="luck-scroll">
              {chart.luck.pillars.map((p) => {
                const isCurrent = age >= p.age && age < p.age + 10;
                return (
                  <div className={`luck-item${isCurrent ? ' current' : ''}`} key={p.age}>
                    <div className="age">{p.age}세{isCurrent ? ' · 지금' : ''}</div>
                    <div className="gz">{p.korean}</div>
                    <div className="el">{ELEMENT_META[STEM_ELEMENT[p.stem]].hanja}{ELEMENT_META[BRANCH_ELEMENT[p.branch]].hanja}</div>
                  </div>
                );
              })}
            </div>
            <p className="tiny" style={{ marginTop: 8 }}>
              대운은 10년 단위 큰 흐름이에요. 같은 대운 안에서도 해마다 오는 기운에 따라 체감은 달라져요.
              {chart.luck.forward ? ' 순행' : ' 역행'}으로 잡았고, 출생 {chart.luck.forward ? '후 다음' : '전 이전'} 절까지 {chart.luck.startYears}년 {chart.luck.startMonths}개월 {chart.luck.startDays}일을 대운수로 봤어요.
            </p>
          </div>
        </>
      )}

      <div className="card" style={{ marginTop: 12 }}>
        <div className="eyebrow">이 이름으로 저장돼 있어요</div>
        <div className="chip-row" style={{ marginTop: 10 }}>
          <span className="chip gold">{chart.input.name || '이름 없음'}</span>
          <span className="chip">{chart.input.gender === 'female' ? '여성' : '남성'}</span>
          <span className="chip">{formatBirth(chart.input)}</span>
        </div>
        <p className="tiny" style={{ marginTop: 10 }}>
          저장한 프로필과 입력값은 이 기기 브라우저에만 남아요. 서버로 보내지 않아요.
        </p>
      </div>
    </div>
  );
}
