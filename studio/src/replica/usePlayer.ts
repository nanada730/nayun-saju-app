/**
 * usePlayer.ts — 재생 시계와 음성(Web Speech API) 나레이션.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export function usePlayer(total: number) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setT((prev) => prev + dt * speed);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = null;
    };
  }, [playing, speed]);

  useEffect(() => {
    if (t >= total) {
      setT(total);
      setPlaying(false);
    }
  }, [t, total]);

  const seek = useCallback((next: number) => {
    setT(Math.max(0, Math.min(total, next)));
  }, [total]);

  const toggle = useCallback(() => {
    setPlaying((was) => {
      if (!was && t >= total - 0.05) {
        setT(0);
        return true;
      }
      return !was;
    });
  }, [t, total]);

  return { t, playing, setPlaying, toggle, seek, speed, setSpeed };
}

export function useNarration({
  playing,
  enabled,
  cueIndex,
  text,
  rate,
}: {
  playing: boolean;
  enabled: boolean;
  cueIndex: number;
  text: string;
  rate: number;
}) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    if (!playing || !enabled) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ko-KR';
    utter.rate = Math.min(2, Math.max(0.5, rate));
    utter.pitch = 1;
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith('ko'));
    if (voice) utter.voice = voice;
    synth.speak(utter);
    return () => synth.cancel();
  }, [supported, playing, enabled, cueIndex, text, rate]);

  useEffect(() => () => {
    if (supported) window.speechSynthesis.cancel();
  }, [supported]);

  return supported;
}
