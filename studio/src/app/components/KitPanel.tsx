/**
 * KitPanel.tsx — 02 자동 생성: 상황 하나에서 나온 결과를 한 화면에서 봅니다.
 *
 *   후킹 제목 3안 · 6컷 대본 · 자막 · 카드 5장 · 게시 문구 · 자동 검수
 *
 * 카드는 캔버스로 그려 PNG로 저장하고, 7일치를 ZIP 하나로 묶을 수도 있습니다.
 */
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { SUBTITLE_STYLES, type SubtitleStyleId } from '../data/styles';
import { lintKit } from '../lib/situationEngine';
import { paintPreview, renderCardSet } from '../render/cards';
import { Icon } from '../icons';
import type { Modal } from './modals';

type TabId = 'titles' | 'script' | 'captions' | 'cards' | 'post';

export function KitPanel({ openReels, open }: { openReels: () => void; open: (m: Modal) => void }) {
  const { p, set, kit, script, palette, displayName, regenerate, style } = useStore();
  const [tab, setTab] = useState<TabId>('script');
  const [copied, setCopied] = useState('');

  if (!kit) {
    return (
      <div className="step-block">
        <div className="empty-block">
          위에서 상황을 고르면 자동 생성 결과가 여기에 나옵니다. (지금은 예전 콘셉트 모드입니다)
        </div>
      </div>
    );
  }

  const lint = lintKit({ ...kit, script });
  const fails = lint.items.filter((i) => i.level === 'fail');
  const warns = lint.items.filter((i) => i.level === 'warn');
  const seconds = Math.round(kit.seconds);

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(''), 1400);
    } catch {
      setCopied('');
    }
  };

  const updateLine = (i: number, value: string) => {
    const next = [...script];
    next[i] = value;
    set({ lines: next });
  };

  const saveCards = async () => {
    const files = await renderCardSet(kit, {
      watermark: '사주의점',
      handle: '@haemuri.saju',
      accent: palette.hex,
    });
    for (const f of files) {
      const url = URL.createObjectURL(f.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = f.name;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    }
  };

  return (
    <div className="step-block">
      <div className="step-title">
        <Icon name="layers" size={14} />
        <b>02 · 자동 생성 결과</b>
        <span className="count">
          · {kit.cuts.length}컷 · 약 {seconds}초 · {kit.chars}자
        </span>
        <span className="spacer" />
        <span className={`lint ${lint.ok ? 'ok' : 'bad'}`}>
          <Icon name={lint.ok ? 'check' : 'close'} size={11} />
          검수 {lint.ok ? '통과' : `실패 ${fails.length}`}
        </span>
        <button className="btn small" onClick={regenerate}>
          <Icon name="spark" size={13} />
          다시 생성
        </button>
      </div>

      <div className="kit-meta">
        <span className="km">
          <i>상황</i>
          <b>{kit.title}</b>
        </span>
        <span className="km">
          <i>인물</i>
          <b>{displayName}</b>
        </span>
        <span className="km">
          <i>말투</i>
          <b>{kit.voice.toneName}</b>
        </span>
        <span className="km">
          <i>근거</i>
          <b>{kit.cuts[2].label.replace('풀이 1 · ', '')}</b>
        </span>
        <span className="km">
          <i>스타일</i>
          <b>{style.name}</b>
        </span>
      </div>

      <div className="kit-tabs" role="tablist">
        {(
          [
            ['titles', `후킹 제목 ${kit.titles.length}`],
            ['script', `대본 ${script.length}컷`],
            ['captions', `자막 ${script.length}줄`],
            ['cards', '카드 5장'],
            ['post', '게시 문구'],
          ] as [TabId, string][]
        ).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'titles' && (
        <div className="kit-body">
          <p className="help">첫 3초에 쓸 제목입니다. 누르면 복사되고, 이름으로도 쓸 수 있어요.</p>
          {kit.titles.map((t, i) => (
            <div className="title-row" key={t}>
              <i>{['A', 'B', 'C'][i]}</i>
              <span>{t}</span>
              <span className="spacer" />
              <button className="btn tiny" onClick={() => set({ name: t, nameChecked: false })}>
                이름으로
              </button>
              <button className="btn tiny" onClick={() => copy(t, t)}>
                {copied === t ? '복사됨' : '복사'}
              </button>
            </div>
          ))}
          <div className="note-banner">
            <Icon name="spark" size={15} />
            <span>
              「다시 생성」을 누르면 같은 상황에서 훅과 CTA가 다른 조합으로 다시 나옵니다. ({p.variant + 1}번째 조합)
            </span>
          </div>
        </div>
      )}

      {tab === 'script' && (
        <div className="kit-body">
          <p className="help">
            컷마다 목소리가 읽는 문장입니다. 고치면 자막·카드·영상에 그대로 반영됩니다. (한 줄 26자 안쪽 권장)
          </p>
          <div className="cut-list">
            {script.map((line, i) => (
              <div key={i} className={`cut-row ${kit.cuts[i]?.kind ?? ''}`}>
                <span className="cut-no">{i + 1}</span>
                <span className="cut-kind">{kit.cuts[i]?.kind === 'hook' ? '훅' : kit.cuts[i]?.kind === 'empathy' ? '공감' : kit.cuts[i]?.kind === 'cta' ? 'CTA' : '풀이'}</span>
                <textarea
                  className="cut-input"
                  value={line}
                  rows={1}
                  onChange={(e) => updateLine(i, e.target.value)}
                />
                <span className="cut-len">{line.length}</span>
              </div>
            ))}
          </div>
          <div className="row">
            <button className="btn" onClick={() => set({ lines: null })}>
              <Icon name="spark" size={14} />
              자동 문장으로 되돌리기
            </button>
            <button className="btn" onClick={() => copy(script.join('\n'), 'script')}>
              {copied === 'script' ? '복사됨' : '대본 전체 복사'}
            </button>
            <span className="spacer" />
            <button className="btn btn-dark" onClick={openReels}>
              <Icon name="film" size={14} />
              이 대본으로 릴스 만들기
            </button>
          </div>
        </div>
      )}

      {tab === 'captions' && (
        <div className="kit-body">
          <p className="help">화면에 크게 뜨는 자막입니다. 나레이션에서 핵심만 14자 안쪽으로 줄였습니다.</p>
          <div className="cap-list">
            {script.map((line, i) => (
              <div className="cap-row" key={i}>
                <i>{i + 1}</i>
                <b>{kit.captions[i] ?? ''}</b>
                <span>{line}</span>
              </div>
            ))}
          </div>
          <div className="field">
            <span className="label">자막 스타일</span>
            <div className="chips">
              {SUBTITLE_STYLES.map((s) => (
                <button
                  key={s.id}
                  className={`chip ${p.subtitleStyle === s.id ? 'on' : ''}`}
                  onClick={() => set({ subtitleStyle: s.id as SubtitleStyleId })}
                  title={s.desc}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'cards' && (
        <div className="kit-body">
          <p className="help">1080×1350 카드 5장입니다. 표지·공감·풀이·오늘 할 하나·CTA 순서로 금빛 테가 45°씩 돕니다.</p>
          <div className="card-grid">
            {kit.cards.map((c, i) => (
              <CardThumb
                key={i}
                index={i}
                kit={kit}
                accent={palette.hex}
                label={c.kind}
                onOpen={() =>
                  open({
                    kind: 'big',
                    img: cardDataUrl(kit, i, palette.hex),
                    title: `${i + 1}장 · ${kit.title}`,
                    sub: '1080×1350 · 인스타 카드뉴스 규격',
                  })
                }
              />
            ))}
          </div>
          <div className="row">
            <button className="btn" onClick={saveCards}>
              <Icon name="download" size={14} />
              카드 5장 PNG 저장
            </button>
            <span className="help">1080×1350 · 인스타 카드뉴스 규격</span>
          </div>
        </div>
      )}

      {tab === 'post' && (
        <div className="kit-body">
          <p className="help">인스타·스레드에 붙일 문구입니다. 해시태그까지 함께 복사됩니다.</p>
          <pre className="post-box">{kit.post}</pre>
          <div className="row">
            <button className="btn" onClick={() => copy(kit.post, 'post')}>
              {copied === 'post' ? '복사됨' : '게시 문구 복사'}
            </button>
            <button className="btn" onClick={() => copy(kit.hashtags.join(' '), 'tags')}>
              {copied === 'tags' ? '복사됨' : '해시태그만 복사'}
            </button>
          </div>
        </div>
      )}

      <div className="lint-box">
        <div className="lint-head">
          <b>발행 전 자동 검수</b>
          <span className={`badge ${lint.ok ? 'ok' : 'bad'}`}>
            {lint.ok ? '통과' : `고칠 것 ${fails.length}건`}
          </span>
          <span className="tiny muted">
            금지어 {fails.filter((f) => f.where === '금지어').length}건 · 주의 {warns.length}건 · 나레이션은 순수 한글
            구어체만
          </span>
        </div>
        {lint.items.length === 0 ? (
          <p className="help ok">
            <Icon name="check" size={13} /> 금지어·특수문자·길이·중복 모두 문제 없습니다.
          </p>
        ) : (
          <div className="lint-list">
            {lint.items.slice(0, 6).map((it, i) => (
              <div key={i} className={`lint-item ${it.level}`}>
                <span>{it.where}</span>
                <b>{it.text}</b>
                <em>{it.note}</em>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const CARD_LABEL: Record<string, string> = {
  cover: '표지',
  empathy: '공감',
  read: '풀이',
  tip: '오늘 할 하나',
  cta: 'CTA',
};

/** 카드 한 장을 데이터 URL로 — 크게 보기 창에 넘깁니다. */
function cardDataUrl(kit: NonNullable<ReturnType<typeof useStore>['kit']>, index: number, accent: string): string {
  const canvas = document.createElement('canvas');
  paintPreview(canvas, kit, index, { watermark: '사주의점', handle: '@haemuri.saju', accent });
  return canvas.toDataURL('image/png');
}

function CardThumb({
  kit,
  index,
  accent,
  label,
  onOpen,
}: {
  kit: NonNullable<ReturnType<typeof useStore>['kit']>;
  index: number;
  accent: string;
  label: string;
  onOpen: () => void;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (ref.current) paintPreview(ref.current, kit, index, { watermark: '사주의점', handle: '@haemuri.saju', accent });
  }, [kit, index, accent]);

  return (
    <figure className="card-thumb">
      <button className="card-open" onClick={onOpen} title="카드 크게 보기">
        <canvas ref={ref} />
      </button>
      <figcaption>
        {index + 1} · {CARD_LABEL[label] ?? label}
      </figcaption>
    </figure>
  );
}
