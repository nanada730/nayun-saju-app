import { useEffect, useMemo, useState } from 'react';
import type { ChartResult } from '../lib/engine';
import { computeChart } from '../lib/engine';
import {
  COMPAT_TIER_GUIDE,
  compatibility,
  type CompatTier,
} from '../lib/forecast';
import type { Profile } from '../lib/profiles';
import { compatHints } from '../lib/voice';
import { premiumById, type PremiumId } from '../lib/premium';
import { loadPreview, savePreview } from '../lib/preview';
import { compatCardModel } from '../lib/shareCard';
import { Hero } from './Hero';
import { PremiumGate } from './PremiumGate';
import { PremiumSheet } from './PremiumSheet';
import { ShareSheet } from './ShareSheet';
import { IconPlus, IconShare } from './Icons';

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
const TIERS: CompatTier[] = ['잘 맞춰 가는 편', '노력이 필요한 편', '결이 다른 편'];

/** 구간을 말풍선 한 마디로 — 판정이 아니라 안내 */
const TIER_BUBBLE: Record<CompatTier, string> = {
  '잘 맞춰 가는 편': '잘 맞춰 가는 사이예요',
  '노력이 필요한 편': '맞춰 가면 좋아져요',
  '결이 다른 편': '천천히 알아가요',
};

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
  const [shareOpen, setShareOpen] = useState(false);
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [premiumId, setPremiumId] = useState<PremiumId | null>(null);
  const [previewUnlocked, setPreviewUnlocked] = useState(loadPreview);

  function openPremium(id: PremiumId | null) {
    setPremiumId(id);
    setPremiumOpen(true);
  }
  function changePreview(v: boolean) {
    setPreviewUnlocked(v);
    savePreview(v);
  }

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
  const hints = useMemo(
    () => (a && b ? compatHints(a.chart, b.chart, result?.tension ?? []) : null),
    [a?.chart, b?.chart, result?.tension],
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
        <span className="field-help">시각은 몰라도 돼요 — 세 기둥으로 봐요. 저장하지 않고 계산에만 써요.</span>
      </div>
    );
  }

  return (
    <div className="fade-in">
      <Hero
        image="/illustrations/compat.webp"
        alt="마주 앉은 두 마리 토끼"
        bubble={result ? TIER_BUBBLE[result.tier] : '두 사람을 견줘 볼까요?'}
        eyebrow="궁합"
        title={result ? <>{a?.name} × {b?.name}</> : <>두 사람의 케미</>}
        sub={result ? `${result.score}점 · 참고 지수` : '저장한 프로필 두 개를 고르면 바로 볼 수 있어요'}
      />

      <div className="card" style={{ marginTop: 12 }}>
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
          저장된 프로필은 이 기기에만 있어요. 두 사람의 명식도 기기 안에서만 계산하고 어디로도 보내지 않아요.
        </p>
      </div>

      {!result && (
        <div className="card" style={{ marginTop: 12 }}>
          <p className="body-text">
            두 사람의 생년월일을 고르면 궁합 카드가 나타나요. 직접 입력은 시각을 몰라도 세 기둥으로 계산해요.
          </p>
        </div>
      )}

      {result && hints && a && b && (
        <>
          <div className="card compat-result" style={{ marginTop: 12 }}>
            <div className="compat-score-row">
              <div className="compat-names">
                <div className="compat-pair">{a.name} <span>×</span> {b.name}</div>
                <div className="tiny">
                  중심 글자 {a.chart.dayMaster}({a.chart.dayMasterElement}) · {b.chart.dayMaster}({b.chart.dayMasterElement})
                </div>
              </div>
              <div className="compat-score">
                <b>{result.score}</b>
                <span>/100</span>
              </div>
            </div>

            {/* 판정은 읽기 전용 배지 하나로만 보여 줍니다. 점수·구간·요약이 서로 다른 말을 하던 문제를 없앴습니다. */}
            <div className={`compat-verdict-badge ${result.tier === '잘 맞춰 가는 편' ? 'tier-good' : result.tier === '결이 다른 편' ? 'tier-care' : 'tier-calm'}`}>
              <span className="label">두 사람의 결</span>
              <b>{result.tier}</b>
              <span className="tiny">{result.score}점 · 0~100 참고 지수</span>
            </div>
            <p className="tier-guide">{COMPAT_TIER_GUIDE[result.tier]}</p>

            <div className="tier-switch">
              <span className="tier-switch-label">다른 구간 설명 보기</span>              <div className="tier-buttons" role="group" aria-label="다른 구간 설명 보기">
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
                  ‘{tierFocus}’ 구간은 이렇게 읽어요 — 이 궁합의 참고 지수는 {result.tier} {result.score}점이에요.
                </p>
                <p className="tier-guide" style={{ marginTop: 4 }}>{COMPAT_TIER_GUIDE[tierFocus]}</p>
              </div>
            )}
          </div>

          <button className="btn btn-share btn-block" onClick={() => setShareOpen(true)}>
            <IconShare width={15} height={15} /> 인스타 공유 카드 저장
          </button>

          <div className="section-title">
            <h2>두 사람의 실제 모습</h2>
            <span>대화 템포 · 서운함 · 화해</span>
          </div>

          <div className="card hint-card">
            <div className="hint">
              <span className="hint-icon">💬</span>
              <div>
                <b>대화 템포</b>
                <p>{hints.tempo}</p>
              </div>
            </div>
            <div className="hint">
              <span className="hint-icon">💧</span>
              <div>
                <b>서운해지는 포인트</b>
                <p>{hints.hurt}</p>
              </div>
            </div>
            <div className="hint">
              <span className="hint-icon">🤝</span>
              <div>
                <b>화해 팁</b>
                <p>{hints.heal}</p>
              </div>
            </div>
          </div>

          <div className="section-title">
            <h2>잘 맞는 점</h2>
            <span>케미 포인트</span>
          </div>
          <div className="card">
            <ul className="compat-list chem">
              {hints.good.map((text) => (
                <li key={text}>
                  <span className="compat-badge">+</span>
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="section-title">
            <h2>부딪히는 지점</h2>
            <span>미리 알면 줄어요</span>
          </div>
          <div className="card">
            <ul className="compat-list tension">
              {hints.care.map((text) => (
                <li key={text}>
                  <span className="compat-badge">!</span>
                  <span>{text}</span>
                </li>
              ))}
            </ul>
            <details className="evidence">
              <summary>왜? (명리 근거 보기)</summary>
              <ul>
                {result.chemistry.map((c) => (
                  <li key={c.label + c.detail}>{c.label} — {c.detail}</li>
                ))}
                {result.tension.map((c) => (
                  <li key={c.label + c.detail}>{c.label} — {c.detail}</li>
                ))}
                {result.evidence.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </details>
          </div>

          <div className="card" style={{ marginTop: 12 }}>
            <div className="eyebrow">한 줄 정리</div>
            <p className="compat-verdict">{result.summary}</p>
            <p className="tiny" style={{ marginTop: 10 }}>
              궁합은 두 명식의 오행과 지지를 규칙표로 맞춰 본 참고 자료예요. 결혼 날짜나 관계의 성사 여부를 단정하지 않고,
              두 사람의 선택과 노력이 언제나 결과를 바꿔요.
            </p>
          </div>

          <div className="section-title premium-head">
            <h2>프리미엄 리포트</h2>
            <span>목차·분량 먼저 공개</span>
          </div>
          {previewUnlocked && (
            <p className="preview-banner" role="status">
              미리보기가 켜져 있어요 — 리포트를 열면 실제 내용을 볼 수 있어요. 모든 사용자에게 같은 조건으로 열려 있는 검수용 화면이에요.
            </p>
          )}
          <PremiumGate product={premiumById('love', { chart: a.chart, partner: { name: b.name, chart: b.chart } })} input={{ chart: a.chart, partner: { name: b.name, chart: b.chart } }} onOpen={openPremium} />
          <button className="btn btn-block" style={{ marginTop: 4 }} onClick={() => openPremium(null)}>
            프리미엄 리포트 4종 전체 보기
          </button>

          {shareOpen && (
            <ShareSheet
              masked={compatCardModel(a, b, result, hints)}
              named={compatCardModel(a, b, result, hints, { showName: true })}
              partnerNamed={compatCardModel(a, b, result, hints, { showName: true, showPartnerName: true })}
              onClose={() => setShareOpen(false)}
            />
          )}
          {premiumOpen && (
            <PremiumSheet
              input={{ chart: a.chart, partner: { name: b.name, chart: b.chart } }}
              initialId={premiumId}
              preview={previewUnlocked}
              onPreviewChange={changePreview}
              onClose={() => setPremiumOpen(false)}
            />
          )}
        </>
      )}
    </div>
  );
}
