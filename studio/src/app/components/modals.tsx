/** modals.tsx — 자막 넣기 · 릴스 만들기 · 이미지 크게 보기 · 대본 보기. */
import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store';
import { EXPRESSION_TILES, SUBTITLE_STYLES, type SubtitleStyleId } from '../data/styles';
import { Icon } from '../icons';
import { canRecord, renderReel } from '../lib/reels';

export type Modal =
  | { kind: 'subtitle' }
  | { kind: 'reels' }
  | { kind: 'script' }
  | { kind: 'big'; img: string; title: string; sub?: string }
  | null;

export function ModalHost({ modal, close }: { modal: Modal; close: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  if (!modal) return null;
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="modal" role="dialog" aria-modal="true">
        {modal.kind === 'subtitle' && <SubtitleModal close={close} />}
        {modal.kind === 'reels' && <ReelsModal close={close} />}
        {modal.kind === 'script' && <ScriptModal close={close} />}
        {modal.kind === 'big' && (
          <>
            <div className="modal-head">
              <b>{modal.title}</b>
              <span className="spacer" />
              <button className="x" onClick={close} aria-label="닫기">
                <Icon name="close" />
              </button>
            </div>
            <div className="modal-body" style={{ padding: 0 }}>
              <img src={modal.img} alt={modal.title} style={{ width: '100%', display: 'block' }} />
            </div>
            {modal.sub && <div className="modal-foot muted tiny">{modal.sub}</div>}
          </>
        )}
      </div>
    </div>
  );
}

function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (typeof speechSynthesis === 'undefined') return;
    const load = () => setVoices(speechSynthesis.getVoices());
    load();
    speechSynthesis.addEventListener('voiceschanged', load);
    return () => speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);
  return useMemo(() => voices.filter((v) => v.lang.toLowerCase().startsWith('ko')), [voices]);
}

