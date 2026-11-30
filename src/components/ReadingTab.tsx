import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ChartResult } from '../lib/engine';
import { luckTimeline, nextLuckDday, oneLineConclusion, runSeason, yearFortune } from '../lib/forecast';
import { ELEMENT_META } from '../lib/data';
import { PLAIN_GROUP, PLAIN_TEN_GOD } from '../lib/readings';
import { loveCard, moneyCard, personCard } from '../lib/voice';
import { josa } from '../lib/text';
import { characterChips, characterHeadline } from '../lib/character';
import { PREMIUM_PRODUCTS, type PremiumId } from '../lib/premium';
import { loadPreview, savePreview } from '../lib/preview';
import { personCardModel } from '../lib/shareCard';
import { Hero } from './Hero';
import { PremiumGate } from './PremiumGate';
import { PremiumSheet } from './PremiumSheet';
import { ShareSheet } from './ShareSheet';
import { IconShare } from './Icons';

const GROUP_META: Record<string, { hanja: string; note: string }> = {
  비겁: { hanja: '比劫', note: '나·동료의 힘' },
  식상: { hanja: '食傷', note: '표현·창작의 힘' },
  재성: { hanja: '財星', note: '현실·재물의 힘' },
  관성: { hanja: '官星', note: '책임·질서의 힘' },
  인성: { hanja: '印星', note: '배움·보호의 힘' },
};

