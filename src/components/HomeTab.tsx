import { useEffect, useRef, useState } from 'react';
import type { DailyFortune } from '../lib/engine';
import { BEST_RANKS, CONCERNS, NEW_RANKS, QUICK_MENU, WIKI, type Concern, type QuickIcon, type RankItem, type StoreTarget } from '../lib/storefront';
import { PREMIUM_PRODUCTS } from '../lib/premium';
import { BRAND, TAGLINE, INSTAGRAM_HANDLE, INSTAGRAM_URL } from '../lib/brand';
import { SunHalo } from './Icons';

interface Props {
  activeName: string | null;
  daily: DailyFortune | null;
  /** 프로필이 없을 때 첫 화면 안내에 씁니다. */
  hasProfile: boolean;
  onNavigate: (target: StoreTarget) => void;
  onStartProfile: () => void;
}

/* ------------------------------------------------------------------ */
/* 배너 3장                                                            */
/* ------------------------------------------------------------------ */

type Banner = {
  id: string;
  eyebrow: string;
  title: string[];
  sub: string;
  cta: string;
  tone: 'night' | 'sun' | 'dawn';
  art: string;
  target: StoreTarget;
};

const BANNERS: Banner[] = [
  {
    id: 'newyear',
    eyebrow: '2027 정미년 · 신년 대운',
    title: ['새해의 큰 흐름을', '먼저 펼쳐 볼까요'],
    sub: '정미년의 결, 열두 달 지도, 좋은 달 셋까지',
    cta: '신년 리포트 보기',
    tone: 'night',
    art: '丁未',
    target: { kind: 'premium', id: 'newyear' },
  },
  {
    id: 'free',
    eyebrow: '오늘만 무료',
    title: ['자정이 지나면', '바뀌는 무료 요약'],
    sub: '오늘의 점수와 힘이 실리는 시간대를 바로 봐요',
    cta: '무료로 보기',
    tone: 'sun',
    art: '100',
    target: { kind: 'tab', tab: 'today' },
  },
  {
    id: 'instagram',
    eyebrow: 'INSTAGRAM · THREADS',
    title: ['@haemuri.saju', '팔로우 이벤트'],
    sub: '오늘의 징조와 새 리포트 소식을 가장 먼저',
    cta: '인스타 열기',
    tone: 'dawn',
    art: '☀',
    target: { kind: 'external', href: INSTAGRAM_URL },
  },
];

/* ------------------------------------------------------------------ */
/* 시계                                                                */
/* ------------------------------------------------------------------ */

function secondsUntilMidnight(now = new Date()): number {
  const kst = new Date(now.getTime() + 9 * 3600 * 1000);
  const passed = kst.getUTCHours() * 3600 + kst.getUTCMinutes() * 60 + kst.getUTCSeconds();
  return 86400 - passed;
}

function clockParts(total: number): [string, string, string] {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [String(h).padStart(2, '0'), String(m).padStart(2, '0'), String(s).padStart(2, '0')];
}

function useMidnightCountdown(): [string, string, string] {
  const [left, setLeft] = useState(() => secondsUntilMidnight());
  useEffect(() => {
    const t = window.setInterval(() => setLeft(secondsUntilMidnight()), 1000);
    return () => window.clearInterval(t);
  }, []);
  return clockParts(left);
}

function todayLabel(): string {
  try {
    return new Intl.DateTimeFormat('ko-KR', {
      month: 'long',
      day: 'numeric',
      weekday: 'long',
      timeZone: 'Asia/Seoul',
    }).format(new Date());
  } catch {
    return '';
  }
}

/* ------------------------------------------------------------------ */
/* 아이콘                                                              */
/* ------------------------------------------------------------------ */

