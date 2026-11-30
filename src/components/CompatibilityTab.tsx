import { useEffect, useMemo, useState } from 'react';
import type { ChartResult } from '../lib/engine';
import { computeChart } from '../lib/engine';
import {
  COMPAT_TIER_GUIDE,
  compatibility,
  type CompatTier,
} from '../lib/forecast';
import type { Profile } from '../lib/profiles';
import { IconPlus } from './Icons';

interface Props {
  profiles: Profile[];
  activeId: string | null;
  onAdd: () => void;
}

type Slot = { kind: 'profile'; id: string } | { kind: 'direct' };

interface DirectPerson {
  name: string;
  year: string;
  month: string;
  day: string;
  gender: 'female' | 'male';
}

const YEARS = Array.from({ length: 111 }, (_, i) => 2030 - i);
const TIERS: CompatTier[] = ['추천', '보류', '비추천'];

function directInput(person: DirectPerson) {
  const y = Number(person.year);
  const m = Number(person.month);
  const d = Number(person.day);
  if (!y || !m || !d) return null;
  try {
    const chart = computeChart({
      name: person.name.trim() || '이름 없음',
      gender: person.gender,
      calendar: 'solar',
      isLeapMonth: false,
      year: y,
      month: m,
      day: d,
      hour: 12,
      minute: 0,
      unknownTime: true,
      placeId: 'seoul',
      trueSolarTime: true,
      dayBoundary: 'midnight',
    });
    return { name: chart.input.name, chart };
  } catch {
    return null;
  }
}