/** '왜? (명리 근거 보기)' — 본문에는 용어를 두지 않고 여기에만 담습니다. */
function Why({ items, note, children }: { items: string[]; note?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="why-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? '왜? (근거 접기)' : '왜? (명리 근거 보기)'}
      </button>
      {open && (
        <div className="why-body">
          <ul>
            {items.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
          {note && <p className="tiny">{note}</p>}
          {children}
        </div>
      )}
    </>
  );
}

function QCard({
  no,
  title,
  hint,
  tone,
  id,
  children,
}: {
  no: string;
  title: string;
  hint: string;
  tone: 'emerald' | 'coral' | 'amber' | 'cobalt';
  id?: string;
  children: ReactNode;
}) {
  return (
    <section className={`card q-card tone-${tone}`} id={id}>
      <div className="q-head">
        <span className="q-no">{no}</span>
        <div>
          <h3 className="q-title">{title}</h3>
          <p className="q-hint">{hint}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export function ReadingTab({ chart }: { chart: ChartResult }) {
  const timelineRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = timelineRef.current;
    const current = box?.querySelector('.tl-item.current') as HTMLElement | null;
    if (box && current) {
      box.scrollLeft = Math.max(0, current.offsetLeft - 14);
    }
  }, [chart]);

  const person = personCard(chart);
  const money = moneyCard(chart);
  const love = loveCard(chart);
  const conclusion = oneLineConclusion(chart);
  const season = runSeason(chart);
  const dday = nextLuckDday(chart);
  const timeline = luckTimeline(chart);
  const year = yearFortune(chart);
  const totalGroups = Object.values(chart.groupCounts).reduce((a, b) => a + b, 0) || 1;
  const dmMeta = ELEMENT_META[chart.dayMasterElement];
  const character = characterHeadline(chart);
  const chips = characterChips(chart);
  const [previewUnlocked, setPreviewUnlocked] = useState(loadPreview);
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [premiumId, setPremiumId] = useState<PremiumId | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  function openPremium(id: PremiumId | null) {
    setPremiumId(id);
    setPremiumOpen(true);
  }
  function changePreview(v: boolean) {
    setPreviewUnlocked(v);
    savePreview(v);
  }

  return (
    <div className="fade-in">
      <Hero
        image="/illustrations/reading.webp"
        alt="책을 펼친 해무리 도사"
        bubble="천천히 읽어 봐"
        eyebrow="사주 풀이"
        title={<>네 이야기를<br />해볼게</>}
        sub={`중심 글자 ${chart.dayMaster}(${chart.dayMasterElement}) · ${dmMeta.keyword.join(' · ')}`}
      >
        <p className="conclusion-title">{conclusion}</p>
      </Hero>

      <div className="char-card card">
        <span className="char-emoji" aria-hidden="true">{character.emoji}</span>
        <div className="char-body">
          <span className="eyebrow">내 사주 한 줄 캐릭터</span>
          <h3 className="char-name">{character.name}</h3>
          <p className="char-line">{character.oneLine}</p>
        </div>
      </div>

      <div className="char-chips" aria-label="내 사주 한눈에 보기">
        {chips.map((chip) => (
          <details className="char-chip" key={chip.key}>
            <summary>
              <span className="char-chip-label">{chip.label}</span>
              <b>{chip.value}</b>
            </summary>
            <p>{chip.note}</p>
          </details>
        ))}
      </div>

      <button className="btn btn-share btn-block" onClick={() => setShareOpen(true)}>
        <IconShare width={15} height={15} /> 인스타 공유 카드 저장
      </button>

      <QCard no="1" title="나는 어떤 사람?" hint="겉모습과 속마음, 강점과 약점" tone="emerald">
        <div className="split">
          <div className="split-box">
            <span className="split-label">겉모습</span>
            <p>{person.outside}</p>
          </div>
          <div className="split-box">
            <span className="split-label">속마음</span>
            <p>{person.inside}</p>
          </div>
        </div>
        <div className="q-line strong">
          <b>이런 점이 강해요</b>
          <p>{person.strength}</p>
        </div>
        <div className="q-line weak">
          <b>솔직히, 이건 조심해요</b>
          <p>{person.weakSpot}</p>
        </div>
        <div className="tender-note">
          <span aria-hidden="true">🐰</span>
          <p>{person.note}</p>
        </div>
        <div className="chip-row" style={{ marginTop: 10 }}>
          {person.keywords.map((k) => (
            <span className="chip gold" key={k}>{k}</span>
          ))}
        </div>
        <Why items={person.evidence} note="중심 글자와 오행·십성 분포를 규칙표로 대조해 정리했어요. 같은 명식이면 언제나 같은 문장이 나와요." />
      </QCard>

      <QCard no="2" title="돈과 일, 어떻게 풀릴까?" hint="버는 방식 · 새는 구멍 · 맞는 일" tone="amber">
        <p className="q-lead">{money.title}</p>
        <div className="q-line">
          <b>돈이 모이는 방식</b>
          <p>{money.style}</p>
        </div>
        <div className="q-line weak">
          <b>새기 쉬운 구멍</b>
          <p>{money.leak}</p>
        </div>
        <div className="q-line">
          <b>잘 맞는 일 스타일</b>
          <p>{money.work}</p>
        </div>
        <Why items={money.evidence} note="가장 큰 비중을 차지하는 기운 계열로 돈과 일의 결을 정리했어요. (십성 계열 이름은 근거 표기예요)">
          <div className="why-bars">
            {Object.entries(chart.groupCounts).map(([group, count]) => {
              const meta = GROUP_META[group];
              const pct = (count / totalGroups) * 100;
              return (
                <div className="el-row" key={group} style={{ gridTemplateColumns: '68px 1fr 44px' }}>
                  <div className="el-name" style={{ gap: 4 }}>
                    <span className="hanja" style={{ fontSize: 12, color: 'var(--gold)' }}>{meta.hanja}</span>
                    <span style={{ fontSize: 11.5 }}>{PLAIN_GROUP[group] ?? group}</span>
                  </div>
                  <div className="el-track" style={{ height: 8 }}>
                    <div
                      className="el-fill"
                      style={{ width: `${count === 0 ? 0 : Math.max(6, pct)}%`, background: count > 0 ? 'linear-gradient(90deg, #C9A24Dcc, #C9A24D)' : 'transparent' }}
                    />
                  </div>
                  <div className="el-count">{count}개</div>
                </div>
              );
            })}
          </div>
        </Why>
      </QCard>

      <QCard no="3" title="연애와 인간관계는?" hint="끌리는 사람 · 반복되는 패턴 · 조심할 점" tone="coral">
        <div className="q-line">
          <b>내가 끌리는 사람</b>
          <p>{love.attract}</p>
        </div>
        <div className="q-line">
          <b>관계에서 자주 겪는 패턴</b>
          <p>{love.pattern}</p>
        </div>
        <div className="q-line weak">
          <b>이건 조심하는 게 좋아요</b>
          <p>{love.care}</p>
        </div>
        <div className="soft-block">
          <h4>관계의 리듬</h4>
          <p>{love.rhythm}</p>
        </div>
        <Why
          items={love.evidence}
          note={love.sals.length > 0 ? '신살은 참고로만 봐요. 학파에 따라 채택하는 자리가 달라요.' : undefined}
        >
          {love.sals.length > 0 && (
            <div className="why-bars">
              {love.sals.map((s) => (
                <p key={s.label} className="tiny" style={{ margin: '0 0 6px' }}>
                  <b style={{ color: 'var(--ink-soft)' }}>{s.label}</b> — {s.text}
                </p>
              ))}
            </div>
          )}
        </Why>
      </QCard>

      <QCard no="4" title="대운 & 올해 흐름" hint="지금 달릴 때인지, 다질 때인지" tone="cobalt" id="luck-timeline">
        {season ? (
          <div className={`season-card ${season.label === '달릴 때' ? 'run' : 'rest'}`}>
            <span className="season-badge">{season.label}</span>
            <h4>{season.headline}</h4>
            <p>{season.body}</p>
            <details className="evidence">
              <summary>왜? (명리 근거 보기)</summary>
              <ul>
                {season.evidence.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </details>
          </div>
        ) : (
          <p className="body-text">첫 대운이 시작되기 전이라 아직 큰 흐름은 잡지 않았어요.</p>
        )}

        {dday && (
          <div className="dday-card">
            <div className="eyebrow">다음 흐름까지</div>
            <div className="dday-row">
              <div className="dday-num">{dday.days >= 0 ? `D-${dday.days}` : `D+${Math.abs(dday.days)}`}</div>
              <div>
                <div className="dday-title">{dday.nextAge}세 · {dday.korean} 대운</div>
                <div className="tiny">{dday.targetLabel} 무렵 시작 · {dday.theme}</div>
              </div>
            </div>
            <div className="luck-progress" aria-hidden="true">
              <span style={{ width: `${Math.round(dday.progress * 100)}%` }} />
            </div>
            <p className="tiny" style={{ marginTop: 8 }}>
              {dday.current
                ? `지금은 ${dday.current.age}–${dday.current.age + 10}세 ${dday.current.korean} 대운 · ${Math.round(dday.progress * 100)}% 지났어요.`
                : '첫 대운이 시작되기 전이에요.'}
              {' '}대운은 만 나이 기준 10년이고, 시작일은 생일을 기준으로 어림한 날짜예요.
            </p>
          </div>
        )}

        {timeline && (
          <>
            <div className="timeline" ref={timelineRef}>
              {timeline.items[0]?.age > 0 && (
                <div className="tl-item past">
                  <div className="tl-age">0–{timeline.items[0].age}세</div>
                  <div className="tl-gz">유년</div>
                  <div className="tl-theme">자라는 시기</div>
                </div>
              )}
              {timeline.items.map((item) => (
                <div
                  className={`tl-item${item.isCurrent ? ' current' : ''}${item.isPast ? ' past' : ''}`}
                  key={item.age}
                >
                  <div className="tl-age">{item.age}–{item.endAge}세{item.isCurrent ? ' · 지금' : ''}</div>
                  <div className="tl-gz">{item.korean}</div>
                  <div className="tl-theme">{item.theme}</div>
                </div>
              ))}
            </div>
            <p className="tiny" style={{ marginTop: 8 }}>
              큰 흐름의 첫 글자가 내게 어떤 결인지로 10년 테마를 한 줄로 묶었어요. 해마다 오는 기운에 따라 체감은 달라져요.
            </p>
          </>
        )}
      </QCard>

      <div className="section-title">
        <h2>올해 흐름</h2>
        <span>{year.year}년 · {year.pillar.korean}</span>
      </div>
      <div className="card year-card">
        <div className="year-head">
          <div className="year-hanja">{year.pillar.hanja}</div>
          <div>
            <div className="eyebrow">올해의 카드</div>
            <h3 className="year-title">{year.headline}</h3>
            <div className="chip-row" style={{ marginTop: 6 }}>
              <span className="chip gold">{PLAIN_TEN_GOD[year.tenGod] ?? year.tenGod}</span>
              <span className="chip">{year.score}점</span>
              <span className="chip">{year.theme}</span>
            </div>
          </div>
        </div>
        <ul className="year-points">
          {year.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <details className="evidence">
          <summary>왜? (명리 근거 보기)</summary>
          <ul>
            {year.evidence.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </details>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <div className="eyebrow">한 줄 정리</div>
        <p className="body-text" style={{ marginTop: 8 }}>
          중심 글자 {chart.dayMaster}{josa(chart.dayMaster, '은/는')} {chart.dayMasterElement}의 결을 가진 사람이에요.
          일에서는 ‘{money.title}’ 쪽으로 움직이고, 관계에서는 {love.title}의 리듬을 따라가요.
        </p>
      </div>

      <div className="section-title premium-head">
        <h2>프리미엄 리포트</h2>
        <span>목차·분량 먼저 공개</span>
      </div>
      <p className="premium-intro">
        위의 풀이는 여기서 끝까지 다 보여 드렸어요. 아래 리포트는 그 뒤에 이어지는 <b>심화 내용</b>만 담았어요.
        잠긴 부분은 제목과 분량만 먼저 보여 드려요.
      </p>
      {previewUnlocked && (
        <p className="preview-banner" role="status">
          미리보기가 켜져 있어요 — 리포트를 열면 실제 내용을 볼 수 있어요. 모든 사용자에게 같은 조건으로 열려 있는 검수용 화면이에요.
        </p>
      )}
      {PREMIUM_PRODUCTS.filter((p) => p.id !== 'love').map((p) => (
        <PremiumGate key={p.id} product={p} input={{ chart }} onOpen={openPremium} />
      ))}
      <button className="btn btn-block" style={{ marginTop: 4 }} onClick={() => openPremium(null)}>
        프리미엄 리포트 4종 전체 보기
      </button>

      {shareOpen && (
        <ShareSheet
          masked={personCardModel(chart)}
          named={personCardModel(chart, { showName: true })}
          onClose={() => setShareOpen(false)}
        />
      )}
      {premiumOpen && (
        <PremiumSheet
          input={{ chart }}
          initialId={premiumId}
          preview={previewUnlocked}
          onPreviewChange={changePreview}
          onClose={() => setPremiumOpen(false)}
        />
      )}
    </div>
  );
}
