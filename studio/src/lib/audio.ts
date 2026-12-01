/**
 * audio.ts — 말투 미리듣기. 브라우저 음성(Web Speech API)을 말투별 속도·높이로 재생합니다.
 * (키가 있을 때의 AI TTS는 별도 엔드포인트 없이 같은 자리에서 교체할 수 있게 열어 둡니다.)
 */
import type { TalkStyle } from './types';

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

let voiceCache: SpeechSynthesisVoice[] = [];

function koreanVoice(): SpeechSynthesisVoice | undefined {
  if (!ttsSupported()) return undefined;
  if (voiceCache.length === 0) voiceCache = window.speechSynthesis.getVoices();
  return (
    voiceCache.find((v) => v.lang === 'ko-KR') ??
    voiceCache.find((v) => v.lang?.startsWith('ko')) ??
    undefined
  );
}

export interface SpeakHandle {
  cancel: () => void;
}

/** 대본을 말투에 맞춰 읽습니다. 취소 함수를 돌려줍니다. */
export function speak(text: string, talk: TalkStyle, onEnd?: () => void): SpeakHandle {
  if (!ttsSupported()) {
    onEnd?.();
    return { cancel: () => {} };
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'ko-KR';
  utter.rate = talk.rate;
  utter.pitch = talk.pitch;
  utter.volume = 1;
  const voice = koreanVoice();
  if (voice) utter.voice = voice;
  if (onEnd) utter.onend = () => onEnd();

  // 목소리 목록이 늦게 오는 브라우저 대응 — 두 경로가 겹쳐도 한 번만 읽습니다.
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    const v = koreanVoice();
    if (v) utter.voice = v;
    window.speechSynthesis.speak(utter);
  };

  if (!voice && 'onvoiceschanged' in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.onvoiceschanged = null;
      start();
    };
    window.setTimeout(() => {
      if (!started) start();
    }, 260);
  } else {
    start();
  }

  return {
    cancel: () => window.speechSynthesis.cancel(),
  };
}

/** AI TTS가 돌려준 음성 파일을 재생합니다. */
export function playAudioBlob(blob: Blob, onEnd?: () => void): SpeakHandle {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  const done = () => {
    URL.revokeObjectURL(url);
    onEnd?.();
  };
  audio.onended = done;
  audio.onerror = done;
  void audio.play().catch(done);
  return {
    cancel: () => {
      audio.pause();
      done();
    },
  };
}

export function stopSpeech(): void {
  if (ttsSupported()) window.speechSynthesis.cancel();
}

/** 화면 표시용 예상 길이 (초) */
export function estimateSeconds(text: string, talk: TalkStyle): number {
  const charsPerSecond = 4.6 * talk.rate;
  return Math.max(3, Math.round(text.length / charsPerSecond));
}