function QuickGlyph({ name, size = 22 }: { name: QuickIcon; size?: number }) {
  const common = {
    viewBox: '0 0 24 24',
    width: size,
    height: size,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (name) {
    case 'sun':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />
        </svg>
      );
    case 'newyear':
      return (
        <svg {...common}>
          <rect x="3.5" y="5.5" width="17" height="15" rx="3" />
          <path d="M8 3.5v4M16 3.5v4M3.5 10h17" />
          <path d="M8 14h3M13 14h3M8 17h3" />
        </svg>
      );
    case 'love':
      return (
        <svg {...common}>
          <path d="M12 20s-7-4.3-7-9.1A4 4 0 0 1 12 7.8a4 4 0 0 1 7 3.1C19 15.7 12 20 12 20Z" />
        </svg>
      );
    case 'money':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="7" rx="7" ry="3.2" />
          <path d="M5 7v5c0 1.8 3.1 3.2 7 3.2s7-1.4 7-3.2V7" />
          <path d="M5 12v5c0 1.8 3.1 3.2 7 3.2s7-1.4 7-3.2v-5" />
        </svg>
      );
    case 'element':
      return (
        <svg {...common}>
          <circle cx="12" cy="5" r="2.4" />
          <circle cx="5" cy="12" r="2.4" />
          <circle cx="19" cy="12" r="2.4" />
          <circle cx="8" cy="19" r="2.4" />
          <circle cx="16" cy="19" r="2.4" />
        </svg>
      );
    case 'luck':
      return (
        <svg {...common}>
          <path d="M3.5 19c3.2 0 3.2-5 6.4-5s3.2 5 6.4 5 4.2-3 4.2-3" />
          <path d="M4 8.5h4M4 5h2.5" />
          <path d="M15.5 4.5l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1 1-2.6Z" />
        </svg>
      );
    case 'book':
      return (
        <svg {...common}>
          <path d="M4 5.2A2.2 2.2 0 0 1 6.2 3H19v15.6H6.2A2.2 2.2 0 0 0 4 20.8V5.2Z" />
          <path d="M4 18.6c0-1.2 1-2.2 2.2-2.2H19" strokeOpacity="0.45" />
          <path d="M8.5 7.5h6M8.5 10.5h4" />
        </svg>
      );
    case 'chart':
      return (
        <svg {...common}>
          <rect x="4" y="3.5" width="16" height="17" rx="3" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </svg>
      );
  }
}

/* ------------------------------------------------------------------ */
/* 홈                                                                  */
/* ------------------------------------------------------------------ */

