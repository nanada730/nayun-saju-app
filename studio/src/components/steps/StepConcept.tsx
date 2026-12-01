/**
 * StepConcept.tsx — 「01 · 컨셉」
 * 10개 카테고리 필터 · 대상/고민 검색 · 40개 컨셉 카드.
 */
import { useMemo, useState } from 'react';
import { CONCEPT_CARDS, CONCEPT_CATEGORIES, searchConcepts } from '../../lib/concepts';
import type { ConceptCard, ConceptCategory, Persona } from '../../lib/types';
import { Chip } from '../ui';

/** 오늘의 고민 8가지 — 누르면 해당 카테고리·검색어로 바로 좁혀 줍니다. */
const QUICK: { label: string; category: ConceptCategory['id']; keyword?: string }[] = [
  { label: '연애·재회', category: 'breakup' },
  { label: '재물·돈운', category: 'money' },
  { label: '직장·이직', category: 'career' },
  { label: '인간관계', category: 'family' },
  { label: '2027 신년운세', category: 'all', keyword: '2027' },
  { label: '도화살·매력', category: 'all', keyword: '끌림' },
  { label: '띠·일주 시리즈', category: 'all', keyword: '일주' },
  { label: '속마음·궁합', category: 'all', keyword: '연락' },
];

export function StepConcept({
  persona,
  onPick,
}: {
  persona: Persona;
  onPick: (card: ConceptCard) => void;
}) {
  const [category, setCategory] = useState<ConceptCategory['id']>(() => {
    const found = CONCEPT_CARDS.find((c) => c.id === persona.conceptId);
    return found ? found.category : 'all';
  });
  const [keyword, setKeyword] = useState('');

  const cards = useMemo(() => searchConcepts(keyword, category), [keyword, category]);

  return (
    <div className="stack">
      <div className="quickRow" aria-label="오늘의 고민 빠른 선택">
        {QUICK.map((q) => (
          <button
            key={q.label}
            type="button"
            className={`quick${category === q.category && (keyword === (q.keyword ?? '') || !q.keyword) ? ' is-active' : ''}`}
            onClick={() => {
              setCategory(q.category);
              setKeyword(q.keyword ?? '');
            }}
          >
            {q.label}
          </button>
        ))}
      </div>

      <div className="categoryRow">
        {CONCEPT_CATEGORIES.map((cat) => (
          <Chip key={cat.id} active={category === cat.id} onClick={() => setCategory(cat.id)} title={cat.hint}>
            <span className="chip__emoji">{cat.emoji}</span>
            {cat.label}
          </Chip>
        ))}
      </div>

      <div className="searchRow">
        <input
          className="input"
          value={keyword}
          placeholder="대상·고민 검색 (예: 이직, 재회, 부모, 2027)"
          onChange={(event) => setKeyword(event.target.value)}
          aria-label="대상·고민 검색"
        />
        <span className="searchRow__count">{cards.length}개 컨셉</span>
      </div>

      <div className="conceptGrid">
        {cards.map((card) => {
          const active = persona.conceptId === card.id;
          return (
            <button
              key={card.id}
              type="button"
              className={`concept${active ? ' is-active' : ''}`}
              onClick={() => onPick(card)}
            >
              <span className="concept__target">{card.target}</span>
              <strong className="concept__title">{card.title}</strong>
              <span className="concept__concern">{card.concern}</span>
              <span className="concept__tone">
                {card.tone}
                <em>{CONCEPT_CATEGORIES.find((c) => c.id === card.category)?.label}</em>
              </span>
            </button>
          );
        })}
        {cards.length === 0 ? (
          <p className="empty">조건에 맞는 컨셉이 없어요. 검색어를 줄이거나 ‘전체’로 바꿔 보세요.</p>
        ) : null}
      </div>
    </div>
  );
}
