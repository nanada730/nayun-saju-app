/**
 * modals.tsx — 자막 넣기 · 릴스 만들기 · 이미지 크게 보기 · 대본 보기.
 *
 * 릴스 만들기에는 목소리 3가지 길이 있습니다.
 *   1) AI 목소리(Google Chirp 3 HD) — 줄마다 합성해 실측 길이로 컷을 잡고 MP4에 담습니다
 *   2) 브라우저 음성 — 이 화면에서만 들리고 저장 파일은 무음입니다
 *   3) 무음 — 자막만 담습니다
 */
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
import { CHIRP_VOICES, aacWorks, mixTrack, synthGoogle } from '../lib/tts';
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
  const { p, set, script, captions, displayName, palette } = useStore();
  const [idx, setIdx] = useState(p.captionIndex);
  const tile = EXPRESSION_TILES.find((t) => t.id === p.pickedTile) ?? EXPRESSION_TILES[0];
  const text = script[idx] ?? script[0] ?? '';
  const caption = captions[idx] ?? '';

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
                  {caption}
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
                      {captions[i] ?? line}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <span className="label">문구 수정 (나레이션 · 자막이 함께 바뀝니다)</span>
              <textarea
                className="textarea"
                value={text}
                onChange={(e) => updateLine(e.target.value)}
                placeholder="이 장면에 들어갈 문구를 적어 주세요"
              />
              <span className="help">
                화면 자막은 나레이션에서 핵심만 14자 안쪽으로 줄여 자동으로 만듭니다.
              </span>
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

type VoiceMode = 'ai' | 'browser' | 'silent';

