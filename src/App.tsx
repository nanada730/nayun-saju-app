import { useEffect, useMemo, useState } from 'react';
import { computeChart, type BirthInput } from './lib/engine';
import {
  clearAll as clearStorage,
  loadActiveId,
  loadProfiles,
  newId,
  saveActiveId,
  saveProfiles,
  type Profile,
} from './lib/profiles';
import { APP_VERSION, RULESET_VERSION } from './lib/version';
import { ChartTab } from './components/ChartTab';
import { ElementTab } from './components/ElementTab';
import { TodayTab } from './components/TodayTab';
import { ProfileTab } from './components/ProfileTab';
import { ReadingTab } from './components/ReadingTab';
import { CompatibilityTab } from './components/CompatibilityTab';
import { ProfileForm } from './components/ProfileForm';
import { LegalSheet, type LegalKind } from './components/LegalSheet';
import { MoonMark, IconChart, IconBook, IconElement, IconToday, IconProfile, IconHeart } from './components/Icons';

type Tab = 'chart' | 'reading' | 'element' | 'today' | 'compat' | 'profile';

/**
 * 이 창의 프로필과 localStorage에 있는 프로필을 합칩니다.
 * 탭(문서)을 두 개 열어 두어도 한쪽 저장이 다른 쪽 프로필을 지우지 않도록,
 * 같은 id는 더 최근 updatedAt을 남기고 모르는 id는 그대로 살립니다.
 */
function mergeProfiles(current: Profile[]): Profile[] {
  const stored = loadProfiles();
  const out = stored.slice();
  for (const p of current) {
    const i = out.findIndex((x) => x.id === p.id);
    if (i >= 0) {
      if ((p.updatedAt ?? 0) >= (out[i].updatedAt ?? 0)) out[i] = p;
    } else {
      out.push(p);
    }
  }
  return out;
}

const TABS: Array<{ key: Tab; label: string; icon: typeof IconChart }> = [
  { key: 'chart', label: '명식', icon: IconChart },
  { key: 'reading', label: '풀이', icon: IconBook },
  { key: 'element', label: '오행', icon: IconElement },
  { key: 'today', label: '오늘', icon: IconToday },
  { key: 'compat', label: '궁합', icon: IconHeart },
  { key: 'profile', label: '프로필', icon: IconProfile },
];

