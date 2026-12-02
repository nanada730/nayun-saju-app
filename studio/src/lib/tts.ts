/**
 * tts.ts — 「05 · 말투 & 목소리」
 * 1순위: Google Cloud TTS Chirp3-HD (Worker /api/tts → GOOGLE_TTS_API_KEY)
 * 2순위: 브라우저 Web Speech API (ko-KR 음성)
 * 3순위: 오디오 합성 폴백 — 목소리 대신 말의 리듬을 살린 톤을 만들어 미리듣기·영상에 씁니다.
 *
 * 키가 없어도 화면이 멈추지 않게 하는 것이 목적입니다. 어떤 엔진으로 재생했는지 항상 돌려줍니다.
 */
import { playAudioBlob, speak, stopSpeech, ttsSupported, type SpeakHandle } from './audio';
import type { TalkStyle } from './types';

export interface TtsVoice {
  id: string;
  label: string;
  gender: '여성' | '남성';
  mood: string;
}

/** Chirp3-HD 한국어 음성 — Google Cloud TTS에서 지원하는 이름 그대로 */
export const TTS_VOICES: TtsVoice[] = [
  { id: 'ko-KR-Chirp3-HD-Aoede', label: '아이데', gender: '여성', mood: '부드럽고 다정한 상담 톤' },
  { id: 'ko-KR-Chirp3-HD-Kore', label: '코레', gender: '여성', mood: '단단하고 또렷한 해설' },
  { id: 'ko-KR-Chirp3-HD-Leda', label: '레다', gender: '여성', mood: '청량하고 가벼운 톤' },
  { id: 'ko-KR-Chirp3-HD-Charon', label: '카론', gender: '남성', mood: '낮고 차분한 밤 톤' },
  { id: 'ko-KR-Chirp3-HD-Puck', label: '퍽', gender: '남성', mood: '밝고 리듬감 있는 톤' },
  { id: 'ko-KR-Chirp3-HD-Orus', label: '오루스', gender: '남성', mood: '신뢰감 있는 해설' },
];

export type TtsEngine = 'auto' | 'chirp' | 'browser' | 'synth';

export interface TtsSettings {
  voiceId: string;
  engine: TtsEngine;
}

export const DEFAULT_TTS: TtsSettings = {
  voiceId: TTS_VOICES[0].id,
  engine: 'auto',
};

const KEY = 'haemuri.studio.v2.tts';

export function loadTtsSettings(): TtsSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_TTS;
    const parsed = JSON.parse(raw) as Partial<TtsSettings>;
    return {
      voiceId: TTS_VOICES.some((v) => v.id === parsed.voiceId) ? parsed.voiceId! : DEFAULT_TTS.voiceId,
      engine: ['auto', 'chirp', 'browser', 'synth'].includes(parsed.engine ?? '')
        ? (parsed.engine as TtsEngine)
        : 'auto',
    };
  } catch {
    return DEFAULT_TTS;
  }
}

export function saveTtsSettings(settings: TtsSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* 저장 실패는 화면 동작에 영향 없음 */
  }
}

export function voiceById(id: string): TtsVoice {
  return TTS_VOICES.find((v) => v.id === id) ?? TTS_VOICES[0];
}

export type TtsResult =
  | { kind: 'audio'; blob: Blob; engine: 'chirp' | 'synth' }
  | { kind: 'browser' }
  | { kind: 'none'; reason: string };

/** Worker를 거쳐 Google Chirp3-HD 음성을 받아옵니다. 키가 없으면 null. */
/** 서버에 TTS 키가 있는지 한 번만 확인합니다 (없으면 요청 자체를 보내지 않음). */
let serverTtsProbe: Promise<boolean> | null = null;
export function serverTtsReady(): Promise<boolean> {
  if (!serverTtsProbe) {
    serverTtsProbe = fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { tts?: boolean } | null) => Boolean(data?.tts))
      .catch(() => false);
  }
  return serverTtsProbe;
}

export async function fetchChirp(text: string, voiceId: string, signal?: AbortSignal): Promise<Blob | null> {
  if (!(await serverTtsReady())) return null;
  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice: voiceId, languageCode: 'ko-KR' }),
      signal,
    });
    if (!res.ok) return null;
    const type = res.headers.get('content-type') ?? '';
    if (!type.includes('audio')) return null;
    const blob = await res.blob();
    return blob.size > 0 ? blob : null;
  } catch {
    return null;
  }
}

/* ───────────────────────── 오디오 합성 폴백 ───────────────────────── */