function SubtitleModal({ close }: { close: () => void }) {
  const { p, set, script, displayName, palette } = useStore();
  const [idx, setIdx] = useState(p.captionIndex);
  const tile = EXPRESSION_TILES.find((t) => t.id === p.pickedTile) ?? EXPRESSION_TILES[0];
  const text = script[idx] ?? script[0] ?? '';

  const updateLine = (value: string) => {
    const next = [...script];
    next[idx] = value;
    set({ lines: next, captionIndex: idx });
  };

  return (
    <>
      <div className="modal-head">
        <b>자막 넣기</b>
        <span>세로 9:16 · {displayName}</span>
        <span className="spacer" />
        <button className="x" onClick={close} aria-label="닫기">
          <Icon name="close" />
        </button>
      </div>
      <div className="modal-body">
        <div className="modal-cols">
          <div>
            <div className="sub-preview">
              {p.generated ? (
                <img
                  src={tile.img}
                  alt=""
                  style={{ filter: p.colorMode === 'keep' ? undefined : palette.filter }}
                />
              ) : (
                <div style={{ background: palette.frame, width: '100%', height: '100%' }} />
              )}
              {p.subtitleOn && (
                <div className={`pv-cap ${p.subtitleStyle}`} style={{ bottom: 22 }}>
                  {text}
                </div>
              )}
              <span className="pv-pill">9:16 · 자막 미리보기</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <span className="label">자막 표시</span>
              <div className="row">
                <Toggle on={p.subtitleOn} onChange={(v) => set({ subtitleOn: v })} />
                <span className="help">{p.subtitleOn ? '영상에 자막이 나옵니다' : '자막 없이 인물만 나옵니다'}</span>
              </div>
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
            <div className="field">
              <span className="label">자막 고르기</span>
              <div className="script-box">
                {script.map((line, i) => (
                  <button
                    key={i}
                    className="script-line"
                    style={{ textAlign: 'left', opacity: i === idx ? 1 : 0.72 }}
                    onClick={() => {
                      setIdx(i);
                      set({ captionIndex: i });
                    }}
                  >
                    <i>{i + 1}</i>
                    <span style={{ textDecoration: i === idx ? 'underline' : 'none', textUnderlineOffset: 3 }}>
                      {line}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <span className="label">문구 수정</span>
              <textarea
                className="textarea"
                value={text}
                onChange={(e) => updateLine(e.target.value)}
                placeholder="이 자막에 들어갈 문구를 적어 주세요"
              />
              <span className="help">수정하면 미리보기와 릴스에 그대로 반영됩니다.</span>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-foot">
        <button className="btn" onClick={() => set({ lines: null })}>
          원래 대본으로
        </button>
        <span className="spacer" />
        <span className="muted tiny">자막 {script.length}줄 · {SUBTITLE_STYLES.find((s) => s.id === p.subtitleStyle)?.name} 스타일</span>
        <button className="btn btn-dark" onClick={close}>
          적용
        </button>
      </div>
    </>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      className={`toggle ${on ? 'on' : ''}`}
      onClick={() => onChange(!on)}
      aria-pressed={on}
      aria-label="자막 표시 전환"
    />
  );
}

function ReelsModal({ close }: { close: () => void }) {
  const { p, set, script, displayName, palette } = useStore();
  const tile = EXPRESSION_TILES.find((t) => t.id === p.pickedTile) ?? EXPRESSION_TILES[0];
  const voices = useVoices();
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(0);
  const [recording, setRecording] = useState(false);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [note, setNote] = useState<string>('');

  useEffect(() => {
    if (!playing) return;
    const tick = window.setInterval(() => {
      setActive((a) => {
        if (a + 1 >= script.length) {
          window.clearInterval(tick);
          setPlaying(false);
          return 0;
        }
        return a + 1;
      });
    }, 2400);
    return () => window.clearInterval(tick);
  }, [playing, script.length]);

  const speak = () => {
    if (typeof speechSynthesis === 'undefined') {
      setNote('이 브라우저에서는 음성 읽기를 지원하지 않습니다.');
      return;
    }
    speechSynthesis.cancel();
    const voice = voices.find((v) => v.voiceURI === p.voiceURI) ?? voices[0];
    script.forEach((line) => {
      const u = new SpeechSynthesisUtterance(line);
      u.lang = 'ko-KR';
      u.rate = p.rate;
      if (voice) u.voice = voice;
      speechSynthesis.speak(u);
    });
    setNote('목소리로 대본을 읽습니다. (브라우저 음성)');
  };

  const download = async () => {
    setRecording(true);
    setNote('릴스를 만들고 있습니다… (약 15초)');
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = tile.img;
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error('image'));
      }).catch(() => undefined);
      const blob = await renderReel({
        image: img.complete && img.naturalWidth ? img : null,
        lines: script,
        accent: palette.hex,
        frame: palette.frame,
        subtitleStyle: p.subtitleStyle,
      });
      if (!blob) {
        setNote(canRecord() ? '릴스를 만들지 못했습니다. 미리보기로 확인해 주세요.' : '이 브라우저는 영상 저장을 지원하지 않아 미리보기만 재생합니다.');
        return;
      }
      const url = URL.createObjectURL(blob);
      setSavedUrl(url);
      const a = document.createElement('a');
      a.href = url;
      a.download = `사주의점_${displayName.replace(/\s+/g, '_')}.webm`;
      a.click();
      setNote('릴스를 저장했습니다. (webm · 720×1280)');
    } finally {
      setRecording(false);
    }
  };

  return (
    <>
      <div className="modal-head">
        <b>릴스 만들기</b>
        <span>세로 9:16 · 자막 {script.length}줄</span>
        <span className="spacer" />
        <button className="x" onClick={close} aria-label="닫기">
          <Icon name="close" />
        </button>
      </div>
      <div className="modal-body">
        <div className="modal-cols">
          <div>
            <div className="reels-stage">
              <img
                src={tile.img}
                alt=""
                style={{
                  filter: p.colorMode === 'keep' ? undefined : palette.filter,
                  transform: playing ? 'scale(1.04)' : 'none',
                  transition: 'transform 12s linear',
                }}
              />
              {p.subtitleOn && <div className={`pv-cap ${p.subtitleStyle}`}>{script[active]}</div>}
              <span className="pv-pill">{displayName}</span>
            </div>
            <div className="reels-bar">
              <i style={{ width: `${((active + (playing ? 0.5 : 0)) / script.length) * 100}%` }} />
            </div>
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn" onClick={() => setPlaying((v) => !v)}>
                <Icon name={playing ? 'pause' : 'play'} size={14} />
                {playing ? '일시정지' : '미리보기 재생'}
              </button>
              <button className="btn" onClick={speak}>
                <Icon name="mic" size={14} />
                음성으로 읽기
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <span className="label">목소리</span>
              <select
                className="input"
                value={p.voiceURI}
                onChange={(e) => set({ voiceURI: e.target.value })}
              >
                <option value="">기본 한국어 음성</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name}
                  </option>
                ))}
              </select>
              <span className="help">브라우저에 설치된 한국어 음성을 씁니다.</span>
            </div>
            <div className="field">
              <span className="label">말 속도 · {p.rate.toFixed(1)}배</span>
              <input
                type="range"
                min={0.7}
                max={1.4}
                step={0.1}
                value={p.rate}
                onChange={(e) => set({ rate: Number(e.target.value) })}
              />
            </div>
            <div className="timeline-mini">
              {script.map((line, i) => (
                <div key={i} className={i === active ? 'on' : ''}>
                  <i>{i + 1}</i>
                  <span>{line}</span>
                </div>
              ))}
            </div>
            {note && <span className="help">{note}</span>}
            {savedUrl && (
              <a className="link" href={savedUrl} download={`사주의점_${displayName}.webm`}>
                방금 만든 파일 다시 받기
              </a>
            )}
          </div>
        </div>
      </div>
      <div className="modal-foot">
        <button className="btn" onClick={() => set({ subtitleOn: !p.subtitleOn })}>
          자막 {p.subtitleOn ? '끄기' : '켜기'}
        </button>
        <span className="spacer" />
        <span className="muted tiny">720×1280 · 30fps · 약 {Math.round(script.length * 2.4)}초</span>
        <button className="btn btn-dark" onClick={download} disabled={recording}>
          <Icon name="download" size={14} />
          {recording ? '만드는 중…' : 'WebM 내려받기'}
        </button>
      </div>
    </>
  );
}

function ScriptModal({ close }: { close: () => void }) {
  const { script, displayName, concept } = useStore();
  const [copied, setCopied] = useState(false);
  return (
    <>
      <div className="modal-head">
        <b>대본</b>
        <span>{concept.title} · {displayName}</span>
        <span className="spacer" />
        <button className="x" onClick={close} aria-label="닫기">
          <Icon name="close" />
        </button>
      </div>
      <div className="modal-body">
        <div className="script-box">
          {script.map((line, i) => (
            <div key={i} className="script-line">
              <i>{i + 1}</i>
              <span>{line}</span>
            </div>
          ))}
        </div>
        <p className="help">대본은 고른 콘셉트·이름·말투에 맞춰 만들어집니다. 「자막 넣기」에서 줄마다 고칠 수 있습니다.</p>
      </div>
      <div className="modal-foot">
        <span className="muted tiny">{script.join(' ').length}자</span>
        <span className="spacer" />
        <button
          className="btn"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(script.join('\n'));
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? '복사됨' : '전체 복사'}
        </button>
        <button className="btn btn-dark" onClick={close}>
          닫기
        </button>
      </div>
    </>
  );
}
