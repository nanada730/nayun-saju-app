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
import { appVersionLabel, RULESET_VERSION } from './lib/version';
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
        <div className="intro-brand">
          <MoonMark className="intro-moon" style={{ color: '#1E2646' }} />
          <div>
            <p className="eyebrow" style={{ marginBottom: 8 }}>달빛 토끼 도사</p>
            <h1 className="intro-title">달빛사주</h1>
          </div>
        </div>
        <p className="intro-sub">
          생년월일만 알려 주면, 여덟 글자와 다섯 기운을 읽어서
          <br />쉬운 말로 이야기해 줄게요.
        </p>
        <img className="intro-art" src="/illustrations/reading.webp" alt="달빛사주 마스코트 달빛 토끼 도사" width={330} height={330} />
        <ul className="intro-list">
          <li><span className="dot">1</span><span><b>어려운 말 없이</b><br />비견·식신 같은 말은 접어 두고, 일상 말로 풀어 써요.</span></li>
          <li><span className="dot">2</span><span><b>궁금하면 근거까지</b><br />“왜 이런 말이 나왔는지” 접어서 함께 보여 줘요.</span></li>
          <li><span className="dot">3</span><span><b>기기에만 저장</b><br />생년월일시는 서버로 보내지 않아요.</span></li>
        </ul>
        <p className="intro-foot">
          전통 명리학을 참고한 자기성찰용 서비스예요. 의료·재무 같은 중요한 결정을 단정하지 않아요.<br />
          계산: manseryeok 2.0.0 · 절입표 한국천문연구원 기준
        </p>
      </aside>

      <div className="app-shell">
        <header className="app-header">
          <div className="brand">
            <MoonMark className="brand-mark" style={{ color: '#1E2646' }} />
            <div className="brand-text">
              <span className="brand-name">달빛사주</span>
              <span className="brand-tag">달빛 토끼 도사</span>
            </div>
          </div>
          {active && !editing.open && (
            <button className="profile-pill" onClick={() => setTab('profile')} aria-label="프로필 관리">
              <span className="pill-dot" />
              {active.name}
            </button>
          )}
        </header>

        <main className="app-main" id="main">
          {showOnboarding && (
            <div className="fade-in">
              <section className="hero hero-card">
                <div className="hero-text">
                  <p className="hero-eyebrow">첫 사주 보기</p>
                  <h1 className="hero-title">달빛 아래,<br />내 여덟 글자를<br />펼쳐 볼까요</h1>
                  <p className="hero-sub">생년월일만 있으면 돼요. 시각을 몰라도 세 기둥으로 읽어 줄게요.</p>
                  <span className="hero-badge">✓ 시각 몰라도 OK (삼주로 봐요)</span>
                </div>
                <div className="hero-art">
                  <span className="hero-bubble">안녕! 내가 읽어 줄게</span>
                  <span className="hero-photo">
                    <img src="/illustrations/reading.webp" alt="달빛 토끼 도사" width={220} height={220} />
                  </span>
                </div>
              </section>

              <div className="perk-row">
                <span className="perk">🔍 근거 있는 풀이</span>
                <span className="perk">🗓 오늘·30일 운세</span>
                <span className="perk">💞 궁합 비교</span>
              </div>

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
                  <div className="eyebrow">계산이 안 됐어요</div>
                  <p className="body-text">{chart.message}</p>
                  <button className="btn btn-primary btn-block" onClick={() => setEditing({ open: true, profile: active })}>
                    생년월일 다시 입력하기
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
                <b>전통 명리학을 참고한 자기성찰·참고용 서비스</b>예요. 의료·재무 같은 중요한 결정을 단정하지 않아요.
                <div className="source-note">
                  계산 manseryeok 2.0.0 · 절입표 한국천문연구원 기준 · {appVersionLabel}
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
          <span className="trust-chip">✓ 계산 규칙표 v{RULESET_VERSION}</span>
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
                <span className="nav-icon"><Icon /></span>
                <span className="nav-label">{label}</span>
              </button>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
