/** modals.tsx — 자막 넣기 · 릴스 만들기 · 이미지 크게 보기 · 대본 보기. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store';
import { EXPRESSION_TILES, SUBTITLE_STYLES, type SubtitleStyleId } from '../data/styles';
import { Icon } from '../icons';
import {
  cutAt,
  formatTime,
  lineDurations,
  recorderInfo,
  recordReel,
  totalSeconds,
  type ReelAssets,
} from '../lib/reels';
import { useNarration, useReelClock, useReelImages } from '../lib/reelClock';
import { ReelStage } from './ReelStage';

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
      <div className={`modal ${modal.kind === 'reels' ? 'modal-reels' : ''}`} role="dialog" aria-modal="true">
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
              <span className="help">수정하면 릴스의 컷·나레이션·자막에 그대로 반영됩니다.</span>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-foot">
        <button className="btn" onClick={() => set({ lines: null })}>
          원래 대본으로
        </button>
        <span className="spacer" />
        <span className="muted tiny">
          자막 {script.length}줄 · {SUBTITLE_STYLES.find((s) => s.id === p.subtitleStyle)?.name} 스타일
        </span>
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
      aria-label="전환"
    />
  );
}

function ReelsModal({ close }: { close: () => void }) {
  const { p, set, script, displayName, palette, concept } = useStore();
  const tiles = EXPRESSION_TILES;
  const srcs = useMemo(() => tiles.map((t) => t.img), [tiles]);
  const images = useReelImages(srcs);

  const durations = useMemo(() => lineDurations(script, p.rate), [script, p.rate]);
  const total = totalSeconds(durations);
  const starts = useMemo(() => {
    let acc = 0;
    return durations.map((d) => {
      const s = acc;
      acc += d;
      return s;
    });
  }, [durations]);

  const clock = useReelClock({ durations, autoPlay: true });
  const { voices, speak, stop } = useNarration(p.voiceURI, p.rate);
  const info = useMemo(() => recorderInfo(), []);

  const [voiceOn, setVoiceOn] = useState(true);
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [clip, setClip] = useState<{ url: string; ext: 'mp4' | 'webm' } | null>(null);
  const [note, setNote] = useState('');

  const barRef = useRef<HTMLElement | null>(null);
  const spoken = useRef(-1);

  const assets = useMemo<ReelAssets>(
    () => ({
      images,
      lines: p.subtitleOn ? script : [],
      accent: palette.hex,
      frame: palette.frame,
      subtitleStyle: p.subtitleStyle,
      filter: p.colorMode === 'keep' ? undefined : palette.filter,
      watermark: '사주의점',
    }),
    [images, p.subtitleOn, script, palette, p.subtitleStyle, p.colorMode],
  );

  // 나레이션 — 컷이 바뀔 때마다 그 줄을 읽습니다. (기본 켜짐)
  useEffect(() => {
    if (!voiceOn || !clock.playing) {
      stop();
      spoken.current = -1;
      return;
    }
    if (spoken.current === clock.cut) return;
    spoken.current = clock.cut;
    speak(script[clock.cut] ?? '');
  }, [voiceOn, clock.playing, clock.cut, script, speak, stop]);

  // 모달을 닫으면 소리도 끊습니다.
  useEffect(
    () => () => {
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    },
    [],
  );

  // 진행 바는 프레임마다 직접 채웁니다.
  useEffect(
    () =>
      clock.onFrame((t) => {
        const el = barRef.current;
        if (el) el.style.width = `${total > 0 ? Math.min(100, (t / total) * 100) : 0}%`;
      }),
    [clock, total],
  );

  const seekTo = (t: number) => {
    if (clip) setClip(null);
    clock.seek(t);
    stop();
    const next = cutAt(t, durations).cut;
    if (voiceOn && clock.playing) {
      spoken.current = next;
      speak(script[next] ?? '');
    } else {
      spoken.current = -1;
    }
  };

  const onTrack = (e: React.MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    if (!box.width) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    if (clip) setClip(null);
    seekTo(ratio * total);
  };

  const makeVideo = async () => {
    if (recording) return;
    if (!info.ok) {
      setNote('이 브라우저는 영상 저장을 지원하지 않습니다. 미리보기로 확인해 주세요.');
      return;
    }
    clock.pause();
    stop();
    spoken.current = -1;
    setRecording(true);
    setProgress(0);
    setNote('영상을 만들고 있습니다. 이 창을 닫지 마세요. (720×1280 · 30fps)');
    try {
      const out = await recordReel(assets, durations, setProgress);
      if (!out) {
        setNote('영상을 만들지 못했습니다. 미리보기로 확인해 주세요.');
        return;
      }
      if (clip) URL.revokeObjectURL(clip.url);
      const url = URL.createObjectURL(out.blob);
      setClip({ url, ext: out.ext });
      const file = `사주의점_${displayName.replace(/\s+/g, '_')}_${concept.id}.${out.ext}`;
      const a = document.createElement('a');
      a.href = url;
      a.download = file;
      a.click();
      setNote(`${out.ext.toUpperCase()} 파일을 만들었습니다. (720×1280 · ${formatTime(out.seconds)}) 아래에서 바로 재생해 보세요.`);
    } finally {
      setRecording(false);
    }
  };

  const fileName = `사주의점_${displayName.replace(/\s+/g, '_')}_${concept.id}.${clip?.ext ?? info.ext}`;
  const loading = images.every((i) => !i);

  return (
    <>
      <div className="modal-head">
        <b>릴스 만들기</b>
        <span>
          세로 9:16 · 대본 {script.length}줄 · {formatTime(total)}
        </span>
        <span className="spacer" />
        <button className="x" onClick={close} aria-label="닫기">
          <Icon name="close" />
        </button>
      </div>

      <div className="modal-body">
        <div className="modal-cols reels">
          <div className="reel-col">
            <div className="reel-frame">
              {clip ? (
                <video className="reel-video" src={clip.url} controls playsInline autoPlay loop />
              ) : (
                <ReelStage
                  images={images}
                  lines={assets.lines}
                  durations={durations}
                  accent={palette.hex}
                  frame={palette.frame}
                  subtitleStyle={p.subtitleStyle}
                  filter={assets.filter}
                  watermark="사주의점"
                  subscribe={clock.onFrame}
                />
              )}
              {!clip && (
                <span className={`reel-badge ${clock.playing ? 'on' : ''}`}>
                  <i />
                  {clock.playing ? `재생 중 ${formatTime(clock.label)}` : '일시정지'}
                </span>
              )}
              {!clip && loading && <span className="reel-loading">사진 불러오는 중…</span>}
              {recording && (
                <div className="reel-rec">
                  <b>{Math.round(progress * 100)}%</b>
                  <span>영상을 만들고 있어요</span>
                  <i>
                    <em style={{ width: `${Math.round(progress * 100)}%` }} />
                  </i>
                </div>
              )}
              {clip && (
                <button className="reel-back" onClick={() => setClip(null)}>
                  <Icon name="film" size={13} /> 미리보기로
                </button>
              )}
            </div>

            <div
              className="reel-track"
              onMouseDown={onTrack}
              role="slider"
              aria-label="재생 위치"
              aria-valuemin={0}
              aria-valuemax={Math.round(total)}
              aria-valuenow={Math.round(clock.label)}
              tabIndex={0}
            >
              <span className="reel-rail">
                <i ref={barRef} />
              </span>
            </div>

            <div className="reel-ctl">
              <button
                className="reel-btn reel-main"
                aria-label={clock.playing ? '일시정지' : '재생'}
                onClick={() => {
                  if (clip) setClip(null);
                  clock.toggle();
                }}
              >
                <Icon name={clock.playing ? 'pause' : 'play'} size={16} />
              </button>
              <button
                className="reel-btn"
                aria-label="처음부터"
                onClick={() => {
                  if (clip) setClip(null);
                  stop();
                  spoken.current = -1;
                  clock.restart();
                }}
              >
                <Icon name="clock" size={15} />
              </button>
              <span className="reel-time">
                {formatTime(clock.label)} <em>/ {formatTime(total)}</em>
              </span>
              <span className="spacer" />
              <button
                className={`reel-voice ${voiceOn ? 'on' : ''}`}
                aria-pressed={voiceOn}
                onClick={() => setVoiceOn((v) => !v)}
              >
                <Icon name="mic" size={14} />
                음성 {voiceOn ? '켜짐' : '꺼짐'}
              </button>
            </div>

            <button
              className="btn btn-dark btn-block reel-play-big"
              onClick={() => {
                setClip(null);
                setVoiceOn(true);
                stop();
                spoken.current = -1;
                clock.restart();
              }}
            >
              <Icon name="play" size={14} />
              목소리와 함께 처음부터 재생
            </button>

            <div className="reel-cut-line">
              <span className="reel-cut-chip">{tiles[clock.cut % tiles.length]?.label ?? '정면'} 컷</span>
              <span className="muted tiny">{concept.title}</span>
            </div>
          </div>

          <div className="reel-side">
            <div className="field">
              <span className="label">
                나레이션 <b className="reel-tag">한국어 TTS</b>
              </span>
              <div className="row">
                <Toggle on={voiceOn} onChange={setVoiceOn} />
                <span className="help">
                  {voiceOn ? '컷이 바뀔 때마다 대본을 목소리로 읽습니다.' : '목소리 없이 자막으로만 재생합니다.'}
                  <br />
                  내려받은 파일에는 컷 전환·자막이 담기고, 목소리는 이 화면에서 함께 재생됩니다.
                </span>
              </div>
            </div>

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
              <span className="label">
                말 속도 · {p.rate.toFixed(1)}배 <span className="muted tiny">컷 길이도 함께 바뀝니다</span>
              </span>
              <input
                type="range"
                min={0.7}
                max={1.4}
                step={0.1}
                value={p.rate}
                onChange={(e) => set({ rate: Number(e.target.value) })}
              />
            </div>

            <div className="field">
              <span className="label">자막</span>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <Toggle on={p.subtitleOn} onChange={(v) => set({ subtitleOn: v })} />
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

            <div className="field">
              <span className="label">
                대본 {script.length}줄 <span className="muted tiny">줄을 누르면 그 컷부터 재생</span>
              </span>
              <div className="timeline-mini">
                {script.map((line, i) => (
                  <button
                    key={i}
                    type="button"
                    className={i === clock.cut ? 'on' : ''}
                    onClick={() => seekTo(starts[i] + 0.01)}
                  >
                    <i>{formatTime(starts[i])}</i>
                    <span>{line}</span>
                  </button>
                ))}
              </div>
            </div>

            {note && <span className="help">{note}</span>}
            {clip && (
              <div className="reel-done">
                <b>영상이 만들어졌습니다</b>
                <span className="help">
                  위 화면에서 바로 재생됩니다. 파일은 {clip.ext.toUpperCase()} · {formatTime(total)} · 720×1280.
                </span>
                <a className="btn btn-block" href={clip.url} download={fileName}>
                  <Icon name="download" size={14} /> {fileName} 다시 받기
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="modal-foot">
        <span className="muted tiny">
          720×1280 · 30fps · {formatTime(total)} ·{' '}
          {info.ok ? `${info.label}로 저장 (이 브라우저)` : '이 브라우저는 영상 저장을 지원하지 않습니다'}
        </span>
        <span className="spacer" />
        <button className="btn btn-dark" onClick={makeVideo} disabled={recording}>
          <Icon name="film" size={14} />
          {recording ? `영상 만드는 중… ${Math.round(progress * 100)}%` : `영상 만들기 (${info.label})`}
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
        <span>
          {concept.title} · {displayName}
        </span>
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
        <p className="help">
          대본은 고른 콘셉트·이름·말투에 맞춰 만들어집니다. 「자막 넣기」에서 줄마다 고칠 수 있습니다.
        </p>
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
