/**
 * ReelControls.tsx — 릴스 편집기 조각들 (대문글/자막 꾸미기 · 컷별 표정 · CTA · 장면/움직임).
 * 우측 미리보기(작게)와 릴스 편집기(크게)가 같은 조각을 함께 씁니다.
 */
import {
  CTA_TEMPLATES,
  DEFAULT_KEYWORDS,
  FONT_OPTIONS,
  MOTIONS,
  SCENES,
  SKIN_OPTIONS,
  ctaLine,
  type FontKey,
  type MotionKey,
  type ReelEdit,
  type SceneKey,
  type TextCard,
  type TextSkin,
} from '../../lib/editor';
import type { ExpressionKey } from '../../lib/types';
import { EXPRESSIONS } from '../../lib/styles';
import { EXPRESSION_BADGE } from '../../render/motion';

export type TextKey = 'hook' | 'sub';

const COLORS = ['#FFFDF7', '#141B30', '#F3C770', '#FFD9A8', '#B24A66', '#7CF0D2'];

function cardOf(edit: ReelEdit, key: TextKey): TextCard {
  return key === 'hook' ? edit.hook : edit.sub;
}

export function ReelTextControls({
  edit,
  onChange,
  selected,
  onSelect,
}: {
  edit: ReelEdit;
  onChange: (next: ReelEdit) => void;
  selected: TextKey;
  onSelect: (key: TextKey) => void;
}) {
  const card = cardOf(edit, selected);
  const patch = (value: Partial<TextCard>) => {
    const next = { ...card, ...value };
    onChange(selected === 'hook' ? { ...edit, hook: next } : { ...edit, sub: next });
  };
  const preset = (value: 'top' | 'middle' | 'bottom') => {
    patch({ y: value === 'top' ? 0.152 : value === 'middle' ? 0.5 : 0.792 });
  };

  return (
    <div className="reelCtl">
      <div className="reelCtl__tabs" role="tablist" aria-label="꾸밀 문구">
        {(['hook', 'sub'] as TextKey[]).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={selected === key}
            className={`reelCtl__tab${selected === key ? ' is-active' : ''}`}
            onClick={() => onSelect(key)}
          >
            {key === 'hook' ? '대문글 (훅)' : '본문 자막'}
          </button>
        ))}
        <button
          type="button"
          className="reelCtl__reset"
          onClick={() => {
            onChange(
              selected === 'hook'
                ? { ...edit, hook: { ...edit.hook, x: 0.5, y: 0.152, size: 74, font: 'impact', skin: 'outline', width: 0.9, align: 'center' } }
                : { ...edit, sub: { ...edit.sub, x: 0.5, y: 0.792, size: 58, font: 'gothic', skin: 'plate', width: 0.9, align: 'center' } },
            );
          }}
          title="이 문구를 기본 위치·크기로"
        >
          ↺
        </button>
      </div>

      <div className="reelCtl__row">
        <span className="reelCtl__key">폰트</span>
        <div className="reelCtl__chips">
          {FONT_OPTIONS.map((font) => (
            <button
              key={font.key}
              type="button"
              className={`miniChip${card.font === font.key ? ' is-active' : ''}`}
              onClick={() => patch({ font: font.key as FontKey })}
              title={font.hint}
              style={{ fontFamily: font.key === 'myeongjo' ? 'var(--serif)' : undefined }}
            >
              {font.label}
            </button>
          ))}
        </div>
      </div>

      <div className="reelCtl__row">
        <span className="reelCtl__key">크기</span>
        <input
          type="range"
          min={24}
          max={130}
          step={2}
          value={card.size}
          onChange={(event) => patch({ size: Number(event.target.value) })}
          aria-label="글자 크기"
        />
        <span className="reelCtl__value">{card.size}px</span>
      </div>

      <div className="reelCtl__row">
        <span className="reelCtl__key">폭</span>
        <input
          type="range"
          min={0.4}
          max={1}
          step={0.02}
          value={card.width}
          onChange={(event) => patch({ width: Number(event.target.value) })}
          aria-label="줄바꿈 폭"
        />
        <span className="reelCtl__value">{Math.round(card.width * 100)}%</span>
      </div>

      <div className="reelCtl__row">
        <span className="reelCtl__key">스타일</span>
        <div className="reelCtl__chips">
          {SKIN_OPTIONS.map((skin) => (
            <button
              key={skin.key}
              type="button"
              className={`miniChip${card.skin === skin.key ? ' is-active' : ''}`}
              onClick={() => patch({ skin: skin.key as TextSkin })}
            >
              {skin.label}
            </button>
          ))}
        </div>
      </div>

      <div className="reelCtl__row">
        <span className="reelCtl__key">색</span>
        <div className="swatches">
          {COLORS.map((color) => (
            <button
              key={color}
              type="button"
              className={`swatch${card.color === color ? ' is-active' : ''}`}
              style={{ background: color }}
              onClick={() => patch({ color })}
              aria-label={`글자색 ${color}`}
            />
          ))}
          <input type="color" value={card.color} onChange={(event) => patch({ color: event.target.value })} aria-label="글자색 직접 고르기" />
        </div>
      </div>

      <div className="reelCtl__row">
        <span className="reelCtl__key">강조색</span>
        <div className="swatches">
          {COLORS.map((color) => (
            <button
              key={color}
              type="button"
              className={`swatch${card.accent === color ? ' is-active' : ''}`}
              style={{ background: color }}
              onClick={() => patch({ accent: color })}
              aria-label={`강조색 ${color}`}
            />
          ))}
          <input type="color" value={card.accent} onChange={(event) => patch({ accent: event.target.value })} aria-label="강조색 직접 고르기" />
        </div>
      </div>

      <div className="reelCtl__row">
        <span className="reelCtl__key">정렬</span>
        <div className="reelCtl__chips">
          {(['left', 'center', 'right'] as const).map((align) => (
            <button
              key={align}
              type="button"
              className={`miniChip${card.align === align ? ' is-active' : ''}`}
              onClick={() => patch({ align })}
            >
              {align === 'left' ? '왼쪽' : align === 'right' ? '오른쪽' : '가운데'}
            </button>
          ))}
        </div>
      </div>

      <div className="reelCtl__row">
        <span className="reelCtl__key">위치</span>
        <div className="reelCtl__chips">
          <button type="button" className="miniChip" onClick={() => preset('top')}>
            위
          </button>
          <button type="button" className="miniChip" onClick={() => preset('middle')}>
            가운데
          </button>
          <button type="button" className="miniChip" onClick={() => preset('bottom')}>
            아래
          </button>
          <span className="reelCtl__hint">끌어서 옮기기 · 별표로 *강조*</span>
        </div>
      </div>
    </div>
  );
}