export function CompatibilityTab({ profiles, activeId, onAdd }: Props) {
  const firstProfile = profiles.find((p) => p.id === activeId) ?? profiles[0] ?? null;
  const [slotA, setSlotA] = useState<Slot>(
    firstProfile ? { kind: 'profile', id: firstProfile.id } : { kind: 'direct' },
  );
  const [slotB, setSlotB] = useState<Slot>(() => {
    const other = profiles.find((p) => p.id !== firstProfile?.id);
    return other ? { kind: 'profile', id: other.id } : { kind: 'direct' };
  });
  const [directA, setDirectA] = useState<DirectPerson>({ name: '', year: '', month: '1', day: '1', gender: 'female' });
  const [directB, setDirectB] = useState<DirectPerson>({ name: '', year: '', month: '1', day: '1', gender: 'male' });
  const [tierFocus, setTierFocus] = useState<CompatTier | null>(null);

  function resolve(slot: Slot, direct: DirectPerson) {
    if (slot.kind === 'direct') return directInput(direct);
    const p = profiles.find((x) => x.id === slot.id);
    if (!p) return null;
    try {
      return { name: p.name, chart: computeChart(p.input) };
    } catch {
      return null;
    }
  }

  const a = resolve(slotA, directA);
  const b = resolve(slotB, directB);
  const result = useMemo(
    () => (a && b ? compatibility(a.chart, b.chart, a.name, b.name) : null),
    [a?.chart, b?.chart, a?.name, b?.name],
  );

  useEffect(() => {
    setTierFocus(null);
  }, [result?.score, result?.tier]);

  function slotSelect(
    slot: Slot,
    setSlot: (s: Slot) => void,
    label: string,
  ) {
    return (
      <select
        aria-label={label}
        value={slot.kind === 'profile' ? `p:${slot.id}` : 'direct'}
        onChange={(e) => {
          const v = e.target.value;
          setSlot(v === 'direct' ? { kind: 'direct' } : { kind: 'profile', id: v.slice(2) });
        }}
      >
        {profiles.map((p) => (
          <option key={p.id} value={`p:${p.id}`}>{p.name}</option>
        ))}
        <option value="direct">직접 입력</option>
      </select>
    );
  }

  function directForm(
    person: DirectPerson,
    setPerson: (d: DirectPerson) => void,
    prefix: string,
  ) {
    return (
      <div className="direct-form">
        <input
          id={`${prefix}-name`}
          type="text"
          placeholder="이름 (표시용)"
          aria-label={`${prefix === 'ca' ? '첫 번째' : '두 번째'} 사람 이름`}
          value={person.name}
          onChange={(e) => setPerson({ ...person, name: e.target.value })}
          maxLength={20}
        />
        <div className="direct-date">
          <select
            aria-label={`${prefix === 'ca' ? '첫 번째' : '두 번째'} 사람 출생 연도`}
            value={person.year}
            onChange={(e) => setPerson({ ...person, year: e.target.value })}
          >
            <option value="">연도</option>
            {YEARS.map((y) => <option key={y} value={y}>{y}년</option>)}
          </select>
          <select
            aria-label={`${prefix === 'ca' ? '첫 번째' : '두 번째'} 사람 출생 월`}
            value={person.month}
            onChange={(e) => setPerson({ ...person, month: e.target.value })}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <option key={m} value={m}>{m}월</option>)}
          </select>
          <select
            aria-label={`${prefix === 'ca' ? '첫 번째' : '두 번째'} 사람 출생 일`}
            value={person.day}
            onChange={(e) => setPerson({ ...person, day: e.target.value })}
          >
            {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => <option key={d} value={d}>{d}일</option>)}
          </select>
        </div>
        <div className="segment" role="group" aria-label="성별">
          <button type="button" aria-pressed={person.gender === 'female'} onClick={() => setPerson({ ...person, gender: 'female' })}>여성</button>
          <button type="button" aria-pressed={person.gender === 'male'} onClick={() => setPerson({ ...person, gender: 'male' })}>남성</button>
        </div>
        <span className="field-help">시각은 몰라도 됩니다 — 세 기둥(삼주)으로 봅니다. 저장하지 않고 계산에만 씁니다.</span>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <div className="section-title" style={{ marginTop: 10 }}>
        <h2>궁합</h2>
        <span>참고용 · 단정하지 않음</span>
      </div>

      <div className="card">
        <div className="compat-pickers">
          <div className="person-slot">
            <span className="field-label">첫 번째 사람</span>
            {slotSelect(slotA, setSlotA, '궁합 첫 번째 사람')}
            {slotA.kind === 'direct' && directForm(directA, setDirectA, 'ca')}
          </div>
          <div className="compat-divider" aria-hidden="true"><span /></div>
          <div className="person-slot">
            <span className="field-label">두 번째 사람</span>
            {slotSelect(slotB, setSlotB, '궁합 두 번째 사람')}
            {slotB.kind === 'direct' && directForm(directB, setDirectB, 'cb')}
          </div>
        </div>
        {profiles.length < 2 && (
          <button className="btn btn-block" style={{ marginTop: 12 }} onClick={onAdd}>
            <IconPlus width={14} height={14} /> 프로필 추가해서 비교하기
          </button>
        )}
        <p className="tiny" style={{ marginTop: 10 }}>
          저장된 프로필은 이 기기에만 있습니다. 두 사람의 명식을 기기 안에서만 계산하며 어디로도 보내지 않습니다.
        </p>
      </div>

      {!result && (
        <div className="card" style={{ marginTop: 12 }}>
          <p className="tiny" style={{ margin: 0 }}>
            두 사람의 생년월일을 고르면 궁합 카드가 나타납니다. 직접 입력은 시각을 몰라도 세 기둥으로 계산합니다.
          </p>
        </div>
      )}

      {result && a && b && (
        <>
          <div className="card compat-result" style={{ marginTop: 12 }}>
            <div className="compat-score-row">
              <div className="compat-names">
                <div className="compat-pair">{a.name} <span>×</span> {b.name}</div>
                <div className="tiny">
                  일간 {a.chart.dayMaster}({a.chart.dayMasterElement}) · {b.chart.dayMaster}({b.chart.dayMasterElement})
                </div>
              </div>
              <div className="compat-score">
                <b>{result.score}</b>
                <span>/100</span>
              </div>
            </div>

            {/* 판정은 읽기 전용 배지 하나로만 보여 줍니다. 점수·구간·요약이 서로 다른 말을 하던 문제를 없앴습니다. */}
            <div className={`compat-verdict-badge ${result.tier === '추천' ? 'tier-good' : result.tier === '비추천' ? 'tier-care' : 'tier-calm'}`}>
              <span className="label">이 궁합의 참고 지수</span>
              <b>{result.tier}</b>
              <span className="tiny">{result.score}점 · 0~100 참고 지수</span>
            </div>
            <p className="tier-guide">{COMPAT_TIER_GUIDE[result.tier]}</p>

            <div className="tier-switch">
              <span className="tier-switch-label">다른 구간 설명 보기</span>
              <div className="tier-buttons" role="group" aria-label="다른 구간 설명 보기">
                {TIERS.map((tier) => (
                  <button
                    key={tier}
                    className={`tier-btn${tierFocus === tier ? ' active' : ''}${result.tier === tier ? ' computed' : ''}`}
                    aria-pressed={tierFocus === tier}
                    onClick={() => setTierFocus(tierFocus === tier ? null : tier)}
                  >
                    {tier}
                    {result.tier === tier && <span className="tier-mark">이번 궁합</span>}
                  </button>
                ))}
              </div>
            </div>
            {tierFocus && tierFocus !== result.tier && (
              <div className="tier-alt">
                <p className="tier-alt-head">
                  ‘{tierFocus}’ 구간은 이렇게 읽습니다 — 이 궁합의 참고 지수는 {result.tier} {result.score}점입니다.
                </p>
                <p className="tier-guide" style={{ marginTop: 4 }}>{COMPAT_TIER_GUIDE[tierFocus]}</p>
              </div>
            )}
          </div>

          <div className="section-title">
            <h2>케미 포인트</h2>
            <span>오행 보완 · 합</span>
          </div>
          <div className="card">
            {result.chemistry.length === 0 ? (
              <p className="tiny" style={{ margin: 0 }}>두드러지는 합이나 보완점이 없습니다. 담담하게 지나가는 조합입니다.</p>
            ) : (
              <ul className="compat-list chem">
                {result.chemistry.map((c) => (
                  <li key={c.label + c.detail}>
                    <span className="compat-badge">+</span>
                    <span><b>{c.label}</b><br />{c.detail}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="section-title">
            <h2>갈등 포인트</h2>
            <span>충 · 형 · 파 · 해</span>
          </div>
          <div className="card">
            {result.tension.length === 0 ? (
              <p className="tiny" style={{ margin: 0 }}>부딪히는 자리가 크지 않습니다. 그래도 서로의 속도는 확인해 보세요.</p>
            ) : (
              <ul className="compat-list tension">
                {result.tension.map((c) => (
                  <li key={c.label + c.detail}>
                    <span className="compat-badge">!</span>
                    <span><b>{c.label}</b><br />{c.detail}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card" style={{ marginTop: 12 }}>
            <div className="eyebrow">한 줄 판정</div>
            <p className="compat-verdict">{result.summary}</p>
            <details className="evidence">
              <summary>점수 계산 근거 보기</summary>
              <ul>
                {result.evidence.map((e) => <li key={e}>{e}</li>)}
              </ul>
            </details>
            <p className="tiny" style={{ marginTop: 10 }}>
              궁합은 두 명식의 오행·합충을 규칙표로 대조한 참고 자료입니다. 결혼 날짜나 관계의 성사 여부를 단정하지 않으며,
              두 사람의 선택과 노력이 언제나 결과를 바꿉니다.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
