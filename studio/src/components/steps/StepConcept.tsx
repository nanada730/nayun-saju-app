/**
 * StepConcept.tsx — 「01 · 컨셉」
 * 10개 카테고리 필터 · 대상/고민 검색 · 40개 컨셉 카드.
 */
import { useMemo, useState } from 'react';
import { CONCEPT_CARDS, CONCEPT_CATEGORIES, searchConcepts } from '../../lib/concepts';
import type { ConceptCard, ConceptCategory, Persona } from '../../lib/types';
import { Chip } from '../ui';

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
