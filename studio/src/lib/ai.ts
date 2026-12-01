/**
 * ai.ts — 계정·AI 설정에서 넣은 본인 키로 도는 선택 기능.
 * 키는 이 브라우저(localStorage)에만 남고 어디로도 보내지 않습니다. 키가 없거나 호출이
 * 실패하면 모든 화면은 로컬 추천·Canvas 프리뷰로 그대로 동작합니다.
 */
import type { ConceptCard } from './types';
import type { Persona } from './types';

export type AiProvider = 'gemini' | 'openai';

export interface AiSettings {
  provider: AiProvider;
  geminiKey: string;
  openaiKey: string;
  model: string;
}

export const DEFAULT_AI_SETTINGS: AiSettings = {
  provider: 'gemini',
  geminiKey: '',
  openaiKey: '',
  model: '',
};

export class AiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiError';
  }
}

export function aiReady(settings: AiSettings): boolean {
  return settings.provider === 'gemini' ? settings.geminiKey.trim().length > 10 : settings.openaiKey.trim().length > 10;
}

function textModel(settings: AiSettings): string {
  if (settings.model.trim()) return settings.model.trim();
  return settings.provider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini';
}

/** 한 번의 텍스트 생성. 실패는 AiError로 모아 던집니다. */
export async function aiText(prompt: string, settings: AiSettings, system?: string): Promise<string> {
  if (!aiReady(settings)) throw new AiError('AI 키가 설정되지 않았어요.');

  if (settings.provider === 'gemini') {
    const model = textModel(settings);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.geminiKey.trim())}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: system ? `${system}\n\n${prompt}` : prompt }] }],
          generationConfig: { temperature: 0.9, maxOutputTokens: 1024 },
        }),
      },
    );
    if (!res.ok) throw new AiError(`Gemini 응답 오류 (${res.status})`);
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    if (!text.trim()) throw new AiError('Gemini가 빈 응답을 보냈어요.');
    return text.trim();
  }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.openaiKey.trim()}`,
    },
    body: JSON.stringify({
      model: textModel(settings),
      temperature: 0.9,
      messages: [
        ...(system ? [{ role: 'system', content: system }] : []),
        { role: 'user', content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new AiError(`OpenAI 응답 오류 (${res.status})`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content ?? '';
  if (!text.trim()) throw new AiError('OpenAI가 빈 응답을 보냈어요.');
  return text.trim();
}

/** 모델이 뱉은 목록에서 이름만 뽑아 냅니다 (번호·불릿·따옴표 제거). */
function parseNameList(raw: string): string[] {
  return raw
    .split(/\n|,|·/)
    .map((line) =>
      line
        .replace(/^[-*•\d).\s]+/, '')
        .replace(/["'“”‘’]/g, '')
        .trim(),
    )
    .filter((line) => line.length > 0 && line.length <= 12)
    .slice(0, 12);
}

export async function suggestNicknamesWithAi(
  description: string,
  gender: 'female' | 'male',
  settings: AiSettings,
): Promise<string[]> {
  const raw = await aiText(
    `사주 상담 릴스에 쓸 가상 인물의 닉네임 6개를 추천해 주세요.
인물 설명: "${description}"
성별: ${gender === 'female' ? '여성' : '남성'}
조건: 한국어 2~4글자, 사주·한지·달빛 결의 이름 또는 세상에 없는 새 이름. 한 줄에 하나씩, 다른 설명 없이 6줄만.`,
    settings,
    '당신은 한국 사주 콘텐츠의 네이밍 작가입니다. 짧고 기억에 남는 이름만 답합니다.',
  );
  const names = parseNameList(raw);
  if (names.length === 0) throw new AiError('추천 이름을 읽지 못했어요.');
  return names.slice(0, 6);
}

export async function generateScriptWithAi(
  persona: Persona,
  concept: ConceptCard | undefined,
  settings: AiSettings,
  lineCount = 6,
): Promise<string[]> {
  const raw = await aiText(
    `해무리 사주 릴스 대본을 ${lineCount}줄로 써 주세요.
인물: ${persona.nickname} (${persona.conceptTitle || concept?.title || '사주 상담'})
컨셉 고민: ${concept?.concern ?? persona.nameDescription}
말투: ${persona.talkId === 'bold' ? '한옥 카리스마, 짧고 단호하게' : persona.talkId === 'bright' ? '밝고 가볍게' : persona.talkId === 'calm' ? '차분한 해설' : '다정한 상담'}
조건: 사주 근거를 한 번은 넣고, 진단하지 말고 해석합니다. 한 줄 22자 안쪽, 번호 없이 한 줄에 한 문장.`,
    settings,
    '당신은 해무리 사주 콘텐츠 스튜디오의 릴스 작가입니다.',
  );
  return raw
    .split('\n')
    .map((l) => l.replace(/^[-*•\d).\s]+/, '').trim())
    .filter((l) => l.length > 0)
    .slice(0, lineCount);
}

/** 선택적 AI TTS — 키가 OpenAI일 때만 시도하고, 실패하면 화면은 Web Speech로 넘어갑니다. */
export async function synthesizeSpeech(text: string, settings: AiSettings): Promise<Blob | null> {
  if (settings.provider !== 'openai' || settings.openaiKey.trim().length < 10) return null;
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.openaiKey.trim()}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini-tts',
      voice: 'alloy',
      input: text,
      response_format: 'mp3',
    }),
  });
  if (!res.ok) throw new AiError(`TTS 응답 오류 (${res.status})`);
  const blob = await res.blob();
  return blob.size > 0 ? blob : null;
}

export async function generateSceneImage(
  prompt: string,
  settings: AiSettings,
): Promise<string | null> {
  if (settings.provider !== 'gemini' || !aiReady(settings)) return null;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(settings.geminiKey.trim())}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ['IMAGE'] },
      }),
    },
  );
  if (!res.ok) throw new AiError(`이미지 생성 응답 오류 (${res.status})`);
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[];
  };
  const part = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part?.inlineData?.data) return null;
  const mime = part.inlineData.mimeType ?? 'image/png';
  return `data:${mime};base64,${part.inlineData.data}`;
}
