/**
 * ViralBank.tsx — 「바이럴 사례 뱅크」
 * 5대 후킹 공식 × 17개 사례. 고르면 릴스 대본(초 단위) · 카드 5장 · 스레드 체인 · 유튜브 메타가
 * 그대로 펼쳐지고, [이 사례로 딸각]으로 바로 패키지를 만듭니다.
 */
import { useMemo, useState } from 'react';
import {
  VIRAL_CASES,
  VIRAL_CATEGORIES,
  categoryOfViral,
  threadClipboard,
  youtubeClipboard,
  type ViralCase,
  type ViralCategoryId,
} from '../lib/viral';
import { Chip } from './ui';

type DetailTab = 'cuts' | 'cards' | 'thread' | 'youtube';

export function ViralBank({
  selectedId,
  onSelect,
  onUse,
  onNotice,
}: {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onUse: (v: ViralCase) => void;
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
}) {
  const [category, setCategory] = useState<ViralCategoryId | 'all'>('all');
  const [keyword, setKeyword] = useState('');
  const [tab, setTab] = useState<DetailTab>('cuts');

  const list = useMemo(() => {
    const q = keyword.trim();
    return VIRAL_CASES.filter((v) => {
      const catOk = category === 'all' || v.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return [v.title, v.hook, v.audience, v.concern, ...v.hashtags].join(' ').includes(q);
    });
  }, [category, keyword]);

  const selected = VIRAL_CASES.find((v) => v.id === selectedId) ?? null;

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotice(`${label}을(를) 복사했어요.`, 'ok');
    } catch {
      onNotice('클립보드에 복사하지 못했어요. 브라우저 권한을 확인해 주세요.', 'warn');
    }
  };

  return (
    <div className="viral">
      <div className="viral__head">
        <div>
          <h2>바이럴 사례 뱅크</h2>
          <p>
            인스타·스레드·릴스·유튜브에서 검증된 5가지 후킹 공식으로 만든 {VIRAL_CASES.length}개 사례.
            고르면 대본·카드·글·메타가 그대로 나옵니다.
          </p>
        </div>
        <div className="viral__formula">
          <span>첫 1.5초 후킹 15자 이내</span>
          <span>단정·공포 대신 조건문</span>
          <span>명리 용어는 괄호로 쉬운 말</span>
        </div>
      </div>

      <div className="categoryRow">
        <Chip active={category === 'all'} onClick={() => setCategory('all')}>
          전체 <em className="chip__count">{VIRAL_CASES.length}</em>
        </Chip>
        {VIRAL_CATEGORIES.map((cat) => (
          <Chip key={cat.id} active={category === cat.id} onClick={() => setCategory(cat.id)} title={cat.hint}>
            <span className="chip__emoji">{cat.emoji}</span>
            {cat.label}
            <em className="chip__count">{VIRAL_CASES.filter((v) => v.category === cat.id).length}</em>
          </Chip>
        ))}
      </div>

      <div className="searchRow">
        <input
          className="input"
          value={keyword}
          placeholder="사례 검색 (예: 재회, 도화, 부자, 저장)"
          onChange={(event) => setKeyword(event.target.value)}
          aria-label="사례 검색"
        />
        <span className="searchRow__count">{list.length}개 사례</span>
      </div>

      {selected ? (
        <section className="viralDetail" aria-label={`${selected.title} 상세`}>
          <div className="viralDetail__head">
            <div>
              <span className="tag">{categoryOfViral(selected.category).label}</span>
              <h3>{selected.title}</h3>
              <p>{selected.concern}</p>
            </div>
            <div className="viralDetail__actions">
              <button type="button" className="btn btn--ink" onClick={() => onUse(selected)}>
                이 사례로 딸각!
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => onSelect(null)}>
                닫기
              </button>
            </div>
          </div>

          <dl className="viralMeta">
            <div>
              <dt>후킹</dt>
              <dd>“{selected.hook}” · {selected.hook.length}자</dd>
            </div>
            <div>
              <dt>말 거는 사람</dt>
              <dd>{selected.audience}</dd>
            </div>
            <div>
              <dt>공식</dt>
              <dd>{selected.formula}</dd>
            </div>
          </dl>

          <div className="segTabs" role="tablist" aria-label="사례 산출물">
            {(
              [
                ['cuts', `릴스 대본 ${selected.cuts.length}컷`],
                ['cards', '카드뉴스 5장'],
                ['thread', '스레드 체인'],
                ['youtube', '유튜브 메타'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={`segTabs__btn${tab === key ? ' is-active' : ''}`}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'cuts' ? (
            <ol className="cutList">
              {selected.cuts.map((cut) => (
                <li key={cut.time}>
                  <span className="cutList__time">{cut.time}</span>
                  <span className="cutList__role">{cut.role}</span>
                  <p>{cut.text}</p>
                </li>
              ))}
            </ol>
          ) : null}

          {tab === 'cards' ? (
            <div className="viralCards">
              {selected.cards.map((card, i) => (
                <article key={i} className="viralCard">
                  <span className="viralCard__label">{card.label}</span>
                  <strong>{card.big}</strong>
                  <p>{card.body}</p>
                  <em>{String(i + 1).padStart(2, '0')} / 05</em>
                </article>
              ))}
            </div>
          ) : null}

          {tab === 'thread' ? (
            <div className="copyBox">
              <pre>{threadClipboard(selected)}</pre>
              <button type="button" className="btn btn--ink" onClick={() => copy(threadClipboard(selected), '스레드 체인')}>
                전체 복사
              </button>
            </div>
          ) : null}

          {tab === 'youtube' ? (
            <div className="copyBox">
              <pre>{youtubeClipboard(selected)}</pre>
              <button type="button" className="btn btn--ink" onClick={() => copy(youtubeClipboard(selected), '유튜브 메타')}>
                전체 복사
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="viralGrid">
        {list.map((v) => {
          const cat = categoryOfViral(v.category);
          return (
            <button
              key={v.id}
              type="button"
              className={`viralCardBtn${selectedId === v.id ? ' is-active' : ''}`}
              onClick={() => {
                onSelect(v.id);
                setTab('cuts');
              }}
            >
              <span className="viralCardBtn__top">
                <span className="viralCardBtn__cat">{cat.emoji} {cat.short}</span>
                <span className="viralCardBtn__id">{v.id}</span>
              </span>
              <strong className="viralCardBtn__hook">“{v.hook}”</strong>
              <span className="viralCardBtn__title">{v.title}</span>
              <span className="viralCardBtn__meta">
                {v.cuts.length}컷 · 카드 5장 · 체인 {v.thread.length}개
              </span>
            </button>
          );
        })}
      </div>

      {list.length === 0 ? <p className="empty">조건에 맞는 사례가 없어요. 검색어를 줄이거나 ‘전체’로 바꿔 보세요.</p> : null}
    </div>
  );
}
