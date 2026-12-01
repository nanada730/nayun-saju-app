/**
 * Replica.tsx — 녹화본을 옮긴 「AI 사주 전문가 무료 강의」 시청 페이지.
 * 검은 바탕 · 금색 띠 · 2:1 화면 · 오른쪽 기둥 · 자막 띠, 그리고 재생 컨트롤.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { BRAND, MEDIA } from './config';
import { asset } from '../lib/base';
import { ensureFonts } from '../lib/fonts';
import { BookIcon, SchoolLogo, StackIcon, TalismanIcon } from './brand';
import { CUES, TOTAL, cueAt, formatTime } from './script';
import { Stage } from './stage';
import { useNarration, usePlayer } from './usePlayer';

const SPEEDS = [1, 1.25, 1.5, 2, 0.75];

export default function Replica() {
  const { t, playing, toggle, seek, speed, setSpeed } = usePlayer(TOTAL);
  const [captions, setCaptions] = useState(true);
  const [voice, setVoice] = useState(true);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [closed, setClosed] = useState(false);
  const [sheet, setSheet] = useState(false);
  const frame = useRef<HTMLDivElement>(null);

  const cue = cueAt(t);
  const progress = Math.min(1, Math.max(0, (t - cue.start) / cue.scene.duration));
  const voiceReady = useNarration({
    playing: playing && !closed,
    enabled: voice,
    cueIndex: cue.index,
    text: cue.scene.narration,
    rate: speed,
  });

  useEffect(() => {
    void ensureFonts();
  }, []);

  const onKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        toggle();
      } else if (e.key === 'ArrowRight') {
        seek(t + 5);
      } else if (e.key === 'ArrowLeft') {
        seek(t - 5);
      } else if (e.key.toLowerCase() === 'f') {
        void frame.current?.requestFullscreen?.();
      }
    },
    [toggle, seek, t],
  );

  return (
    <div className="rp">
      <header className="rp-header">
        <SchoolLogo size={34} />
        <span className="rp-header-tag">무료 강의 다시보기</span>
      </header>

      <div className="rp-wrap">
        <div
          className="rp-player"
          ref={frame}
          tabIndex={0}
          onKeyDown={onKey}
          role="region"
          aria-label={BRAND.lectureTitle}
        >
          <div className={closed ? 'rp-frame is-closed' : 'rp-frame'}>
            <Stage
              cue={cue}
              progress={progress}
              t={closed ? -1 : t}
              captions={captions}
              onClose={() => setClosed(true)}
            />
            {t >= TOTAL - 0.2 && !closed && (
              <div className="rp-closed">
                <p>강의가 끝났습니다.</p>
                <button
                  onClick={() => {
                    seek(0);
                    toggle();
                  }}
                >
                  처음부터 다시 보기
                </button>
              </div>
            )}
            {closed && (
              <div className="rp-closed">
                <p>강의 화면을 닫았습니다.</p>
                <button
                  onClick={() => {
                    setClosed(false);
                    seek(t);
                  }}
                >
                  다시 보기
                </button>
              </div>
            )}
          </div>

          <p className="rp-hint">가로로 돌리거나 오른쪽 전체 화면 버튼을 누르면 크게 볼 수 있어요.</p>

          <div className="rp-controls">
            <button className="rp-btn rp-play" onClick={toggle} aria-label={playing ? '일시정지' : '재생'}>
              {playing ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="6" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
                  <rect x="14" y="5" width="4" height="14" rx="1.2" fill="currentColor" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 4.5v15l13-7.5Z" fill="currentColor" />
                </svg>
              )}
            </button>

            <span className="rp-time">
              {formatTime(t)} <i>/</i> {formatTime(TOTAL)}
            </span>

            <Track t={t} seek={seek} />

            <button
              className="rp-btn rp-text"
              onClick={() => {
                const next = (speedIndex + 1) % SPEEDS.length;
                setSpeedIndex(next);
                setSpeed(SPEEDS[next]);
              }}
              aria-label="재생 속도"
            >
              {speed.toFixed(2).replace(/0$/, '')}x
            </button>

            <button
              className={captions ? 'rp-btn rp-text is-on' : 'rp-btn rp-text'}
              onClick={() => setCaptions((v) => !v)}
              aria-label="자막"
            >
              CC
            </button>

            <button
              className={voice && voiceReady ? 'rp-btn is-on' : 'rp-btn'}
              onClick={() => setVoice((v) => !v)}
              aria-label="음성 안내"
              title={voiceReady ? '음성 안내' : '이 브라우저에서는 음성 안내를 쓸 수 없습니다'}
            >
              {voice && voiceReady ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 9.5h3.2L12 5v14L7.2 14.5H4Z" fill="currentColor" />
                  <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 9.5h3.2L12 5v14L7.2 14.5H4Z" fill="currentColor" />
                  <path d="m16 9.5 4.5 5M20.5 9.5l-4.5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              )}
            </button>

            <button
              className="rp-btn"
              onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen();
                else void frame.current?.requestFullscreen?.();
              }}
              aria-label="전체 화면"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        <section className="rp-info">
          <h1>{BRAND.lectureTitle}</h1>
          <p className="rp-info-meta">
            {BRAND.lecturerRole} {BRAND.lecturerName} · 4분 18초 · 다시보기
          </p>
          <p className="rp-info-desc">
            사주를 하나도 몰라도 됩니다. 컨셉을 고르고, 인물 사진 한 장을 올리고, 마우스로 딸깍 몇 번이면 AI 사주
            영상과 리포트가 완성됩니다.
          </p>

          <h2 className="rp-h2">다시보기 목차</h2>
          <ol className="rp-chapters">
            {CUES.map((c) => (
              <li key={c.scene.id}>
                <button
                  className={c.index === cue.index ? 'is-on' : ''}
                  onClick={() => {
                    seek(c.start + 0.01);
                    if (!playing) toggle();
                  }}
                >
                  <span className="rp-chapter-no">{String(c.index + 1).padStart(2, '0')}</span>
                  <span className="rp-chapter-label">{c.scene.chapter}</span>
                  <span className="rp-chapter-time">{formatTime(c.start)}</span>
                </button>
              </li>
            ))}
          </ol>

          <h2 className="rp-h2">무료 강의 신청만 해도 지급되는 선물</h2>
          <div className="rp-gifts">
            {[
              { n: 'Gift 1', a: '사주 수익화', b: '로드맵 비법서', icon: <BookIcon /> },
              { n: 'Gift 2', a: '사주 기초 용어', b: '치트 시트', icon: <StackIcon /> },
              { n: 'Gift 3', a: '내 사주 원국', b: '뽑는 법', icon: <TalismanIcon /> },
            ].map((g) => (
              <div key={g.n} className="rp-gift-card">
                <span className="rp-gift-badge">{g.n}</span>
                <div className="rp-gift-icon">{g.icon}</div>
                <p>
                  <b>{g.a}</b>
                  <i>{g.b}</i>
                </p>
              </div>
            ))}
          </div>

          <button className="rp-apply" onClick={() => setSheet(true)}>
            무료 강의 자료 받기
          </button>
        </section>

        <footer className="rp-footer">
          <SchoolLogo size={30} />
          <span>
            {BRAND.barLabel} · {BRAND.lecturerRole} {BRAND.lecturerName}
          </span>
        </footer>
      </div>

      {sheet && (
        <div className="rp-sheet" role="dialog" aria-modal="true" aria-label="무료 강의 자료 신청">
          <div className="rp-sheet-body">
            <button className="rp-sheet-x" onClick={() => setSheet(false)} aria-label="닫기">
              ✕
            </button>
            <h3>무료 강의 자료 받기</h3>
            <p className="rp-sheet-desc">
              신청하시면 선물 3종(수익화 로드맵 · 기초 용어 치트 시트 · 원국 뽑는 법)과 강의 자료를 강의 종료 후
              카카오톡 채팅방에서 보내 드립니다.
            </p>
            <ul className="rp-sheet-list">
              <li>사주 수익화 로드맵 비법서</li>
              <li>사주 기초 용어 치트 시트</li>
              <li>내 사주 원국 뽑는 법</li>
            </ul>
            <p className="rp-sheet-note">
              이 화면은 녹화본을 옮긴 시연용 페이지입니다. 실제 신청·발송은 연결되어 있지 않습니다.
            </p>
            <button className="rp-apply" onClick={() => setSheet(false)}>
              확인
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Track({ t, seek }: { t: number; seek: (v: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const pick = (clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    seek(ratio * TOTAL);
  };
  return (
    <div
      className="rp-track"
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="재생 위치"
      aria-valuemin={0}
      aria-valuemax={TOTAL}
      aria-valuenow={Math.round(t)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        pick(e.clientX);
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) pick(e.clientX);
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') seek(t + 5);
        if (e.key === 'ArrowLeft') seek(t - 5);
      }}
    >
      <span className="rp-fill" style={{ width: `${(t / TOTAL) * 100}%` }} />
      {CUES.slice(1).map((c) => (
        <span key={c.scene.id} className="rp-tick" style={{ left: `${(c.start / TOTAL) * 100}%` }} />
      ))}
      <span className="rp-knob" style={{ left: `${(t / TOTAL) * 100}%` }} />
    </div>
  );
}
