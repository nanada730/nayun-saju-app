import { useEffect, useMemo, useState } from 'react';
import { computeChart, computeDailyFortune, type BirthInput } from './lib/engine';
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
import type { PremiumId } from './lib/premium';
import type { SajuSub, StoreTarget } from './lib/storefront';
import type { WaitlistProduct } from './lib/waitlist';
import { BRAND, TAGLINE } from './lib/brand';
import { ChartTab } from './components/ChartTab';
import { ElementTab } from './components/ElementTab';
import { TodayTab } from './components/TodayTab';
import { ProfileTab } from './components/ProfileTab';
import { ReadingTab } from './components/ReadingTab';
import { CompatibilityTab } from './components/CompatibilityTab';
import { ProfileForm } from './components/ProfileForm';
import { LegalSheet, type LegalKind } from './components/LegalSheet';
import { HomeTab } from './components/HomeTab';
import { SearchSheet } from './components/SearchSheet';
import { WikiSheet } from './components/WikiSheet';
import { WaitlistSheet } from './components/WaitlistSheet';
import { PremiumSheet } from './components/PremiumSheet';
import { loadPreview, savePreview } from './lib/preview';
import {
  SunHalo,
  IconBook,
  IconChart,
  IconElement,
  IconHeart,
  IconProfile,
  IconSearch,
  IconToday,
} from './components/Icons';

type Tab = 'home' | 'today' | 'saju' | 'compat' | 'profile';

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

const TABS: Array<{ key: Tab; label: string; icon: typeof IconToday }> = [
  { key: 'home', label: '홈', icon: SunHalo },
  { key: 'today', label: '오늘', icon: IconToday },
  { key: 'saju', label: '사주', icon: IconChart },
  { key: 'compat', label: '궁합', icon: IconHeart },
  { key: 'profile', label: '내 정보', icon: IconProfile },
];

const SAJU_TABS: Array<{ key: SajuSub; label: string; icon: typeof IconChart }> = [
  { key: 'chart', label: '명식', icon: IconChart },
  { key: 'reading', label: '풀이', icon: IconBook },
  { key: 'element', label: '오행', icon: IconElement },
];

