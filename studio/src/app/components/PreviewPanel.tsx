/** PreviewPanel.tsx — 오른쪽 「내 영상 미리보기 / 세로 9:16」. 재생을 누르면 실제로 움직이는 릴스가 됩니다. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store';
import { EXPRESSION_TILES } from '../data/styles';
import { Icon } from '../icons';
import { formatTime, lineDurations } from '../lib/reels';
import { useNarration, useReelClock, useReelImages } from '../lib/reelClock';
import { PersonFigure } from './PersonFigure';
import { ReelStage } from './ReelStage';
import type { Modal } from './modals';

export function PreviewPanel({
  open,
  paused = false,
}: {
  open: (m: Modal) => void;
  paused?: boolean;
}) {
  const { p, set, style, palette, displayName, script, captions, situation, kit } = useStore();
  const idx = Math.max(
    0,
    EXPRESSION_TILES.findIndex((t) => t.id === p.pickedTile),
  );
  const tile = EXPRESSION_TILES[idx] ?? EXPRESSION_TILES[0];
  const tint = p.colorMode === 'keep' ? undefined : palette.filter;
  const caption = captions[p.captionIndex] ?? captions[0] ?? '';

  const srcs = useMemo(() => EXPRESSION_TILES.map((t) => t.img), []);
  const images = useReelImages(srcs);
  const durations = useMemo(() => lineDurations(script, p.rate), [script, p.rate]);
  const lines = useMemo(() => (p.subtitleOn ? captions : []), [p.subtitleOn, captions]);
  const clock = useReelClock({ durations, loop: true });
  const { speak, stop } = useNarration(p.voiceURI, p.rate);

  const [voiceOn, setVoiceOn] = useState(true);
  /** 한 번이라도 재생했으면 캔버스를 그대로 두고 마지막 장면에서 멈춥니다. */
  const [live, setLive] = useState(false);
  const spoken = useRef(-1);

  // 나레이션 — 컷마다 대본을 읽습니다.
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

  // 릴스 만들기 창이 열리면 미리보기는 멈춥니다(목소리·화면이 겹치지 않게).
  useEffect(() => {
    if (!paused || !clock.playing) return;
    clock.pause();
    stop();
  }, [paused, clock, stop]);

  const togglePlay = () => {
    setLive(true);
    clock.toggle();
  };

  const move = (d: number) => {
    if (!p.generated || live) return;
    const next = (idx + d + EXPRESSION_TILES.length) % EXPRESSION_TILES.length;
    set({ pickedTile: EXPRESSION_TILES[next].id });
  };

  return (
    <aside className="side">
      <div className="side-head">
        <b>내 영상 미리보기</b>
        <span>세로 9:16</span>
        <button
          className={`pv-snd ${voiceOn ? 'on' : ''}`}
          onClick={() => setVoiceOn((v) => !v)}
          aria-pressed={voiceOn}
          title={voiceOn ? '나레이션 끄기' : '나레이션 켜기'}
        >
          <Icon name="mic" size={12} />
          음성
        </button>
      </div>

      <div className={`pv-frame ${live ? 'live' : ''}`}>
        <div className="arch" />

        <div className="pv-body">
          {live ? (
            <ReelStage
              images={images}
              lines={lines}
              durations={durations}
              accent={palette.hex}
              frame={palette.frame}
              subtitleStyle={p.subtitleStyle}
              filter={tint}
              watermark="사주의점"
              nameplate={displayName}
              subscribe={clock.onFrame}
              className="pv-canvas"
            />
          ) : p.generated ? (
            <img className="pv-photo" src={tile.img} alt={tile.label} style={{ filter: tint }} />
          ) : (
            <PersonFigure gender={p.gender} outfit="#2e4a3b" />
          )}
        </div>

        {!live && (
          <>
            <span className="pv-chip">
              {displayName} · {p.age}
            </span>
            <span className="pv-note">
              {p.age} 인물 · {style.name} 예시
            </span>
            {p.subtitleOn && <div className={`pv-cap ${p.subtitleStyle}`}>{caption}</div>}
          </>
        )}

        {live && (
          <span className={`pv-live ${clock.playing ? 'on' : ''}`}>
            <i />
            {clock.playing ? '재생 중' : '일시정지'} · {formatTime(clock.label)}
          </span>
        )}

        {!live && p.generated && (
          <>
            <button className="pv-nav l" onClick={() => move(-1)} aria-label="이전 인물">
              <Icon name="chevron" size={14} style={{ transform: 'rotate(90deg)' }} />
            </button>
            <button className="pv-nav r" onClick={() => move(1)} aria-label="다음 인물">
              <Icon name="chevron" size={14} style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </>
        )}

        <button
          className={`pv-play ${clock.playing ? 'on' : ''}`}
          onClick={togglePlay}
          aria-label={clock.playing ? '미리보기 정지' : '움직이는 미리보기 재생'}
          title={clock.playing ? '정지' : '재생'}
        >
          <Icon name={clock.playing ? 'pause' : 'play'} size={15} />
        </button>

        {!live && (
          <button className="pv-pill" onClick={() => open({ kind: 'subtitle' })}>
            자막 넣기 보기
          </button>
        )}
      </div>

      <div className="pv-ctl">
        <button className="pv-ctl-btn" onClick={togglePlay}>
          <Icon name={clock.playing ? 'pause' : 'play'} size={13} />
          {clock.playing ? '정지' : '움직이는 미리보기'}
        </button>
        <span className="pv-ctl-time">
          {formatTime(clock.label)} / {formatTime(clock.total)}
        </span>
      </div>

      <p className="side-caption">{captions[1] ?? ''}</p>

      <div className="side-actions">
        <button className="btn-reels" onClick={() => open({ kind: 'reels' })}>
          <Icon name="film" size={16} />
          릴스 만들기
        </button>
        <div className="row" style={{ gap: 6 }}>
          <button className="btn" style={{ flex: 1 }} onClick={() => open({ kind: 'script' })}>
            <Icon name="doc" size={14} />
            대본 보기
          </button>
          <button className="btn" style={{ flex: 1 }} onClick={() => open({ kind: 'subtitle' })}>
            <Icon name="sliders" size={14} />
            자막
          </button>
        </div>
      </div>

      {kit && (
        <div className="side-kit">
          <span>
            <b>{kit.cuts.length}</b>컷
          </span>
          <span>
            약 <b>{Math.round(kit.seconds)}</b>초
          </span>
          <span>
            <b>{kit.chars}</b>자
          </span>
        </div>
      )}

      <div className="side-meta">
        <div className="kv">
          상황
          <b>{situation ? situation.label : '콘셉트 모드'}</b>
        </div>
        <div className="kv">
          인물
          <b>{p.name}</b>
        </div>
        <div className="kv">
          설정
          <b>
            {p.gender} · {p.age}
          </b>
        </div>
        <div className="kv">
          스타일
          <b>{style.name}</b>
        </div>
        <div className="kv">
          팔레트
          <b>{p.colorMode === 'keep' ? '원본 유지' : palette.name}</b>
        </div>
      </div>

      {!p.generated && (
        <button
          className="btn btn-sage btn-block"
          onClick={() => document.getElementById('step-05')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
        >
          <Icon name="spark" size={14} />
          인물 사진 만들고 미리보기 완성
        </button>
      )}
    </aside>
  );
}