export default function App() {
  const [profiles, setProfiles] = useState<Profile[]>(() => loadProfiles());
  const [activeId, setActiveId] = useState<string | null>(() => {
    const list = loadProfiles();
    const stored = loadActiveId();
    if (stored && list.some((p) => p.id === stored)) return stored;
    return list[0]?.id ?? null;
  });
  const [tab, setTab] = useState<Tab>('chart');
  const [editing, setEditing] = useState<{ open: boolean; profile: Profile | null }>({ open: false, profile: null });
  const [legal, setLegal] = useState<LegalKind | null>(null);

  const active = profiles.find((p) => p.id === activeId) ?? profiles[0] ?? null;

  useEffect(() => {
    if (active && active.id !== activeId) setActiveId(active.id);
  }, [active, activeId]);

  // 같은 앱을 다른 탭·창에서 열어 저장해도 이 창이 바로 따라갑니다.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== null && e.key !== 'nayun-saju.profiles.v1' && e.key !== 'nayun-saju.active.v1') return;
      const list = loadProfiles();
      setProfiles(list);
      const stored = loadActiveId();
      setActiveId((cur) => {
        if (stored && list.some((p) => p.id === stored)) return stored;
        if (cur && list.some((p) => p.id === cur)) return cur;
        return list[0]?.id ?? null;
      });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const chart = useMemo(() => {
    if (!active) return null;
    try {
      return { ok: true as const, data: computeChart(active.input) };
    } catch (e) {
      return { ok: false as const, message: e instanceof Error ? e.message : '계산할 수 없는 날짜입니다.' };
    }
  }, [active?.id, active?.updatedAt]);

  function persist(next: Profile[]) {
    setProfiles(next);
    saveProfiles(next);
  }

  function handleSave(input: BirthInput, existingId: string | null) {
    const now = Date.now();
    const base = mergeProfiles(profiles);
    if (existingId) {
      const next = base.map((p) =>
        p.id === existingId ? { ...p, name: input.name, input, updatedAt: now } : p,
      );
      persist(next);
      setActiveId(existingId);
      saveActiveId(existingId);
    } else {
      const profile: Profile = { id: newId(), name: input.name, input, createdAt: now, updatedAt: now };
      persist([...base, profile]);
      setActiveId(profile.id);
      saveActiveId(profile.id);
    }
    setEditing({ open: false, profile: null });
    setTab('chart');
  }

  function handleSwitch(id: string) {
    setActiveId(id);
    saveActiveId(id);
    if (tab === 'profile') setTab('chart');
  }

  function handleDelete(id: string) {
    const next = mergeProfiles(profiles).filter((p) => p.id !== id);
    persist(next);
    if (activeId === id) {
      const fallback = next[0]?.id ?? null;
      setActiveId(fallback);
      saveActiveId(fallback);
    }
  }

  function handleClearAll() {
    clearStorage();
    setProfiles([]);
    setActiveId(null);
    setTab('chart');
  }

  const showOnboarding = profiles.length === 0 && !editing.open;
  const hideNav = showOnboarding || editing.open;

  return (
    <div className="stage">
      <aside className="intro-panel" aria-hidden="false">
        <MoonMark className="intro-moon" style={{ color: '#1F1C18' }} />
        <div>
          <p className="eyebrow" style={{ marginBottom: 10 }}>달빛 한지 만세력</p>
          <h1 className="intro-title">달빛사주</h1>
        </div>
        <p className="intro-sub">
          만세력으로 내 사주의 네 기둥을 세우고, 오행의 치우침과 오늘의 일진을 근거와 함께 읽는 앱입니다.
        </p>
        <ul className="intro-list">
          <li><span className="dot">1</span><span><b>계산 기준을 숨기지 않아요</b><br />양력·음력, 진태양시, 야자시 관법까지 무엇을 적용했는지 결과 위에 그대로 적습니다.</span></li>
          <li><span className="dot">2</span><span><b>풀이마다 근거가 붙어요</b><br />“왜 이런 말이 나왔는지” 어느 글자·어느 규칙 때문인지 함께 보여 줍니다.</span></li>
          <li><span className="dot">3</span><span><b>기기에만 저장해요</b><br />입력한 생년월일시는 서버로 보내지 않고 이 브라우저에만 남깁니다.</span></li>
        </ul>
        <p className="intro-foot">
          전통 명리학을 참고한 자기성찰용 서비스입니다. 의료·재무 등 중요한 결정을 단정하지 않습니다.<br />
          계산: manseryeok 2.0.0 · 절입표 한국천문연구원 기준
        </p>
      </aside>

      <div className="app-shell">
        <header className="app-header">
          <div className="brand">
            <MoonMark className="brand-mark" style={{ color: '#1F1C18' }} />
            <div className="brand-text">
              <span className="brand-name">달빛사주</span>
              <span className="brand-tag">Dalbit Hanji</span>
            </div>
          </div>
          {active && !editing.open && (
            <button className="profile-pill" onClick={() => setTab('profile')} aria-label="프로필 관리">
              <span style={{ width: 6, height: 6, borderRadius: 99, background: '#B8860B', flex: 'none' }} />
              {active.name}
            </button>
          )}
        </header>

        <main className="app-main" id="main">
          {showOnboarding && (
            <div className="fade-in">
              <section className="hero-card">
                <MoonMark className="hero-moon" style={{ color: '#1F1C18' }} />
                <p className="eyebrow">첫 사주 보기</p>
                <h1>달빛 아래,<br />내 여덟 글자를<br />펼쳐 볼까요</h1>
                <p>생년월일과 태어난 시각만 있으면 됩니다. 시각을 몰라도 세 기둥으로 볼 수 있어요.</p>
                <span className="hero-badge">✓ 시각 몰라도 OK (삼주로 봅니다)</span>
                <ul className="hero-points">
                  <li><span className="mark">·</span>만세력 4기둥 · 십성 · 지장간 · 12운성 · 신살</li>
                  <li><span className="mark">·</span>오행 분포와 치우침 해설</li>
                  <li><span className="mark">·</span>오늘 일진과 내 사주를 맞춘 오늘의 운세</li>
                  <li><span className="mark">·</span>프로필 여러 명 저장하고 탭으로 전환</li>
                </ul>
              </section>
              <div className="section-title">
                <h2>사주 정보 입력</h2>
                <span>이 기기에만 저장</span>
              </div>
              <ProfileForm
                initial={null}
                allowCancel={false}
                onSave={handleSave}
                onCancel={() => setEditing({ open: false, profile: null })}
              />
            </div>
          )}

          {editing.open && (
            <ProfileForm
              initial={editing.profile}
              onSave={handleSave}
              onCancel={() => setEditing({ open: false, profile: null })}
            />
          )}

          {!showOnboarding && !editing.open && (
            <>
              {chart && !chart.ok && (
                <div className="card" style={{ marginTop: 12 }}>
                  <div className="eyebrow">계산 오류</div>
                  <p style={{ fontSize: 13, lineHeight: 1.7, margin: '8px 0 12px' }}>{chart.message}</p>
                  <button className="btn btn-block" onClick={() => setEditing({ open: true, profile: active })}>
                    생년월일 다시 입력
                  </button>
                </div>
              )}
              {chart && chart.ok && tab === 'chart' && (
                <ChartTab
                  chart={chart.data}
                  profiles={profiles}
                  activeId={active?.id ?? null}
                  onSwitch={handleSwitch}
                  onAdd={() => setEditing({ open: true, profile: null })}
                  onEdit={() => setEditing({ open: true, profile: active })}
                />
              )}
              {chart && chart.ok && tab === 'reading' && <ReadingTab chart={chart.data} />}
              {chart && chart.ok && tab === 'element' && <ElementTab chart={chart.data} />}
              {chart && chart.ok && tab === 'today' && <TodayTab chart={chart.data} />}
              {chart && chart.ok && tab === 'compat' && (
                <CompatibilityTab profiles={profiles} activeId={active?.id ?? null} onAdd={() => setEditing({ open: true, profile: null })} />
              )}
              {tab === 'profile' && (
                <ProfileTab
                  profiles={profiles}
                  activeId={active?.id ?? null}
                  onSwitch={handleSwitch}
                  onAdd={() => setEditing({ open: true, profile: null })}
                  onEdit={(p) => setEditing({ open: true, profile: p })}
                  onDelete={handleDelete}
                  onClearAll={handleClearAll}
                  onOpenLegal={setLegal}
                />
              )}

              <footer className="disclaimer">
                <b>전통 명리학 기반 자기성찰·참고용 서비스</b>이며 의료·재무 등 중요 결정을 단정하지 않습니다.
                <div className="source-note">
                  계산 manseryeok 2.0.0 · 절입표 한국천문연구원 기준 · 달빛 한지 톤 · v{APP_VERSION}
                </div>
                <nav className="legal-links" aria-label="약관 및 정책">
                  <button type="button" className="link-btn" onClick={() => setLegal('privacy')}>개인정보처리방침</button>
                  <span aria-hidden="true">·</span>
                  <button type="button" className="link-btn" onClick={() => setLegal('terms')}>이용약관</button>
                </nav>
              </footer>
            </>
          )}
        </main>

        <div className="trust-bar" aria-label="앱 안심 정보">
          <span className="trust-chip">✓ 광고 없음</span>
          <span className="trust-chip">✓ 시각 몰라도 OK</span>
          <span className="trust-chip">✓ 계산 기준 v{RULESET_VERSION}</span>
        </div>

        {legal && <LegalSheet kind={legal} onClose={() => setLegal(null)} />}

        {!hideNav && (
          <nav className="bottom-nav" aria-label="주요 화면">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                className="nav-btn"
                aria-current={tab === key ? 'page' : undefined}
                onClick={() => {
                  setTab(key);
                  document.getElementById('main')?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <Icon />
                {label}
              </button>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
