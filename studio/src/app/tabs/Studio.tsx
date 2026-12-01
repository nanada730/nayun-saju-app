/** Studio.tsx — 「AI 컨셉 만들기」: 01 콘셉트 → 02 이름 → 03 성별·스타일 → 04 컬러 → 05 인물 → 06 목소리 */
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useStore } from '../store';
import {
  AGES,
  EXPRESSION_TILES,
  GENDERS,
  PALETTE_FAMILIES,
  PALETTES,
  RENDER_MODES,
  STYLE_PRESETS,
  TONES,
  type Age,
  type Gender,
  type PaletteFamily,
  type RenderMode,
} from '../data/styles';
import { CATEGORIES, conceptsOf, type CategoryId } from '../data/concepts';
import { Icon } from '../icons';
import type { Modal } from '../components/modals';

export function Studio({ open }: { open: (m: Modal) => void }) {
  const { p, set, concept, style, palette, displayName, script, setLines } = useStore();
  const [gen, setGen] = useState<'idle' | 'run' | 'done'>(p.generated ? 'done' : 'idle');
  const [filled, setFilled] = useState(p.generated ? EXPRESSION_TILES.length : 0);
  const [savedNote, setSavedNote] = useState(false);

  useEffect(() => {
    if (gen !== 'run') return;
    const tick = window.setInterval(
      () => setFilled((n) => Math.min(EXPRESSION_TILES.length, n + 1)),
      1100,
    );
    return () => window.clearInterval(tick);
  }, [gen]);

  useEffect(() => {
    if (gen === 'run' && filled >= EXPRESSION_TILES.length) {
      setGen('done');
      set({ generated: true, pickedTile: 'front' });
    }
  }, [gen, filled]);

  const startGen = () => {
    setFilled(0);
    set({ generated: false });
    setGen('run');
    window.setTimeout(
      () => document.getElementById('step-05')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      150,
    );
  };

  return (
    <div className="main-inner">
      <div className="page-head">
        <h2>AI 컨셉 만들기</h2>
        <p>콘셉트 하나를 고르면, 인물 · 대본 · 자막까지 한 번에 만들어집니다.</p>
      </div>

      {/* 내 인물 */}
      <section className="card">
        <div className="sec-head" style={{ paddingBottom: 10 }}>
          <b>내 인물</b>
          <span className="hint">보관함 {3}명</span>
          <span className="spacer" />
          <a className="link" href="#step-05" onClick={(e) => e.preventDefault()}>
            보관함 3명 보기
          </a>
          <a className="link" href="#step-05" onClick={(e) => e.preventDefault()}>
            사연 인물 만들기
          </a>
          <button
            className="btn"
            onClick={() => {
              setSavedNote(true);
              window.setTimeout(() => setSavedNote(false), 1800);
            }}
          >
            <Icon name="plus" size={14} />
            인물 저장
          </button>
          {savedNote && <span className="help ok">보관함에 저장했습니다</span>}
        </div>
      </section>

      {/* 01 콘셉트 */}
      <Section
        title="콘셉트"
        hint="콘셉트를 골라 주세요"
        chosen={p.name}
        right={
          <span className="tiny muted">
            {concept.covers.length}개 항목 · {p.category === 'all' ? '전체' : CATEGORIES.find((c) => c.id === p.category)?.label}
          </span>
        }
      >
        <ConceptPicker />
      </Section>

      {/* 02 이름 */}
      <Section title="02 · 이름" hint="인물 이름을 정해 주세요" chosen={p.name}>
        <div className="field">
          <span className="label">최종 닉네임 · 직접 수정 가능</span>
          <div className="dupe-row">
            <input
              className="input"
              value={p.name}
              placeholder="예) 썸에서 연인으로 보살"
              onChange={(e) => set({ name: e.target.value, nameChecked: false })}
            />
            <button className="btn btn-dark" onClick={() => set({ nameChecked: true })} disabled={!p.name.trim()}>
              이 이름으로 중복 확인·확정
            </button>
          </div>
          <span className={`help ${p.nameChecked ? 'ok' : ''}`}>
            {p.nameChecked ? (
              <>
                <Icon name="check" size={13} /> 중복 확인 완료 · 내 인물 이름으로 확정했습니다
              </>
            ) : (
              '확정하면 미리보기와 대본에 이 이름이 그대로 들어갑니다.'
            )}
          </span>
        </div>
        <div className="row">
          <span className="chip ghost">다음: 외형·사진 정하기</span>
          <span className="spacer" />
          <button
            className="btn"
            onClick={() => document.getElementById('step-03')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            다음 단계
            <Icon name="chevron" size={14} style={{ transform: 'rotate(-90deg)' }} />
          </button>
        </div>
      </Section>

      {/* 03 성별·스타일 */}
      <div id="step-03">
        <Section title="03 · 성별·스타일" hint="분위기와 표현 방식을 골라 주세요" chosen={style.name}>
          <p className="step-desc">
            16개 분위기, 129개 스타일에서 골라 보세요. 스타일을 고르면 분위기·의상·배경·조명·얼굴·구도·필터가 함께
            설정됩니다. 얼굴과 이름은 나만의 인물로 만듭니다.
          </p>

          <div className="row2fields">
            <div className="field">
              <span className="label">인물 성별</span>
              <Select
                value={p.gender}
                options={[...GENDERS]}
                onChange={(v) => set({ gender: v as Gender })}
              />
            </div>
            <div className="field">
              <span className="label">인물 연령대</span>
              <Select value={p.age} options={[...AGES]} onChange={(v) => set({ age: v as Age })} />
            </div>
          </div>

          <div className="field">
            <span className="label">실제로 생성될 이미지 표현 방식</span>
            <Select
              value={p.renderMode}
              options={[...RENDER_MODES]}
              onChange={(v) => set({ renderMode: v as RenderMode })}
            />
            <span className="help">표현 방식에 따라 질감·조명·배경이 달라집니다.</span>
          </div>

          <div className="field">
            <span className="label">스타일 갤러리</span>
            <div className="styles-grid">
              {STYLE_PRESETS.map((s) => (
                <div
                  key={s.id}
                  className={`style-card ${p.styleId === s.id ? 'on' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => set({ styleId: s.id })}
                  onKeyDown={(e) => e.key === 'Enter' && set({ styleId: s.id })}
                >
                  <div className="thumb">
                    <img src={s.img} alt={s.name} style={{ filter: s.filter }} />
                  </div>
                  <div className="meta">
                    <span className="tag">{s.tag}</span>
                    <b>{s.name}</b>
                    <span className="ex">예시: {s.example}</span>
                    <button
                      className="big"
                      onClick={(e) => {
                        e.stopPropagation();
                        open({ kind: 'big', img: s.img, title: s.name, sub: `${s.tag} · 예시: ${s.example}` });
                      }}
                    >
                      <Icon name="image" size={12} />
                      이미지 크게 보기
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="label">원하는 인물·의상·배경을 직접 적어 주세요</span>
            <textarea
              className="textarea"
              value={p.customPrompt}
              onChange={(e) => set({ customPrompt: e.target.value })}
            />
          </div>

          <div className="genbar">
            <div>
              <span className="who">
                {p.gender} · {p.age} · {p.renderMode} · {style.name}
              </span>
              <span className="sub">정면 기본 사진과 표정 4종을 만들어 이미지별 API 사용량이 발생합니다.</span>
            </div>
            <span className="spacer" />
            <button className="btn btn-dark btn-lg" style={{ padding: '0 18px' }} onClick={startGen} disabled={gen === 'run'}>
              <Icon name="spark" size={15} />
              {gen === 'run' ? '생성 중…' : 'AI 인물 사진 생성'}
            </button>
          </div>
        </Section>
      </div>

      {/* 04 컬러 */}
      <Section title="04 · PERSONAL COLOR" hint="대표색 하나로 완성하는 나만의 배색" chosen={p.colorMode === 'keep' ? '원본 유지' : palette.name}>
        <p className="step-desc">
          스타일의 색감·조명은 그대로 두고, 대표색 하나로 배색을 다시 맞춥니다. 색상 코드와 함께 원하는 룩을 바로
          확인할 수 있습니다.
        </p>
        <div className="row2fields">
          <div className="field">
            <span className="label">색 반영 방식</span>
            <Select
              value={COLOR_MODES.find((c) => c.id === p.colorMode)?.label ?? COLOR_MODES[0].label}
              options={COLOR_MODES.map((c) => c.label)}
              onChange={(v) => {
                const next = COLOR_MODES.find((c) => c.label === v);
                set({ colorMode: next?.id ?? 'keep' });
              }}
            />
          </div>
          <div className="field">
            <span className="label">선택한 팔레트</span>
            <div className="input row" style={{ height: 38, gap: 8 }}>
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 5,
                  background: palette.hex,
                  display: 'inline-block',
                  border: '1px solid rgba(0,0,0,.06)',
                }}
              />
              <span style={{ fontSize: 12 }}>
                {palette.name} · {palette.code}
              </span>
            </div>
          </div>
        </div>

        <div className="chips">
          {(['전체', ...PALETTE_FAMILIES] as (PaletteFamily | '전체')[]).map((f) => (
            <button key={f} className={`chip ${p.family === f ? 'on' : ''}`} onClick={() => set({ family: f })}>
              {f}
            </button>
          ))}
        </div>

        <div className="palette-grid">
          {PALETTES.filter((x) => p.family === '전체' || x.family === p.family).map((x) => (
            <button
              key={x.id}
              className={`palette ${p.paletteId === x.id ? 'on' : ''}`}
              onClick={() => set({ paletteId: x.id, colorMode: 'recolor' })}
            >
              <span className="sw" style={{ background: x.hex }} />
              <b>{x.name}</b>
              <span>{x.code}</span>
              <span className="note">{x.note}</span>
            </button>
          ))}
        </div>

        <div className="note-banner">
          <Icon name="spark" size={15} />
          <span>
            배색을 바꾸면 오른쪽 미리보기에 바로 반영됩니다. 마음에 드는 조합은 인물과 함께 저장됩니다.
          </span>
        </div>
      </Section>

      {/* 05 인물 */}
      <div id="step-05">
        <Section
          title="05 · 인물 표정"
          hint="정면 기본 + 표정 4종"
          chosen={p.generated ? (EXPRESSION_TILES.find((t) => t.id === p.pickedTile)?.label ?? '정면·기본') : '아직 생성 전'}
        >
          <p className="step-desc">
            같은 인물에서 파생되는 표정을 만들어, 정면과 표정 4종 사진이 모두 생성됩니다. 완료된 표정은 다시 생성하지
            않고 보관합니다.
          </p>
          <div className="tiles">
            {EXPRESSION_TILES.map((t, i) => {
              const ready = gen === 'done' || i < filled;
              return (
                <button
                  key={t.id}
                  className={`tile ${p.pickedTile === t.id ? 'on' : ''}`}
                  onClick={() => ready && set({ pickedTile: t.id })}
                  disabled={!ready}
                >
                  {ready ? (
                    <img
                      src={t.img}
                      alt={t.label}
                      style={{ filter: p.colorMode === 'keep' ? undefined : palette.filter }}
                    />
                  ) : (
                    <span className="empty">{gen === 'run' ? '생성 중' : '준비 전'}</span>
                  )}
                  <span className="cap">{ready ? t.label : '준비 전'}</span>
                </button>
              );
            })}
          </div>
          <div className="progress">
            <i style={{ width: `${(filled / EXPRESSION_TILES.length) * 100}%` }} />
          </div>
          <div className="row">
            <span className="help">
              {gen === 'run'
                ? '표정 5종을 만들고 있습니다…'
                : gen === 'done'
                  ? '생성 완료 · 마음에 드는 표정을 고르고 확정해 주세요.'
                  : '03단계에서 「AI 인물 사진 생성」을 누르면 표정 5종이 만들어집니다.'}
            </span>
            <span className="spacer" />
            <button className="btn" onClick={startGen} disabled={gen === 'run'}>
              {gen === 'done' ? '다시 생성' : '생성하기'}
            </button>
            <button
              className="btn btn-dark"
              disabled={gen !== 'done'}
              onClick={() => document.getElementById('step-06')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              이 표정으로 확정
            </button>
          </div>
        </Section>
      </div>

      {/* 06 말투·목소리 */}
      <div id="step-06">
        <Section title="06 · 말투·목소리" hint="대본과 목소리를 맞춰 주세요" chosen={TONES.find((t) => t.id === p.tone)?.name}>
          <div className="chips">
            {TONES.map((t) => (
              <button
                key={t.id}
                className={`chip ${p.tone === t.id ? 'on' : ''}`}
                onClick={() => {
                  set({ tone: t.id });
                  setLines(null);
                }}
                title={t.desc}
              >
                {t.name}
              </button>
            ))}
          </div>

          <div className="script-box">
            {script.map((line, i) => (
              <div key={i} className="script-line">
                <i>{i + 1}</i>
                <span>{line}</span>
              </div>
            ))}
          </div>

          <div className="row">
            <button className="btn" onClick={() => open({ kind: 'subtitle' })}>
              <Icon name="sliders" size={14} />
              자막 넣기·문구 수정
            </button>
            <button className="btn" onClick={() => setLines(null)}>
              <Icon name="spark" size={14} />
              대본 다시 쓰기
            </button>
            <span className="spacer" />
            <button className="btn btn-dark" onClick={() => open({ kind: 'reels' })}>
              <Icon name="film" size={14} />
              릴스 만들기
            </button>
          </div>

          <div className="note-banner">
            <Icon name="mic" size={15} />
            <span>
              목소리는 브라우저의 한국어 음성으로 미리 들을 수 있습니다. 「릴스 만들기」에서 목소리·속도를 정하고
              세로 영상으로 내려받으세요.
            </span>
          </div>
        </Section>
      </div>

    </div>
  );
}

function Section({
  title,
  hint,
  chosen,
  right,
  children,
}: {
  title: string;
  hint?: string;
  chosen?: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <section className="card">
      <button className={`sec-head ${open ? '' : 'closed'}`} onClick={() => setOpen((v) => !v)}>
        <Icon name="chevron" size={15} className="caret" />
        <b>{title}</b>
        {hint && <span className="hint">{hint}</span>}
        <span className="spacer" />
        {right}
        {chosen && <span className="chosen">{chosen}</span>}
      </button>
      {open && <div className="sec-body">{children}</div>}
    </section>
  );
}

const COLOR_MODES: { id: 'keep' | 'recolor' | 'custom' | 'ai'; label: string }[] = [
  { id: 'keep', label: '정면 인물 사진 그대로' },
  { id: 'recolor', label: '대표색으로 재배색' },
  { id: 'custom', label: '커스텀 팔레트' },
  { id: 'ai', label: 'AI 색·조명 추출' },
];

function ConceptPicker() {
  const { p, set, concept } = useStore();
  const [showAll, setShowAll] = useState(false);
  const list = conceptsOf(p.category, p.query);
  const shown = showAll ? list : list.slice(0, 8);

  return (
    <div className="step-block">
      <div className="step-title">
        <Icon name="chevron" size={14} />
        <b>01 · 누구의 고민을 풀어 줄까요?</b>
        <span className="count">· {p.category === 'all' ? '310' : list.length}개 콘셉트</span>
      </div>
      <p className="step-desc">
        10개 카테고리마다 30개 이상 준비됐습니다. 한 사람의 구체적인 고민을 먼저 골라 보세요.
      </p>

      <div className="chips">
        <button className={`chip ${p.category === 'all' ? 'on' : ''}`} onClick={() => set({ category: 'all' })}>
          전체
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            className={`chip ${p.category === c.id ? 'on' : ''}`}
            onClick={() => set({ category: c.id as CategoryId })}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="search-box">
        <Icon name="search" size={15} />
        <input
          className="input"
          placeholder="대상·고민 검색   예) 연애운, 소개팅, 이직"
          value={p.query}
          onChange={(e) => set({ query: e.target.value })}
        />
      </div>

      <span className="tiny muted">
        {list.length}개 콘셉트 · 타깃과 고민을 보고 골라 보세요.
      </span>

      {list.length === 0 ? (
        <div className="empty-block">「{p.query}」에 맞는 콘셉트가 없습니다. 다른 단어로 찾아보세요.</div>
      ) : (
        <div className="cgrid">
          {shown.map((c) => (
            <button
              key={c.id}
              className={`ccard ${concept.id === c.id ? 'on' : ''}`}
              onClick={() => set({ conceptId: c.id, name: c.title, nameChecked: true })}
            >
              <span className="cat">{CATEGORIES.find((x) => x.id === c.cat)?.label}</span>
              <h4>{c.title}</h4>
              <p>{c.target}</p>
              <p>{c.worry}</p>
              <p>{c.covers.join(' · ')}</p>
              <p className="q">{c.quote}</p>
              {concept.id === c.id && <span className="pill-on">선택됨</span>}
            </button>
          ))}
        </div>
      )}

      {list.length > 8 && (
        <button className="btn more" onClick={() => setShowAll((v) => !v)}>
          {showAll ? '접기' : `${list.length - 8}개 더 보기`}
          <Icon name="chevron" size={13} style={{ transform: showAll ? 'rotate(180deg)' : 'none' }} />
        </button>
      )}
    </div>
  );
}

function Select({
  value,
  options,
  onChange,
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  return (
    <div className="select" ref={box}>
      <button className="select-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        {value}
        <Icon name="chevron" size={14} />
      </button>
      {open && (
        <div className="select-list" role="listbox">
          {options.map((o) => (
            <button
              key={o}
              role="option"
              aria-selected={o === value}
              className={`select-opt ${o === value ? 'on' : ''}`}
              onClick={() => {
                onChange(o);
                setOpen(false);
              }}
            >
              {o === value && <Icon name="check" size={13} />}
              {o}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
