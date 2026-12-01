/**
 * prompt.ts — 인물 사진 생성 프롬프트를 조립합니다.
 * AI 이미지 생성(키가 있을 때)과 화면의 프롬프트 미리보기가 같은 문장을 씁니다.
 */
import { STYLE_CARDS, paletteById, talkById } from './styles';
import type { Persona } from './types';

const MEDIUM_PROMPT: Record<Persona['medium'], string> = {
  photo: 'photorealistic portrait, natural skin texture, 50mm lens',
  webtoon: 'korean webtoon 2d illustration, clean line art, soft cel shading',
  oriental: 'korean ink wash painting, hanji paper texture, muted mineral pigments, elegant brush strokes',
  '3d': 'stylized 3d character render, soft global illumination, clean geometry',
};

const GENDER_PROMPT: Record<Persona['gender'], string> = {
  female: 'korean woman',
  male: 'korean man',
};

const AGE_PROMPT: Record<Persona['ageBand'], string> = {
  '20s': 'in her/his twenties',
  '30s': 'in her/his thirties',
  '40s': 'in her/his forties',
  '50s': 'in her/his fifties',
  '60s': 'in her/his sixties',
};

export function buildPersonaPrompt(persona: Persona): string {
  const style = STYLE_CARDS.find((c) => c.id === persona.styleId);
  const palette = paletteById(persona.paletteId);
  const talk = talkById(persona.talkId);
  const faceBits = [
    persona.face.faceShape,
    persona.face.eyes,
    persona.face.brows,
    persona.face.lips,
    persona.face.hair,
    persona.face.point,
  ].filter(Boolean);

  return [
    MEDIUM_PROMPT[persona.medium],
    `${GENDER_PROMPT[persona.gender]} ${AGE_PROMPT[persona.ageBand]}`,
    style ? `${style.name} — ${style.prompt}` : 'korean saju consultation setting',
    faceBits.length ? `face: ${faceBits.join(', ')}` : '',
    `palette ${palette.name} (${palette.main}, ${palette.bg}, ${palette.point})`,
    `expression: ${persona.expression}, mood: ${talk.label}`,
    persona.medium === 'photo' ? 'neutral background, soft rim light, vertical 9:16' : '',
  ]
    .filter(Boolean)
    .join(', ');
}

export function buildScenePrompt(persona: Persona): string {
  return `${buildPersonaPrompt(persona)}, ${persona.crop === 'face' ? 'close-up face framing' : 'upper body framing, hands visible'}, looking at camera, vertical 9:16 social video key visual`;
}