export function HomeTab({ activeName, daily, hasProfile, onNavigate, onStartProfile }: Props) {
  const [banner, setBanner] = useState(0);
  const [paused, setPaused] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const [concern, setConcern] = useState<Concern['id']>('love');
  const [rankTab, setRankTab] = useState<'best' | 'new'>('best');
  const [h, m, s] = useMidnightCountdown();

  const activeConcern = CONCERNS.find((c) => c.id === concern) ?? CONCERNS[0];
  const ranks: RankItem[] = rankTab === 'best' ? BEST_RANKS : NEW_RANKS;

  // 배너 자동 넘김 — 사용자가 만지면 잠시 멈춥니다.
  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => setBanner((i) => (i + 1) % BANNERS.length), 5200);
    return () => window.clearInterval(t);
  }, [paused]);

  useEffect(() => {
    const track = trackRef.current;
    const card = track?.children[banner] as HTMLElement | undefined;
    if (track && card) track.scrollTo({ left: card.offsetLeft - 16, behavior: 'smooth' });
  }, [banner]);

  function goBanner(i: number) {
    setBanner(((i % BANNERS.length) + BANNERS.length) % BANNERS.length);
  }

  return (
    <div className="home fade-in">
      {/* 오늘 한 줄 */}
      <section className="home-today" aria-label="오늘의 징조">
        <div className="home-today-copy">
          <span className="eyebrow">{todayLabel()} · 오늘의 징조</span>
          {hasProfile && daily ? (
            <>
              <h1 className="home-greeting">
                {activeName ?? '나'}님, 오늘은 <b>{daily.score}점</b>
              </h1>
              <p className="home-greeting-line">{daily.conclusion}</p>
            </>
          ) : (
            <>
              <h1 className="home-greeting">생년월일만 있으면, 시작할 수 있어요</h1>
              <p className="home-greeting-line">시각을 몰라도 세 기둥으로 읽어 드려요. 입력은 이 기기에만 저장돼요.</p>
            </>
          )}
        </div>
        {hasProfile && daily ? (
          <button type="button" className="home-score-ring" onClick={() => onNavigate({ kind: 'tab', tab: 'today' })} aria-label="오늘의 운세 자세히 보기">
            <span className="home-score-num">{daily.score}</span>
            <span className="home-score-unit">점</span>
          </button>
        ) : (
          <button type="button" className="home-start-mini" onClick={onStartProfile}>
            사주 입력
          </button>
        )}
      </section>

      {/* 프로모션 배너 */}
      <section className="promo" aria-label="해무리 소식과 이벤트">
        <div
          className="promo-track"
          ref={trackRef}
          onScroll={(e) => {
            const track = e.currentTarget;
            const first = track.children[0] as HTMLElement | undefined;
            if (!first) return;
            const idx = Math.round(track.scrollLeft / Math.max(1, first.offsetWidth + 10));
            if (idx >= 0 && idx < BANNERS.length && idx !== banner) setBanner(idx);
          }}
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerCancel={() => setPaused(false)}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {BANNERS.map((b, i) => (
            <article className={`promo-card tone-${b.tone}`} key={b.id} aria-hidden={i !== banner}>
              <div className="promo-copy">
                <span className="promo-eyebrow">{b.eyebrow}</span>
                <h2 className="promo-title">
                  {b.title.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </h2>
                <p className="promo-sub">{b.sub}</p>
                {b.target.kind === 'external' ? (
                  <a className="promo-cta" href={INSTAGRAM_URL} target="_blank" rel="noreferrer" tabIndex={i === banner ? 0 : -1}>
                    {b.cta} <span aria-hidden="true">↗</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    className="promo-cta"
                    tabIndex={i === banner ? 0 : -1}
                    onClick={() => onNavigate(b.target)}
                  >
                    {b.cta} <span aria-hidden="true">→</span>
                  </button>
                )}
              </div>
              <div className={`promo-art art-${b.tone}`} aria-hidden="true">
                <span className="promo-halo" />
                <span className="promo-art-text">{b.art}</span>
                {b.tone === 'sun' && (
                  <span className="promo-clock">
                    {h}:{m}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
        <div className="promo-dots" role="tablist" aria-label="배너 선택">
          {BANNERS.map((b, i) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={i === banner}
              aria-label={`${i + 1}번째 배너`}
              className={`promo-dot${i === banner ? ' on' : ''}`}
              onClick={() => goBanner(i)}
            />
          ))}
          <span className="promo-count">
            {banner + 1}/{BANNERS.length}
          </span>
        </div>
      </section>

      {/* 첫 방문 안내 */}
      {!hasProfile && (
        <section className="first-run card" aria-label="처음 오셨다면">
          <img src="/illustrations/reading.webp" alt="해무리 도사" width={78} height={78} />
          <div>
            <span className="eyebrow">처음 오셨다면</span>
            <h3>내 여덟 글자를 먼저 펼쳐 볼까요</h3>
            <p>이름과 생년월일만 있으면 돼요. 1분이면 끝나고, 언제든 지울 수 있어요.</p>
            <button type="button" className="btn btn-primary" onClick={onStartProfile}>
              내 사주 등록하기
            </button>
          </div>
        </section>
      )}

      {/* 퀵 메뉴 */}
      <section className="quick" aria-label="빠른 메뉴">
        <div className="home-section-head">
          <h2>무엇을 볼까요</h2>
          <span>8가지</span>
        </div>
        <div className="quick-grid">
          {QUICK_MENU.map((item, i) => (
            <button
              key={item.id}
              type="button"
              className={`quick-item tone-${i % 4}`}
              onClick={() => onNavigate(item.target)}
            >
              <span className="quick-icon">
                <QuickGlyph name={item.icon} />
              </span>
              <b>{item.label}</b>
              <span className="quick-caption">{item.caption}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 고민별 AI 추천 */}
      <section className="concern" id="concern" aria-label="고민별 AI 추천">
        <div className="home-section-head">
          <h2>고민별 AI 추천</h2>
          <span>지금 마음에 맞춰</span>
        </div>
        <div className="concern-tabs" role="tablist" aria-label="고민 선택">
          {CONCERNS.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={concern === c.id}
              className={`concern-tab${concern === c.id ? ' on' : ''}`}
              onClick={() => setConcern(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
        <p className="concern-line">{activeConcern.line}</p>
        <div className="concern-cards" role="tabpanel" aria-label={`${activeConcern.label} 추천`}>
          {activeConcern.cards.map((card) => (
            <button
              key={card.id}
              type="button"
              className="concern-card"
              onClick={() => onNavigate(card.target)}
            >
              <span className="concern-card-top">
                {card.meta.map((tag) => (
                  <span className="concern-tag" key={tag}>
                    {tag}
                  </span>
                ))}
              </span>
              <b>{card.title}</b>
              <span className="concern-sub">{card.sub}</span>
              <span className="concern-cta">
                {card.cta} <span aria-hidden="true">→</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 랭킹 */}
      <section className="ranks" aria-label="운세 랭킹">
        <div className="home-section-head">
          <h2>운세 랭킹</h2>
          <div className="rank-switch" role="tablist" aria-label="랭킹 종류">
            <button
              type="button"
              role="tab"
              aria-selected={rankTab === 'best'}
              className={rankTab === 'best' ? 'on' : ''}
              onClick={() => setRankTab('best')}
            >
              BEST
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={rankTab === 'new'}
              className={rankTab === 'new' ? 'on' : ''}
              onClick={() => setRankTab('new')}
            >
              NEW
            </button>
          </div>
        </div>
        <ol className="rank-list">
          {ranks.map((item, i) => (
            <li key={item.id}>
              <button type="button" className="rank-row" onClick={() => onNavigate(item.target)}>
                <span className={`rank-no tone-${item.tone}`}>{rankTab === 'best' ? i + 1 : 'N'}</span>
                <span className="rank-body">
                  <span className="rank-title-line">
                    <b>{item.title}</b>
                    {i === 0 && rankTab === 'best' && <span className="rank-hot">인기</span>}
                  </span>
                  <span className="rank-sub">{item.sub}</span>
                  <span className="rank-tags">
                    {item.tags.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </span>
                </span>
                <span className="rank-price">{item.price}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {/* 오늘만 무료 & 할인 */}
      <section className="deal" aria-label="오늘만 무료와 할인">
        <div className="deal-panel">
          <div className="deal-head">
            <div>
              <span className="deal-eyebrow">오늘만 무료 &amp; 할인</span>
              <h2>자정이 지나면 바뀌어요</h2>
            </div>
            <div className="countdown" aria-label={`자정까지 ${h}시간 ${m}분 ${s}초`}>
              <span className="countdown-num">{h}</span>
              <i>:</i>
              <span className="countdown-num">{m}</span>
              <i>:</i>
              <span className="countdown-num">{s}</span>
              <span className="countdown-label">남음</span>
            </div>
          </div>

          <button type="button" className="deal-free" onClick={() => onNavigate({ kind: 'tab', tab: 'today' })}>
            <span className="deal-badge">무료</span>
            <span className="deal-free-body">
              <b>오늘의 운세 요약</b>
              <span>100점 점수와 지금 힘이 실리는 시간대</span>
            </span>
            <span className="deal-arrow" aria-hidden="true">
              →
            </span>
          </button>

          <div className="deal-grid">
            {PREMIUM_PRODUCTS.filter((p) => p.id === 'newyear' || p.id === 'wealth').map((p) => (
              <button
                key={p.id}
                type="button"
                className="deal-card"
                onClick={() => onNavigate({ kind: 'waitlist', product: p.id })}
              >
                <span className="deal-badge soft">오픈 특가</span>
                <b>{p.short}</b>
                <span className="deal-price">{p.priceLabel}</span>
                <span className="deal-note">출시 때 알림 신청 →</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 운세백과 */}
      <section className="wiki" aria-label="해무리 운세백과">
        <div className="home-section-head">
          <h2>해무리 운세백과</h2>
          <span>4편 · 무료</span>
        </div>
        <div className="wiki-grid">
          {WIKI.map((w) => (
            <button
              key={w.id}
              type="button"
              className="wiki-card"
              onClick={() => onNavigate({ kind: 'wiki', id: w.id })}
            >
              <span className="wiki-no">{w.no}</span>
              <b>{w.title}</b>
              <span className="wiki-min">{w.minutes}분 읽기</span>
            </button>
          ))}
        </div>
      </section>

      {/* 브랜드 */}
      <section className="brand-card" aria-label="해무리 소개">
        <SunHalo className="brand-card-mark" />
        <h2>{BRAND}</h2>
        <p className="brand-card-tagline">{TAGLINE}</p>
        <a className="brand-card-handle" href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
          {INSTAGRAM_HANDLE} <span aria-hidden="true">↗</span>
        </a>
        <div className="brand-card-chips">
          <span>광고 없음</span>
          <span>기기에만 저장</span>
          <span>시각 몰라도 OK</span>
        </div>
      </section>
    </div>
  );
}
