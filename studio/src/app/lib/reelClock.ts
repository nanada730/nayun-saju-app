/**
 * reelClock.ts — 릴스 재생 시계(시간)와 재료(표정 사진)·목소리를 관리하는 훅.
 *
 * 시계는 requestAnimationFrame으로만 돌고, 화면(캔버스)은 onFrame 구독으로 그립니다.
 * 그래서 진행 바·자막이 60fps로 부드럽게 움직이면서도 리액트는 초당 2번만 다시 그립니다.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cutAt, totalSeconds } from './reels';

export type ReelClock = {
  playing: boolean;
  /** 0.5초 단위 현재 시각(라벨용) */
  label: number;
  cut: number;
  total: number;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (t: number) => void;
  restart: () => void;
  /** 프레임마다 콜백(캔버스·진행 바). 구독 즉시 현재 시각으로 한 번 불립니다. */
  onFrame: (fn: (t: number) => void) => () => void;
};

export function useReelClock({
  durations,
  autoPlay = false,
  loop = false,
}: {
  durations: number[];
  autoPlay?: boolean;
  loop?: boolean;
}): ReelClock {
  const key = durations.join(',');
  const total = totalSeconds(durations);

  const [playing, setPlaying] = useState(autoPlay);
  const [label, setLabel] = useState(0);
  const [cut, setCut] = useState(0);

  const tRef = useRef(0);
  const durationsRef = useRef(durations);
  durationsRef.current = durations;
  const totalRef = useRef(total);
  totalRef.current = total;
  const playingRef = useRef(playing);
  playingRef.current = playing;

  const listeners = useRef(new Set<(t: number) => void>());
  const lastLabel = useRef(-1);
  const lastCut = useRef(-1);

  const emit = useCallback((t: number) => {
    listeners.current.forEach((fn) => fn(t));
  }, []);

  const sync = useCallback((t: number) => {
    const c = cutAt(t, durationsRef.current).cut;
    if (c !== lastCut.current) {
      lastCut.current = c;
      setCut(c);
    }
    const l = Math.floor(t * 2) / 2;
    if (l !== lastLabel.current) {
      lastLabel.current = l;
      setLabel(l);
    }
  }, []);

  const onFrame = useCallback((fn: (t: number) => void) => {
    listeners.current.add(fn);
    fn(tRef.current);
    return () => {
      listeners.current.delete(fn);
    };
  }, []);

  useEffect(() => {
    if (!playing) return undefined;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.12, (now - last) / 1000);
      last = now;
      let t = tRef.current + dt;
      const tot = totalRef.current;
      if (t >= tot) {
        if (loop && tot > 0) {
          t %= tot;
        } else {
          t = tot;
          tRef.current = t;
          emit(t);
          sync(t);
          setPlaying(false);
          return;
        }
      }
      tRef.current = t;
      emit(t);
      sync(t);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, loop, key, emit, sync]);

  // 대본이 바뀌어 전체 길이가 달라지면 현재 시각을 범위 안으로 당깁니다.
  useEffect(() => {
    if (tRef.current > total) {
      tRef.current = total;
      emit(total);
      sync(total);
    }
  }, [total, emit, sync]);

  const play = useCallback(() => {
    if (tRef.current >= totalRef.current - 0.01) {
      tRef.current = 0;
      emit(0);
      sync(0);
    }
    setPlaying(true);
  }, [emit, sync]);

  const pause = useCallback(() => setPlaying(false), []);

  const toggle = useCallback(() => {
    if (playingRef.current) setPlaying(false);
    else play();
  }, [play]);

  const seek = useCallback(
    (t: number) => {
      const tt = Math.min(Math.max(0, t), totalRef.current);
      tRef.current = tt;
      emit(tt);
      sync(tt);
    },
    [emit, sync],
  );

  const restart = useCallback(() => {
    tRef.current = 0;
    emit(0);
    sync(0);
    setPlaying(true);
  }, [emit, sync]);

  return useMemo(
    () => ({
      playing,
      label,
      cut,
      total,
      play,
      pause,
      toggle,
      seek,
      restart,
      onFrame,
    }),
    [playing, label, cut, total, play, pause, toggle, seek, restart, onFrame],
  );
}

/** 표정 사진들을 미리 불러 둡니다. */
export function useReelImages(srcs: string[]): (HTMLImageElement | null)[] {
  const key = srcs.join('|');
  const [images, setImages] = useState<(HTMLImageElement | null)[]>(() => srcs.map(() => null));

  useEffect(() => {
    let alive = true;
    const out: (HTMLImageElement | null)[] = srcs.map(() => null);
    let done = 0;
    const settle = () => {
      done += 1;
      if (alive) setImages([...out]);
    };
    srcs.forEach((src, i) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        out[i] = img;
        settle();
      };
      img.onerror = () => settle();
      img.src = src;
    });
    return () => {
      alive = false;
    };
  }, [key]);

  return images;
}

function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (typeof speechSynthesis === 'undefined') return undefined;
    const load = () => setVoices(speechSynthesis.getVoices());
    load();
    speechSynthesis.addEventListener('voiceschanged', load);
    return () => speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);
  return useMemo(
    () => voices.filter((v) => (v.lang ?? '').toLowerCase().startsWith('ko')),
    [voices],
  );
}

/** 대본 한 줄을 한국어 목소리로 읽는 나레이션. */
export function useNarration(voiceURI: string, rate: number) {
  const voices = useVoices();
  const supported = typeof speechSynthesis !== 'undefined';

  const stop = useCallback(() => {
    if (typeof speechSynthesis === 'undefined') return;
    speechSynthesis.cancel();
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (typeof speechSynthesis === 'undefined' || !text.trim()) return false;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = rate;
      const voice =
        voices.find((v) => v.voiceURI === voiceURI) ?? voices[0] ?? null;
      if (voice) u.voice = voice;
      // 크롬은 cancel 직후 같은 틱의 speak를 건너뛸 때가 있어 한 틱 미룹니다.
      window.setTimeout(() => {
        try {
          speechSynthesis.speak(u);
        } catch {
          /* 목소리를 못 내면 조용히 넘어갑니다. */
        }
      }, 30);
      return true;
    },
    [rate, voiceURI, voices],
  );

  return { voices, speak, stop, supported };
}