function writeWav(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeText = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeText(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

/**
 * 말소리를 낼 수 없을 때 쓰는 리듬 톤.
 * 문장 길이에 맞춰 오음계(도·레·미·솔·라) 음을 글자 수만큼 나눠 울립니다.
 * 목소리는 아니지만, 영상에 자막과 함께 깔리는 안내 음으로 쓸 수 있습니다.
 */
export async function synthFallbackTone(text: string, seconds = 4): Promise<Blob> {
  const sampleRate = 22050;
  const total = Math.max(1.2, Math.min(12, seconds));
  const length = Math.floor(sampleRate * total);
  const offline = typeof OfflineAudioContext !== 'undefined'
    ? new OfflineAudioContext(1, length, sampleRate)
    : null;
  if (!offline) {
    return writeWav(new Float32Array(length), sampleRate);
  }
  const master = offline.createGain();
  master.gain.value = 0.35;
  master.connect(offline.destination);
  const scale = [261.63, 293.66, 329.63, 392.0, 440.0];
  const chars = Math.max(1, text.replace(/\s+/g, '').length);
  const step = total / Math.min(chars, 24);
  for (let i = 0; i < Math.min(chars, 24); i += 1) {
    const at = i * step;
    const osc = offline.createOscillator();
    const gain = offline.createGain();
    osc.type = 'sine';
    osc.frequency.value = scale[i % scale.length];
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.5, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, at + Math.min(0.5, step * 1.6));
    osc.connect(gain);
    gain.connect(master);
    osc.start(at);
    osc.stop(at + Math.min(0.6, step * 1.8));
  }
  const rendered = await offline.startRendering();
  const data = rendered.getChannelData(0);
  const fade = Math.floor(sampleRate * 0.08);
  for (let i = 0; i < fade; i += 1) {
    data[i] *= i / fade;
    data[data.length - 1 - i] *= i / fade;
  }
  return writeWav(data, sampleRate);
}

/** 영상에 넣을 나레이션 오디오 — Chirp가 있으면 그것, 없으면 null (영상은 BGM만) */
export async function narrationBlob(text: string, voiceId: string): Promise<Blob | null> {
  return fetchChirp(text, voiceId);
}

/**
 * Chirp 키가 없을 때 영상에 싣는 ‘합성 나레이션 베드’.
 * 자막 줄이 바뀌는 시각에 맞춰 오음계 톤을 배치해, 목소리는 아니지만 장면과 소리가 함께 흐릅니다.
 */
export async function synthNarrationBed(
  lines: string[],
  durationsMs: number[],
  totalMs: number,
): Promise<Blob | null> {
  const sampleRate = 22050;
  const total = Math.max(1, totalMs / 1000);
  const length = Math.floor(sampleRate * (total + 0.4));
  if (typeof OfflineAudioContext === 'undefined' || lines.length === 0) return null;
  const ctx = new OfflineAudioContext(1, length, sampleRate);
  const master = ctx.createGain();
  master.gain.value = 0.3;
  master.connect(ctx.destination);
  const scale = [261.63, 293.66, 329.63, 392.0, 440.0];

  let at = 0;
  lines.forEach((line, lineIndex) => {
    const span = (durationsMs[lineIndex] ?? 2000) / 1000;
    const notes = Math.max(2, Math.min(8, Math.round(line.length / 5)));
    const step = span / (notes + 1);
    for (let i = 0; i < notes; i += 1) {
      const start = at + 0.15 + i * step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = 'triangle';
      osc.frequency.value = scale[(lineIndex * 2 + i) % scale.length];
      filter.type = 'lowpass';
      filter.frequency.value = 1500;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.4, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + Math.min(0.32, step * 1.2));
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + Math.min(0.4, step * 1.5));
    }
    at += span;
  });

  const rendered = await ctx.startRendering();
  return writeWav(rendered.getChannelData(0), sampleRate);
}

/** 미리듣기: Chirp → 브라우저 음성 → 합성 톤 순서 */
export async function previewNarration(
  text: string,
  settings: TtsSettings,
  talk: TalkStyle,
  onEnd?: () => void,
): Promise<{ handle: SpeakHandle | null; engine: 'chirp' | 'browser' | 'synth' | 'none'; note: string }> {
  stopSpeech();
  const spoken = `${text} ${talk.ending}`.trim();

  if (settings.engine === 'auto' || settings.engine === 'chirp') {
    const blob = await fetchChirp(spoken, settings.voiceId);
    if (blob) {
      return {
        handle: playAudioBlob(blob, onEnd),
        engine: 'chirp',
        note: 'Google Chirp3-HD 음성으로 읽었어요.',
      };
    }
    if (settings.engine === 'chirp') {
      return { handle: null, engine: 'none', note: 'Chirp3-HD 키가 없어 재생하지 못했어요. 브라우저 음성으로 바꿔 보세요.' };
    }
  }

  if (settings.engine !== 'synth' && ttsSupported()) {
    return {
      handle: speak(spoken, talk, onEnd),
      engine: 'browser',
      note: '브라우저 음성으로 읽었어요. (Chirp3-HD 키를 넣으면 더 자연스러워져요)',
    };
  }

  const seconds = Math.max(2, Math.round(spoken.length / 5.2));
  const blob = await synthFallbackTone(spoken, seconds);
  return {
    handle: playAudioBlob(blob, onEnd),
    engine: 'synth',
    note: '이 브라우저에서 목소리를 낼 수 없어 리듬 톤으로 대신했어요.',
  };
}

export { stopSpeech };
