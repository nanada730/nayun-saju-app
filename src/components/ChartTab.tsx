import { useState } from 'react';
import type { ChartResult } from '../lib/engine';
import { currentAge, formatBirth, internalRelations } from '../lib/engine';
import { DAY_MASTER, SAL_READING } from '../lib/readings';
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
import { IconEdit, IconPlus } from './Icons';

export function ElementBadge({ element, size = 'sm' }: { element: Element; size?: 'sm' | 'md' }) {
  const meta = ELEMENT_META[element];
  return (
    <span
      className="el-badge"
      style={{
        background: meta.soft,
        color: meta.ink,
        border: `1px solid ${meta.color}33`,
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
  const dm = DAY_MASTER[chart.dayMaster];
  const dmMeta = ELEMENT_META[chart.dayMasterElement];
  const age = currentAge(chart.solar);
  const relations = internalRelations(chart.pillars);
  const sals = Array.from(new Set(chart.pillars.flatMap((p) => p.sals)));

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
            <span className="swatch" style={{ background: p.id === activeId ? '#B8860B' : 'rgba(31,28,24,0.18)' }} />
            {p.name}
          </button>
        ))}
        <button className="profile-chip add" onClick={onAdd}>
          <IconPlus width={13} height={13} /> 추가
        </button>
      </div>

      <div className="card badge-card" style={{ marginTop: 10 }}>
        <div className="badge-head">
          <h3>적용된 계산 기준</h3>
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
        <h2>사주 원국</h2>
        <span>{chart.pillars.length === 4 ? '연 · 월 · 일 · 시' : '연 · 월 · 일 (삼주)'}</span>
      </div>

      <div className="card">
        <div className="pillars" style={{ '--cols': chart.pillars.length } as React.CSSProperties}>
          {chart.pillars.map((p) => (
            <div className={`pillar${p.key === 'day' ? ' is-day' : ''}`} key={p.key} data-pillar={p.key}>
              <div className="pillar-label">{p.label}</div>
              <div className="pillar-god">{p.stemTenGod === '일간' ? '일간' : p.stemTenGod}</div>
              <div className="pillar-hanja">
                <span>{p.stemHanja}</span>
                <span>{p.branchHanja}</span>
              </div>
              <div className="pillar-korean">{p.stem}{p.branch}</div>
              <div style={{ display: 'flex', gap: 3 }}>
                <ElementBadge element={p.stemElement} />
                <ElementBadge element={p.branchElement} />
              </div>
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
              <div className="tiny" style={{ fontSize: 9, color: 'var(--ink-faint)' }}>{BRANCH_ANIMAL[p.branch]}</div>
            </div>
          ))}
        </div>
        <div className="legend">
          <span className="item">여·중·정 = 여기·중기·정기(지장간)</span>
          <span className="item">12운성: 일간 기준 포태법</span>
          <span className="item">신살: 삼합·일간 기준 자체 규칙표</span>
        </div>
      </div>

      <div className="section-title">
        <h2>나의 중심</h2>
        <span>{formatBirth(chart.input)}</span>
      </div>

      <div className="card">
        <div className="dm-card">
          <div className="dm-seal" style={{ background: `linear-gradient(160deg, ${dmMeta.color}, ${dmMeta.ink})` }}>
            {chart.dayMaster === '갑' ? '甲' : chart.dayMaster === '을' ? '乙' : chart.dayMaster === '병' ? '丙' : chart.dayMaster === '정' ? '丁' : chart.dayMaster === '무' ? '戊' : chart.dayMaster === '기' ? '己' : chart.dayMaster === '경' ? '庚' : chart.dayMaster === '신' ? '辛' : chart.dayMaster === '임' ? '壬' : '癸'}
          </div>
          <div className="dm-body">
            <h3 className="dm-title">
              {chart.dayMaster}{chart.dayMasterElement} · {dm.title}
              <small>· {dm.symbol.split(' · ')[1]}</small>
            </h3>
            <div className="dm-keywords">
              {dm.keywords.map((k) => (
                <span className="chip gold" key={k}>{k}</span>
              ))}
            </div>
            <p>{dm.summary}</p>
          </div>
        </div>
        <div className="hairline" />
        <div className="today-block" style={{ paddingTop: 0 }}>
          <h4>강점</h4>
          <p>{dm.strength}</p>
        </div>
        <div className="today-block">
          <h4>조심할 결</h4>
          <p>{dm.shadow}</p>
        </div>
        <button className="btn btn-block" style={{ marginTop: 6 }} onClick={onEdit}>
          <IconEdit width={15} height={15} /> 이 프로필 수정
        </button>
      </div>

      {relations.length > 0 || sals.length > 0 ? (
        <>
          <div className="section-title">
            <h2>명식 안의 관계</h2>
            <span>합·충·형·파·해 / 신살</span>
          </div>
          <div className="card">
            {relations.length > 0 ? (
              <div className="chip-row">
                {relations.map((r) => (
                  <span className={`chip${r.type === '충' || r.type === '형' ? ' warn' : ' gold'}`} key={r.label}>
                    {r.label}
                  </span>
                ))}
              </div>
            ) : (
              <p className="tiny">두드러지는 합·충은 없습니다. 기둥이 서로 부딪히지 않는 편안한 구조입니다.</p>
            )}
            {sals.length > 0 && (
              <>
                <div className="hairline" />
                <div style={{ display: 'grid', gap: 8 }}>
                  {sals.map((s) => (
                    <p key={s} className="tiny" style={{ margin: 0 }}>
                      <b style={{ color: 'var(--ink-soft)' }}>{s}</b> — {SAL_READING[s] ?? ''}
                    </p>
                  ))}
                </div>
              </>
            )}
          </div>
        </>
      ) : null}

      {chart.luck && (
        <>
          <div className="section-title">
            <h2>대운 흐름</h2>
            <span>
              {chart.luck.forward ? '순행' : '역행'} · {chart.luck.startAge}세 시작
            </span>
          </div>
          <div className="card">
            <div className="today-block" style={{ paddingTop: 0 }}>
              <p className="tiny" style={{ margin: 0 }}>
                {chart.luck.forward ? '출생 후 다음' : '출생 전 이전'} 절까지 {chart.luck.startYears}년 {chart.luck.startMonths}개월 {chart.luck.startDays}일 →
                대운수 <b style={{ color: 'var(--ink-soft)' }}>{chart.luck.startAge}</b>. 지금 만 {age}세 기준 현재 대운을 금색으로 표시했습니다.
              </p>
            </div>
            <div className="luck-scroll" style={{ marginTop: 10 }}>
              {chart.luck.pillars.map((p) => {
                const isCurrent = age >= p.age && age < p.age + 10;
                return (
                  <div className={`luck-item${isCurrent ? ' current' : ''}`} key={p.age}>
                    <div className="age">{p.age}세{isCurrent ? ' · 현재' : ''}</div>
                    <div className="gz">{p.korean}</div>
                    <div className="el">{ELEMENT_META[STEM_ELEMENT[p.stem]].hanja}{ELEMENT_META[BRANCH_ELEMENT[p.branch]].hanja}</div>
                  </div>
                );
              })}
            </div>
            <p className="tiny" style={{ marginTop: 4 }}>
              대운은 10년 단위 큰 흐름입니다. 같은 대운 안에서도 해마다 오는 세운에 따라 체감은 달라집니다.
            </p>
          </div>
        </>
      )}

      <div className="section-title">
        <h2>이 이름으로 저장됨</h2>
        <span>탭 한 번으로 전환</span>
      </div>
      <div className="card">
        <div className="chip-row">
          <span className="chip gold">{chart.input.name || '이름 없음'}</span>
          <span className="chip">{chart.input.gender === 'female' ? '여성' : '남성'}</span>
          <span className="chip">{formatBirth(chart.input)}</span>
        </div>
        <p className="tiny" style={{ marginTop: 10 }}>
          저장한 프로필과 입력값은 이 기기 브라우저에만 남습니다. 서버로 보내지 않습니다.
        </p>
      </div>
    </div>
  );
}
