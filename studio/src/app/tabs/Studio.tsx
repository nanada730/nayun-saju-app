/**
 * Studio.tsx — 「AI 상황 스튜디오」
 *
 * 01 상황 → 02 자동 생성(제목·대본·자막·카드·게시 문구) → 03 이름 →
 * 04 성별·스타일 → 05 컬러 → 06 인물 → 07 말투·목소리
 *
 * 상황 하나를 고르면 02가 통째로 만들어지고, 03~07은 그 상황에 맞는 값으로
 * 미리 채워져 있습니다. (elua.kr의 '상황 입력 → 풀이' 흐름을 판매자용으로 옮긴 것)
 */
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
import { SituationPicker } from '../components/SituationPicker';
import { KitPanel } from '../components/KitPanel';
import { WeekPlanner } from '../components/WeekPlanner';
import { CHIRP_VOICES, aacWorks, previewLine } from '../lib/tts';
import { Icon } from '../icons';
import type { Modal } from '../components/modals';

export function Studio({ open }: { open: (m: Modal) => void }) {
  const { p, set, style, palette, displayName, script, setLines, kit, situation } = useStore();
  const [gen, setGen] = useState<'idle' | 'run' | 'done'>(p.generated ? 'done' : 'idle');
  const [filled, setFilled] = useState(p.generated ? EXPRESSION_TILES.length : 0);
  const [savedNote, setSavedNote] = useState(false);
  const [ttsNote, setTtsNote] = useState('');
  const [ttsBusy, setTtsBusy] = useState(false);
  const [aac, setAac] = useState<boolean | null>(null);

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
  }, [gen, filled, set]);

  useEffect(() => {
    let alive = true;
    void aacWorks().then((ok) => {
      if (alive) setAac(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  const startGen = () => {
    setFilled(0);
    set({ generated: false });
    setGen('run');
    window.setTimeout(
      () => document.getElementById('step-06')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      150,
    );
  };

  const tryVoice = async () => {
    setTtsBusy(true);
    setTtsNote('목소리를 만들고 있어요…');
    try {
      await previewLine(script[0] ?? '', p.ttsVoice, p.ttsKey, p.ttsRate);
      setTtsNote('첫 컷 목소리를 재생했습니다.');
    } catch (e) {
      setTtsNote(e instanceof Error ? `목소리를 만들지 못했어요: ${e.message}` : '목소리를 만들지 못했어요.');
    } finally {
      setTtsBusy(false);
    }
  };

  return (
    <div className="main-inner">
      <div className="page-head">
        <h2>AI 상황 스튜디오</h2>
        <p>
          지금 상황을 고르면 후킹 제목 · 6컷 대본 · 자막 · 카드 5장 · 목소리 톤이 한 번에 만들어집니다.
        </p>
      </div>

      {/* 내 인물 */}
      <section className="card">
        <div className="sec-head" style={{ paddingBottom: 10 }}>
          <b>내 인물</b>
          <span className="hint">보관함 3명</span>
          <span className="spacer" />
          <a className="link" href="#step-06" onClick={(e) => e.preventDefault()}>
            보관함 3명 보기
          </a>
          <a className="link" href="#step-06" onClick={(e) => e.preventDefault()}>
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

      <WeekPlanner
        onPicked={() =>
          window.setTimeout(
            () => document.getElementById('step-01')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
            60,
          )
        }
      />

      {/* 01 상황 */}
      <div id="step-01">
        <Section
          title="01 · 상황"
          hint="지금 어떤 상황인지 골라 주세요"
          chosen={situation ? situation.label : '상황 없음'}
          right={
            situation ? (
              <span className="tiny muted">
                {situation.archetype} · {situation.signal}
              </span>
            ) : undefined
          }
        >
          <SituationPicker />
        </Section>
      </div>

      {/* 02 자동 생성 */}
      <div id="step-02">
        <Section
          title="02 · 자동 생성"
          hint="제목·대본·자막·카드가 한 번에"
          chosen={kit ? `약 ${Math.round(kit.seconds)}초 · ${script.length}컷` : undefined}
        >
          <KitPanel openReels={() => open({ kind: 'reels' })} open={open} />
        </Section>
      </div>

      {/* 03 이름 */}
      <Section title="03 · 이름" hint="인물 이름을 정해 주세요" chosen={p.name}>
        <div className="field">
          <span className="label">최종 닉네임 · 직접 수정 가능</span>
          <div className="dupe-row">
            <input
              className="input"
              value={p.name}
              placeholder="예) 재회 연락 타이밍 보살"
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
              '확정하면 미리보기와 카드에 이 이름이 그대로 들어갑니다.'
            )}
          </span>
        </div>
        <div className="row">
          <span className="chip ghost">다음: 외형·사진 정하기</span>
          <span className="spacer" />
          <button
            className="btn"
            onClick={() => document.getElementById('step-04')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          >
            다음 단계
            <Icon name="chevron" size={14} style={{ transform: 'rotate(-90deg)' }} />
          </button>
        </div>
      </Section>

      {/* 04 성별·스타일 */}
      <div id="step-04">
        <Section title="04 · 성별·스타일" hint="분위기와 표현 방식을 골라 주세요" chosen={style.name}>
          <p className="step-desc">
            상황을 고르면 그 상황에 맞는 스타일이 먼저 선택됩니다. 16개 분위기, 129개 스타일에서 바꿀 수 있어요.
          </p>

          <div className="row2fields">
            <div className="field">
              <span className="label">인물 성별</span>
              <Select value={p.gender} options={[...GENDERS]} onChange={(v) => set({ gender: v as Gender })} />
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

      {/* 05 컬러 */}
      <Section title="05 · PERSONAL COLOR" hint="대표색 하나로 완성하는 나만의 배색" chosen={p.colorMode === 'keep' ? '원본 유지' : palette.name}>
        <p className="step-desc">
          스타일의 색감·조명은 그대로 두고, 대표색 하나로 배색을 다시 맞춥니다. 카드와 자막 강조색에도 함께
          쓰입니다.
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
          <span>배색을 바꾸면 미리보기·카드·자막에 바로 반영됩니다.</span>
        </div>
      </Section>

      {/* 06 인물 */}
      <div id="step-06">
        <Section
          title="06 · 인물 표정"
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
                  : '04단계에서 「AI 인물 사진 생성」을 누르면 표정 5종이 만들어집니다.'}
            </span>
            <span className="spacer" />
            <button className="btn" onClick={startGen} disabled={gen === 'run'}>
              {gen === 'done' ? '다시 생성' : '생성하기'}
            </button>
            <button
              className="btn btn-dark"
              disabled={gen !== 'done'}
              onClick={() => document.getElementById('step-07')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              이 표정으로 확정
            </button>
          </div>
        </Section>
      </div>

      {/* 07 말투·목소리 */}
      <div id="step-07">
        <Section
          title="07 · 말투·목소리"
          hint="대본과 목소리를 맞춰 주세요"
          chosen={TONES.find((t) => t.id === p.tone)?.name}
        >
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

          <div className="tts-box">
            <div className="tts-head">
              <Icon name="mic" size={14} />
              <b>목소리</b>
              <span className="spacer" />
              <span className={`badge ${p.ttsProvider === 'google' && p.ttsKey ? 'ok' : 'hold'}`}>
                {p.ttsProvider === 'google' ? (p.ttsKey ? 'Google Chirp 3 HD 연결됨' : 'Google 키 필요') : '브라우저 음성'}
              </span>
            </div>
            <div className="row2fields">
              <div className="field">
                <span className="label">목소리 방식</span>
                <Select
                  value={p.ttsProvider === 'google' ? 'Google Chirp 3 HD (AI 목소리)' : '브라우저 한국어 음성 (미리듣기)'}
                  options={['Google Chirp 3 HD (AI 목소리)', '브라우저 한국어 음성 (미리듣기)']}
                  onChange={(v) => set({ ttsProvider: v.startsWith('Google') ? 'google' : 'browser' })}
                />
              </div>
              <div className="field">
                <span className="label">음성</span>
                <Select
                  value={CHIRP_VOICES.find((v) => v.id === p.ttsVoice)?.label ?? CHIRP_VOICES[0].label}
                  options={CHIRP_VOICES.map((v) => v.label)}
                  onChange={(v) => {
                    const hit = CHIRP_VOICES.find((x) => x.label === v);
                    if (hit) set({ ttsVoice: hit.id });
                  }}
                />
                <span className="help">{CHIRP_VOICES.find((v) => v.id === p.ttsVoice)?.note}</span>
              </div>
            </div>

            {p.ttsProvider === 'google' && (
              <div className="field">
                <span className="label">Google Cloud TTS API 키</span>
                <input
                  className="input"
                  type="password"
                  value={p.ttsKey}
                  placeholder="AIza… (이 브라우저에만 저장됩니다)"
                  onChange={(e) => set({ ttsKey: e.target.value })}
                />
                <span className="help">
                  키에는 Text-to-Speech API와 리퍼러 제한(nanada730.github.io)을 걸어 두세요. 월 100만 자까지 무료입니다.
                </span>
              </div>
            )}

            <div className="field">
              <span className="label">말 속도 · {p.ttsRate.toFixed(2)}배</span>
              <input
                type="range"
                min={0.7}
                max={1.3}
                step={0.02}
                value={p.ttsRate}
                onChange={(e) => set({ ttsRate: Number(e.target.value) })}
              />
            </div>

            <div className="row">
              <button
                className="btn"
                onClick={tryVoice}
                disabled={ttsBusy || p.ttsProvider !== 'google' || !p.ttsKey.trim()}
              >
                <Icon name="play" size={13} />
                {ttsBusy ? '만드는 중…' : '첫 컷 목소리 미리듣기'}
              </button>
              <span className="help">
                {aac === null
                  ? '이 브라우저의 오디오 인코딩을 확인하고 있어요…'
                  : aac
                    ? '이 브라우저는 목소리를 MP4에 담을 수 있어요 (AAC).'
                    : '이 브라우저는 AAC 인코딩이 안 돼 목소리 없이 저장합니다.'}
              </span>
            </div>
            {ttsNote && <span className="help">{ttsNote}</span>}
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
            <button className="btn btn-dark" onClick={() => open({ kind: 'script' })}>
              <Icon name="doc" size={14} />
              대본 보기
            </button>
            <button className="btn btn-dark" onClick={() => open({ kind: 'reels' })}>
              <Icon name="film" size={14} />
              릴스 만들기
            </button>
          </div>

          <div className="note-banner">
            <Icon name="mic" size={15} />
            <span>
              「릴스 만들기」에서 목소리를 만들고 세로 영상으로 내려받습니다. 목소리를 넣으면 자막 길이를 실제
              음성 길이에 맞춰 다시 잡습니다.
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