export default function App() {
  const [profiles, setProfiles] = useState<Profile[]>(() => loadProfiles());
  const [activeId, setActiveId] = useState<string | null>(() => {
    const list = loadProfiles();
    const stored = loadActiveId();
    if (stored && list.some((p) => p.id === stored)) return stored;
    return list[0]?.id ?? null;
  });
  const [tab, setTab] = useState<Tab>('home');
  const [sajuSub, setSajuSub] = useState<SajuSub>('chart');
  const [editing, setEditing] = useState<{ open: boolean; profile: Profile | null }>({ open: false, profile: null });
  const [legal, setLegal] = useState<LegalKind | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [wikiId, setWikiId] = useState<string | null>(null);
  const [waitlistProduct, setWaitlistProduct] = useState<WaitlistProduct | null>(null);
  const [premium, setPremium] = useState<{ id: PremiumId | null } | null>(null);
  const [preview, setPreview] = useState(loadPreview);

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

  const daily = useMemo(() => {
    if (!chart?.ok) return null;
    try {
      return computeDailyFortune(chart.data);
    } catch {
      return null;
    }
  }, [chart]);

  function persist(next: Profile[]) {
    setProfiles(next);
    saveProfiles(next);
  }

  function scrollTop() {
    document.getElementById('main')?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goTab(next: Tab, sub?: SajuSub, anchor?: string) {
    setTab(next);
    if (next === 'saju' && sub) setSajuSub(sub);
    window.requestAnimationFrame(() => {
      const main = document.getElementById('main');
      if (anchor) {
        const el = document.getElementById(anchor);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      main?.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /** 홈·검색에서 오는 모든 이동을 한 곳에서 처리합니다. */
  function navigate(target: StoreTarget) {
    switch (target.kind) {
      case 'tab':
        goTab(target.tab, target.sub, target.anchor);
        break;
      case 'premium':
        if (!chart?.ok) {
          setEditing({ open: true, profile: active });
          return;
        }
        setPremium({ id: target.id });
        break;
      case 'wiki':
        setWikiId(target.id);
        break;
      case 'waitlist':
        setWaitlistProduct(target.product ?? 'all');
        break;
      case 'external':
        window.open(target.href, '_blank', 'noopener,noreferrer');
        break;
    }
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
    goTab('saju', 'chart');
  }

  function handleSwitch(id: string) {
    setActiveId(id);
    saveActiveId(id);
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
    goTab('home');
  }

  function changePreview(v: boolean) {
    setPreview(v);
    savePreview(v);
  }

  const hideNav = editing.open;
  const showChartError = !editing.open && tab !== 'home' && tab !== 'profile' && chart && !chart.ok;

  return (
    <div className="stage">
      <aside className="intro-panel" aria-hidden="false">
        <div className="intro-brand">
          <SunHalo className="intro-moon" style={{ color: '#1E2646' }} />
          <div>
            <p className="eyebrow" style={{ marginBottom: 8 }}>하늘의 징조를 읽는 사주</p>
            <h1 className="intro-title">{BRAND}</h1>
          </div>
        </div>
        <p className="intro-sub">{TAGLINE}</p>
        <img className="intro-art" src="/illustrations/reading.webp" alt="해무리 도사" width={330} height={330} />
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
          <button type="button" className="brand brand-btn" onClick={() => goTab('home')} aria-label={`${BRAND} 홈`}>
            <SunHalo className="brand-mark" style={{ color: '#1E2646' }} />
            <span className="brand-text">
              <span className="brand-name">{BRAND}</span>
              <span className="brand-tag">징조를 읽는 사주</span>
            </span>
          </button>
          <div className="header-actions">
            <button type="button" className="header-icon" aria-label="운세 검색" onClick={() => setSearchOpen(true)}>
              <IconSearch width={20} height={20} />
            </button>
            {active && !editing.open ? (
              <button className="profile-pill" onClick={() => goTab('profile')} aria-label="프로필 전환">
                <span className="pill-dot" />
                {active.name}
              </button>
            ) : (
              <button className="profile-pill empty" onClick={() => setEditing({ open: true, profile: null })} aria-label="사주 정보 입력">
                <span className="pill-dot" />
                사주 입력
              </button>
            )}
          </div>
        </header>

        <main className="app-main" id="main">
          {editing.open && (
            <ProfileForm
              initial={editing.profile}
              allowCancel
              onSave={handleSave}
              onCancel={() => setEditing({ open: false, profile: null })}
            />
          )}

          {!editing.open && tab !== 'home' && tab !== 'profile' && !active && (
            <div className="card empty-state" style={{ marginTop: 12 }}>
              <div className="eyebrow">사주 정보가 필요해요</div>
              <h3>생년월일만 알려 주시면 바로 볼 수 있어요</h3>
              <p>
                시각을 몰라도 세 기둥으로 읽어 드려요. 입력한 정보는 이 기기에만 저장되고 어디로도 보내지
                않아요.
              </p>
              <button className="btn btn-primary" onClick={() => setEditing({ open: true, profile: null })}>
                내 사주 등록하기
              </button>
              <button className="btn btn-ghost" style={{ marginTop: 8 }} onClick={() => goTab('home')}>
                홈 둘러보기
              </button>
            </div>
          )}

          {!editing.open && showChartError && (
            <div className="card" style={{ marginTop: 12 }}>
              <div className="eyebrow">계산이 안 됐어요</div>
              <p className="body-text">{chart && !chart.ok ? chart.message : ''}</p>
              <button className="btn btn-primary btn-block" onClick={() => setEditing({ open: true, profile: active })}>
                생년월일 다시 입력하기
              </button>
            </div>
          )}

          {!editing.open && tab === 'home' && (
            <HomeTab
              activeName={active?.name ?? null}
              daily={daily}
              hasProfile={!!active}
              onNavigate={navigate}
              onStartProfile={() => setEditing({ open: true, profile: null })}
            />
          )}

          {!editing.open && tab === 'today' && chart?.ok && <TodayTab chart={chart.data} />}

          {!editing.open && tab === 'saju' && chart?.ok && (
            <>
              <div className="saju-subnav" role="tablist" aria-label="사주 화면">
                {SAJU_TABS.map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={sajuSub === key}
                    className={`saju-subbtn${sajuSub === key ? ' on' : ''}`}
                    onClick={() => {
                      setSajuSub(key);
                      scrollTop();
                    }}
                  >
                    <Icon width={15} height={15} />
                    {label}
                  </button>
                ))}
              </div>
              {sajuSub === 'chart' && (
                <ChartTab
                  chart={chart.data}
                  profiles={profiles}
                  activeId={active?.id ?? null}
                  onSwitch={handleSwitch}
                  onAdd={() => setEditing({ open: true, profile: null })}
                  onEdit={() => setEditing({ open: true, profile: active })}
                />
              )}
              {sajuSub === 'reading' && <ReadingTab chart={chart.data} />}
              {sajuSub === 'element' && <ElementTab chart={chart.data} />}
            </>
          )}

          {!editing.open && tab === 'compat' && chart?.ok && (
            <CompatibilityTab
              profiles={profiles}
              activeId={active?.id ?? null}
              onAdd={() => setEditing({ open: true, profile: null })}
            />
          )}

          {!editing.open && tab === 'profile' && (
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

          {!editing.open && (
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
          )}
        </main>

        {!(tab === 'home' && !editing.open) && (
          <div className="trust-bar" aria-label="앱 안심 정보">
            <span className="trust-chip">✓ 광고 없음</span>
            <span className="trust-chip">✓ 시각 몰라도 OK</span>
            <span className="trust-chip">✓ 계산 규칙표 v{RULESET_VERSION}</span>
          </div>
        )}

        {legal && <LegalSheet kind={legal} onClose={() => setLegal(null)} />}
        {searchOpen && (
          <SearchSheet
            onClose={() => setSearchOpen(false)}
            onPick={(entry) => {
              setSearchOpen(false);
              navigate(entry.target);
            }}
          />
        )}
        {wikiId && <WikiSheet initialId={wikiId} onClose={() => setWikiId(null)} />}
        {waitlistProduct && <WaitlistSheet product={waitlistProduct} onClose={() => setWaitlistProduct(null)} />}
        {premium && chart?.ok && (
          <PremiumSheet
            input={{ chart: chart.data }}
            initialId={premium.id}
            preview={preview}
            onPreviewChange={changePreview}
            onClose={() => setPremium(null)}
          />
        )}

        {!hideNav && (
          <nav className="bottom-nav" aria-label="주요 화면">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                className="nav-btn"
                aria-current={tab === key ? 'page' : undefined}
                onClick={() => goTab(key)}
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
