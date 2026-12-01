/**
 * tts.ts — 릴스에 실제 목소리를 담습니다.
 *
 * 1순위: Google Cloud TTS 「Chirp 3: HD」 한국어 음성
 *   · 브라우저에서 직접 호출(CORS 허용) · 월 100만 자 무료
 *   · 줄마다 합성해 '실측 길이'로 컷 타이밍을 다시 잡습니다
 * 2순위(키가 없을 때): 브라우저 내장 한국어 음성으로 미리듣기만
 *   · 저장 파일은 무음 MP4가 됩니다 (화면에 그렇게 표시합니다)
 *
 * 키는 이 브라우저(localStorage)에만 저장하고, 코드·저장소에는 넣지 않습니다.
 */

export type TtsVoice = { id: string; label: string; note: string };

/** Chirp 3: HD 한국어 음성 — 채널 성격에 맞춰 6개만 추립니다. */
export const CHIRP_VOICES: TtsVoice[] = [
  { id: 'ko-KR-Chirp3-HD-Sulafat', label: '차분한 여성', note: '사주 보살 · 다정하고 느리게' },
  { id: 'ko-KR-Chirp3-HD-Vindemiatrix', label: '부드러운 여성', note: '상담 톤 · 속삭이듯' },
  { id: 'ko-KR-Chirp3-HD-Kore', label: '단단한 여성', note: '해설 톤 · 또렷하게' },
  { id: 'ko-KR-Chirp3-HD-Aoede', label: '밝은 여성', note: '연애·신년 · 가볍게' },
  { id: 'ko-KR-Chirp3-HD-Charon', label: '낮은 남성', note: '도령 톤 · 무게 있게' },
  { id: 'ko-KR-Chirp3-HD-Orus', label: '또렷한 남성', note: '직장·재물 · 정보형' },
];

export const DEFAULT_TTS_VOICE = CHIRP_VOICES[0].id;

export type TtsResult = { buffers: ArrayBuffer[]; cuts: number[]; total: number };

function base64ToBuffer(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

/** Google Cloud TTS — 한 줄을 MP3로 합성합니다. */
export async function synthGoogle(
  text: string,
  voice: string,
  key: string,
  rate = 1,
): Promise<ArrayBuffer> {
  if (!key.trim()) throw new Error('Google TTS 키가 없습니다.');
  const res = await fetch(
    `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(key.trim())}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: { text },
        voice: { languageCode: 'ko-KR', name: voice },
        audioConfig: {
          audioEncoding: 'MP3',
          sampleRateHertz: 48000,
          speakingRate: Math.min(2, Math.max(0.5, rate)),
          pitch: 0,
        },
      }),
    },
  );
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`TTS ${res.status}${body ? ` · ${body.slice(0, 140)}` : ''}`);
  }
  const json = (await res.json()) as { audioContent?: string };
  if (!json.audioContent) throw new Error('오디오가 오지 않았습니다.');
  return base64ToBuffer(json.audioContent);
}

/**
 * 합성한 줄들을 실제 오디오 트랙(AudioBuffer)으로 렌더링합니다.
 * lead·gap까지 포함한 길이가 곧 영상 길이가 됩니다.
 */
export async function mixTrack(
  parts: ArrayBuffer[],
  gapSec = 0.24,
  leadSec = 0.18,
): Promise<{ track: AudioBuffer; cuts: number[]; total: number }> {
  const ac = new AudioContext({ sampleRate: 48000 });
  try {
    const buffers: AudioBuffer[] = [];
    for (const part of parts) {
      buffers.push(await ac.decodeAudioData(part.slice(0)));
    }
    const cuts = buffers.map((b) => b.duration);
    const total =
      leadSec + cuts.reduce((s, d) => s + d, 0) + gapSec * Math.max(0, buffers.length - 1);
    const off = new OfflineAudioContext(2, Math.max(1, Math.ceil(total * 48000)), 48000);
    let at = leadSec;
    for (const b of buffers) {
      const src = off.createBufferSource();
      src.buffer = b;
      src.connect(off.destination);
      src.start(at);
      at += b.duration + gapSec;
    }
    const track = await off.startRendering();
    return { track, cuts, total };
  } finally {
    await ac.close().catch(() => undefined);
  }
}

/** 한 줄만 합성해 미리듣기 (AudioContext는 사용자 클릭 뒤에 열립니다) */
export async function previewLine(text: string, voice: string, key: string, rate = 1): Promise<void> {
  const buf = await synthGoogle(text, voice, key, rate);
  const ac = new AudioContext({ sampleRate: 48000 });
  try {
    const audio = await ac.decodeAudioData(buf.slice(0));
    const src = ac.createBufferSource();
    src.buffer = audio;
    src.connect(ac.destination);
    src.start();
    await new Promise<void>((resolve) => {
      src.onended = () => resolve();
      window.setTimeout(resolve, Math.ceil(audio.duration * 1000) + 400);
    });
  } finally {
    await ac.close().catch(() => undefined);
  }
}

type AudioCodecWindow = {
  AudioEncoder?: any;
  AudioData?: any;
};

function audioCodecs(): AudioCodecWindow | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as AudioCodecWindow;
  if (typeof w.AudioEncoder !== 'function' || typeof w.AudioData !== 'function') return null;
  return w;
}

/**
 * AAC(mp4a.40.2) 인코딩이 '실제로' 되는지 1프레임으로 확인합니다.
 * isConfigSupported가 true라고 해서 인코딩이 되는 건 아니라서, 진짜로 넣어 봅니다.
 */
export async function aacWorks(): Promise<boolean> {
  const w = audioCodecs();
  if (!w) return false;
  try {
    const enc = new w.AudioEncoder({ output: () => undefined, error: () => undefined });
    enc.configure({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 });
    const frames = 4800;
    const data = new Float32Array(frames * 2);
    const ad = new w.AudioData({
      format: 'f32',
      sampleRate: 48000,
      numberOfFrames: frames,
      numberOfChannels: 2,
      timestamp: 0,
      data,
    });
    enc.encode(ad);
    ad.close();
    await enc.flush();
    enc.close();
    return true;
  } catch {
    return false;
  }
}

export function hasAudioCodecs(): boolean {
  return audioCodecs() !== null;
}
