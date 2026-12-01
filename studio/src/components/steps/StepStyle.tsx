/**
 * StepStyle.tsx — 「03 · 성별·스타일 (VIDEO STYLE)」
 * 성별 · 연령대 · 표현 방식 · 16개 스타일 카테고리 · 스타일 카드.
 */
import { useMemo, useState } from 'react';
import {
  AGE_BANDS,
  MEDIUMS,
  STYLE_CARDS,
  STYLE_CATEGORIES,
  paletteById,
} from '../../lib/styles';
import type { Gender, Medium, Persona, StyleCard } from '../../lib/types';
import { Chip, Field } from '../ui';

export function StepStyle({
  persona,
  update,
  onPickStyle,
}: {
  persona: Persona;
  update: (patch: Partial<Persona>) => void;
  onPickStyle: (card: StyleCard) => void;
}) {
  const [category, setCategory] = useState<string>(() => {
    const found = STYLE_CARDS.find((c) => c.id === persona.styleId);
    return found ? found.categoryId : 'all';
  });

  const cards = useMemo(
    () => (category === 'all' ? STYLE_CARDS : STYLE_CARDS.filter((c) => c.categoryId === category)),
    [category],
  );

  return (
    <div className="stack">
      <div className="grid2">
        <Field label="인물 성별">
          <div className="segRow">
            {(['female', 'male'] as Gender[]).map((g) => (
              <button
                key={g}
                type="button"
                className={`seg${persona.gender === g ? ' is-active' : ''}`}
                onClick={() => update({ gender: g, faceComboId: null })}
              >
                {g === 'female' ? '여성' : '남성'}
              </button>
            ))}
          </div>
        </Field>

        <Field label="연령대">
          <select
            className="input"
            value={persona.ageBand}
            onChange={(event) => update({ ageBand: event.target.value as Persona['ageBand'] })}
          >
            {AGE_BANDS.map((band) => (
              <option key={band.id} value={band.id}>
                {band.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="표현 방식">
        <div className="mediumRow">
          {MEDIUMS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`medium${persona.medium === m.id ? ' is-active' : ''}`}
              onClick={() => update({ medium: m.id as Medium })}
            >
              <strong>{m.label}</strong>
              <span>{m.summary}</span>
            </button>
          ))}
        </div>
      </Field>

      <Field label="인물 스타일" hint={`${STYLE_CATEGORIES.length}개 카테고리 · ${STYLE_CARDS.length}장 카드`}>
        <div className="categoryRow">
          <Chip active={category === 'all'} onClick={() => setCategory('all')}>
            전체
          </Chip>
          {STYLE_CATEGORIES.map((cat) => (
            <Chip key={cat.id} active={category === cat.id} onClick={() => setCategory(cat.id)}>
              <span className="chip__emoji">{cat.emoji}</span>
              {cat.label}
            </Chip>
          ))}
        </div>
      </Field>

      <div className="styleGrid">
        {cards.map((card) => {
          const palette = paletteById(card.paletteId);
          const active = persona.styleId === card.id;
          return (
            <button
              key={card.id}
              type="button"
              className={`stylecard${active ? ' is-active' : ''}`}
              onClick={() => onPickStyle(card)}
            >
              <span
                className="stylecard__swatch"
                style={{
                  background: `linear-gradient(135deg, ${palette.main} 0%, ${palette.sub} 58%, ${palette.point} 100%)`,
                }}
              />
              <span className="stylecard__body">
                <strong>{card.name}</strong>
                <span>{card.summary}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