function ReelsModal({ close }: { close: () => void }) {
  const { p, set, script, captions, displayName, palette, concept, situation } = useStore();
  const tiles = EXPRESSION_TILES;
  const srcs = useMemo(() => tiles.map((t) => t.img), [tiles]);
  const images = useReelImages(srcs);

  /** 자막·목소리 길이를 재기 전의 추정 길이 */
  const autoDurations = useMemo(() => lineDurations(script, p.rate), [script, p.rate]);
  /** 목소리를 만들면 실측 길이로 바뀝니다 */
  const [measured, setMeasured] = useState<{ durations: number[]; total: number } | null>(null);
  const durations = measured?.durations ?? autoDurations;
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

  const [mode, setMode] = useState<VoiceMode>(p.ttsProvider === 'google' ? 'ai' : 'browser');
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [clip, setClip] = useState<{ url: string; ext: 'mp4' | 'webm'; hasAudio: boolean } | null>(null);
  const [note, setNote] = useState('');
  const [aacOk, setAacOk] = useState<boolean | null>(null);
  const [busyNote, setBusyNote] = useState('');

  const barRef = useRef<HTMLElement | null>(null);
  const spoken = useRef(-1);

  useEffect(() => {
    let alive = true;
    void aacWorks().then((ok) => {
      if (alive) setAacOk(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  // 대본이 바뀌면 실측 길이를 버립니다.
  useEffect(() => {
    setMeasured(null);
  }, [script.join('\u0001')]);

  const assets = useMemo<ReelAssets>(
    () => ({
      images,
      lines: p.subtitleOn ? captions : [],
      accent: palette.hex,
      frame: palette.frame,
      subtitleStyle: p.subtitleStyle,
      filter: p.colorMode === 'keep' ? undefined : palette.filter,
      watermark: '사주의점',
      nameplate: displayName,
    }),
    [images, p.subtitleOn, captions, palette, p.subtitleStyle, p.colorMode, displayName],
  );

  const voiceOn = mode === 'browser';

  // 나레이션 — 컷이 바뀔 때마다 그 줄을 읽습니다. (브라우저 음성 모드)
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

  useEffect(
    () => () => {
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    },
    [],
  );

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
    setClip(null);

    let audio: AudioBuffer | null = null;
    let useDurations = autoDurations;
    let audioFailed = false;

    if (mode === 'ai') {
      if (aacOk === false) {
        // 이 브라우저는 AAC 인코딩이 안 됩니다 — 합성 비용을 쓰지 않고 무음으로 갑니다.
        audioFailed = true;
        setNote('이 브라우저는 목소리를 영상에 담지 못해 무음으로 저장합니다. Chrome 또는 Safari 최신 버전에서 다시 시도해 주세요.');
      } else if (!p.ttsKey.trim()) {
        setNote('Google TTS 키가 없어 무음으로 저장합니다. 07단계에서 키를 넣으면 목소리가 담깁니다.');
        audioFailed = true;
      } else {
        try {
          const parts: ArrayBuffer[] = [];
          for (let i = 0; i < script.length; i += 1) {
            setBusyNote(`목소리 합성 ${i + 1} / ${script.length}`);
            parts.push(await synthGoogle(script[i], p.ttsVoice, p.ttsKey, p.ttsRate));
            setProgress(((i + 1) / script.length) * 0.35);
          }
          setBusyNote('목소리를 이어 붙이는 중');
          const mix = await mixTrack(parts, 0.24, 0.18);
          audio = mix.track;
          useDurations = mix.cuts.map(
            (d, i) => d + (i === 0 ? 0.18 : 0) + (i < mix.cuts.length - 1 ? 0.24 : 0),
          );
          setMeasured({ durations: useDurations, total: mix.total });
        } catch (e) {
          audioFailed = true;
          audio = null;
          setNote(
            `목소리를 만들지 못해 무음으로 저장합니다. ${e instanceof Error ? e.message : ''}`.trim(),
          );
        }
      }
    }

    setBusyNote(mode === 'ai' && audio ? '영상에 목소리를 담는 중' : '영상을 만드는 중');
    try {
      const out = await recordReel(
        { ...assets, lines: p.subtitleOn ? captions : [] },
        useDurations,
        (r) => setProgress(audio ? 0.35 + r * 0.65 : r),
        audio,
      );
      if (!out) {
        setNote('영상을 만들지 못했습니다. 미리보기로 확인해 주세요.');
        return;
      }
      if (clip) URL.revokeObjectURL(clip.url);
      const url = URL.createObjectURL(out.blob);
      setClip({ url, ext: out.ext, hasAudio: out.hasAudio });
      const base = `사주의점_${displayName.replace(/\s+/g, '_')}_${situation?.id ?? concept.id}`.replace(/[\\/:*?"<>|]/g, '');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${base}.${out.ext}`;
      a.click();
      setNote(
        out.hasAudio
          ? `${out.ext.toUpperCase()} 파일을 만들었습니다. 목소리까지 담겼어요. (${formatTime(out.seconds)})`
          : audioFailed
            ? `무음 ${out.ext.toUpperCase()} 파일을 만들었습니다. (${formatTime(out.seconds)}) 목소리는 별도로 들려 주세요.`
            : `${out.ext.toUpperCase()} 파일을 만들었습니다. (${formatTime(out.seconds)}) 이 브라우저는 목소리를 담지 못해 무음입니다.`,
      );
    } finally {
      setRecording(false);
      setBusyNote('');
    }
  };

  const fileName = `사주의점_${displayName.replace(/\s+/g, '_')}_${situation?.id ?? concept.id}.${clip?.ext ?? info.ext}`;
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
                  nameplate={displayName}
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
                  <span>{busyNote || '영상을 만들고 있어요'}</span>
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
              <span className={`reel-voice ${mode !== 'silent' ? 'on' : ''}`}>
                <Icon name="mic" size={14} />
                {mode === 'ai' ? 'AI 목소리' : mode === 'browser' ? '브라우저 음성' : '무음'}
              </span>
            </div>

            <button
              className="btn btn-dark btn-block reel-play-big"
              onClick={() => {
                setClip(null);
                setMode(p.ttsProvider === 'google' ? 'ai' : 'browser');
                stop();
                spoken.current = -1;
                clock.restart();
              }}
            >
              <Icon name="play" size={14} /> 목소리와 함께 처음부터 재생
            </button>

            <div className="reel-cut-line">
              <span className="reel-cut-chip">{tiles[clock.cut % tiles.length]?.label ?? '정면'} 컷</span>
              <span className="muted tiny">{situation?.label ?? concept.title}</span>
            </div>
          </div>

          <div className="reel-side">
            <div className="field">
              <span className="label">
                목소리 <b className="reel-tag">TTS</b>
              </span>
              <div className="chips">
                <button
                  className={`chip ${mode === 'ai' ? 'on' : ''}`}
                  onClick={() => setMode('ai')}
                  title="Google Chirp 3 HD · MP4에 담깁니다"
                >
                  AI 목소리
                </button>
                <button className={`chip ${mode === 'browser' ? 'on' : ''}`} onClick={() => setMode('browser')}>
                  브라우저 음성
                </button>
                <button className={`chip ${mode === 'silent' ? 'on' : ''}`} onClick={() => setMode('silent')}>
                  무음
                </button>
              </div>
              <span className="help">
                {mode === 'ai'
                  ? p.ttsKey.trim()
                    ? '줄마다 목소리를 만들어 길이를 재고, 그 길이에 맞춰 자막을 넘깁니다. 저장 파일에 목소리가 담깁니다.'
                    : 'Google TTS 키가 없습니다. 07단계에서 키를 넣으면 목소리가 담긴 MP4가 만들어집니다.'
                  : mode === 'browser'
                    ? '이 화면에서만 들립니다. 내려받은 파일에는 담기지 않아요.'
                    : '자막과 화면만 담습니다.'}
              </span>
            </div>

            {mode === 'ai' && (
              <div className="field">
                <span className="label">
                  음성 · {p.ttsRate.toFixed(2)}배
                </span>
                <select className="input" value={p.ttsVoice} onChange={(e) => set({ ttsVoice: e.target.value })}>
                  {CHIRP_VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label} · {v.note}
                    </option>
                  ))}
                </select>
                <span className={`help ${aacOk === false ? 'warn' : ''}`}>
                  {aacOk === null
                    ? '오디오 인코딩을 확인하고 있어요…'
                    : aacOk
                      ? '이 브라우저는 AAC로 목소리를 담을 수 있어요.'
                      : '이 브라우저는 AAC 인코딩이 안 돼 무음으로 저장됩니다. Chrome이나 Safari 최신 버전에서 다시 시도해 주세요.'}
                </span>
              </div>
            )}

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
                    {measured && <em className="tlen">실측 {measured.durations[i].toFixed(1)}s</em>}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="label">브라우저 음성 고르기 (미리듣기용)</span>
              <select className="input" value={p.voiceURI} onChange={(e) => set({ voiceURI: e.target.value })}>
                <option value="">기본 한국어 음성</option>
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            {note && <span className="help">{note}</span>}
            {clip && (
              <div className="reel-done">
                <b>영상이 만들어졌습니다{clip.hasAudio ? ' · 목소리 포함' : ' · 무음'}</b>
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
  const { script, captions, displayName, concept, situation, kit } = useStore();
  const [copied, setCopied] = useState(false);
  return (
    <>
      <div className="modal-head">
        <b>대본</b>
        <span>
          {situation?.label ?? concept.title} · {displayName}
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
              {captions[i] && captions[i] !== line && <em className="cap-hint">자막 · {captions[i]}</em>}
            </div>
          ))}
        </div>
        <p className="help">
          컷 · 자막 · 나레이션 · 카드가 같은 문장에서 나옵니다. 「자막 넣기」에서 줄마다 고칠 수 있어요.
          {kit ? ` 예상 길이 약 ${Math.round(kit.seconds)}초 · ${kit.chars}자.` : ''}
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