export function CutExpressions({
  lines,
  expressions,
  onChange,
  compact = false,
}: {
  lines: string[];
  expressions: ExpressionKey[];
  onChange: (next: ExpressionKey[]) => void;
  compact?: boolean;
}) {
  return (
    <div className={`cutExpr${compact ? ' cutExpr--compact' : ''}`}>
      {lines.map((line, index) => {
        const current = expressions[index] ?? 'neutral';
        const badge = EXPRESSION_BADGE[current];
        return (
          <div className="cutExpr__row" key={`${index}-${line.slice(0, 8)}`}>
            <span className="cutExpr__no">{index + 1}</span>
            <div className="cutExpr__text">
              <span>{line}</span>
              <em style={{ color: badge.color }}>
                {badge.emoji} {badge.label}
              </em>
            </div>
            <div className="cutExpr__chips">
              {EXPRESSIONS.map((def) => (
                <button
                  key={def.key}
                  type="button"
                  className={`exprChip${current === def.key ? ' is-active' : ''}`}
                  onClick={() => onChange(expressions.map((value, i) => (i === index ? def.key : value)))}
                  title={def.hint}
                >
                  {def.label}
                </button>
              ))}
              <button
                type="button"
                className="exprChip exprChip--ghost"
                onClick={() => onChange(expressions.map((value, i) => (i === index ? 'neutral' : value)))}
                hidden
              >
                ·
              </button>
            </div>
          </div>
        );
      })}
      {lines.length === 0 ? <p className="hint">대본이 생기면 컷마다 표정을 고를 수 있어요.</p> : null}
    </div>
  );
}

export function CtaBuilder({ edit, onChange }: { edit: ReelEdit; onChange: (next: ReelEdit) => void }) {
  const set = (value: Partial<ReelEdit['cta']>) => onChange({ ...edit, cta: { ...edit.cta, ...value } });
  return (
    <div className="ctaBuilder">
      <label className="switchRow">
        <input type="checkbox" checked={edit.cta.enabled} onChange={(event) => set({ enabled: event.target.checked })} />
        <span>마지막 컷에 댓글 DM 유도 문구 넣기</span>
      </label>
      <div className="ctaBuilder__row">
        <span className="reelCtl__key">키워드</span>
        <input
          className="input"
          value={edit.cta.keyword}
          maxLength={20}
          onChange={(event) => set({ keyword: event.target.value })}
          placeholder="복권"
        />
        <div className="reelCtl__chips">
          {DEFAULT_KEYWORDS.map((word) => (
            <button key={word} type="button" className={`miniChip${edit.cta.keyword === word ? ' is-active' : ''}`} onClick={() => set({ keyword: word })}>
              {word}
            </button>
          ))}
        </div>
      </div>
      <div className="ctaBuilder__templates">
        {CTA_TEMPLATES.map((template) => (
          <button
            key={template.id}
            type="button"
            className={`ctaTemplate${edit.cta.templateId === template.id ? ' is-active' : ''}`}
            onClick={() => set({ templateId: template.id })}
          >
            {template.build(edit.cta.keyword || '복권')}
          </button>
        ))}
      </div>
      <p className="ctaBuilder__preview">마지막 컷: “{ctaLine(edit.cta)}”</p>
    </div>
  );
}

export function ScenePicker({ edit, onChange }: { edit: ReelEdit; onChange: (next: ReelEdit) => void }) {
  return (
    <div className="sceneRow2">
      {SCENES.map((scene) => (
        <button
          key={scene.key}
          type="button"
          className={`sceneChip${edit.scene === scene.key ? ' is-active' : ''}`}
          onClick={() => onChange({ ...edit, scene: scene.key as SceneKey })}
        >
          <span aria-hidden="true">{scene.emoji}</span>
          <strong>{scene.label}</strong>
          <em>{scene.hint}</em>
        </button>
      ))}
    </div>
  );
}

export function MotionPicker({ edit, onChange }: { edit: ReelEdit; onChange: (next: ReelEdit) => void }) {
  return (
    <div className="motionRow">
      {MOTIONS.map((motion) => (
        <button
          key={motion.key}
          type="button"
          className={`motionChip${edit.motion === motion.key ? ' is-active' : ''}`}
          onClick={() => onChange({ ...edit, motion: motion.key as MotionKey })}
        >
          <strong>{motion.label}</strong>
          <em>{motion.hint}</em>
        </button>
      ))}
      <label className="switchRow">
        <input type="checkbox" checked={edit.showWave} onChange={(event) => onChange({ ...edit, showWave: event.target.checked })} />
        <span>말할 때 음성 파형 보이기</span>
      </label>
    </div>
  );
}
