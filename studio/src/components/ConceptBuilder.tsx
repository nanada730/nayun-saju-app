/**
 * ConceptBuilder.tsx — 중앙 01~06 스텝 아코디언 빌더.
 */
import type { AiSettings } from '../lib/ai';
import { AGE_BANDS, MEDIUMS, avatarById, faceComboById, talkById } from '../lib/styles';
import type { ConceptCard, Persona, StyleCard } from '../lib/types';
import { StepCard } from './ui';
import { StepConcept } from './steps/StepConcept';
import { StepName } from './steps/StepName';
import { StepStyle } from './steps/StepStyle';
import { StepDetail } from './steps/StepDetail';
import { StepPhoto } from './steps/StepPhoto';
import { StepVoice } from './steps/StepVoice';

export type StepKey = 'concept' | 'name' | 'style' | 'detail' | 'photo' | 'voice';

const ORDER: StepKey[] = ['concept', 'name', 'style', 'detail', 'photo', 'voice'];

export function ConceptBuilder({
  persona,
  update,
  ai,
  image,
  imageStatus,
  concept,
  onPickConcept,
  onPickStyle,
  onNotice,
  openStep,
  setOpenStep,
}: {
  persona: Persona;
  update: (patch: Partial<Persona>) => void;
  ai: AiSettings;
  image: HTMLImageElement | null;
  imageStatus: 'empty' | 'loading' | 'ready' | 'missing';
  concept: ConceptCard | undefined;
  onPickConcept: (card: ConceptCard) => void;
  onPickStyle: (card: StyleCard) => void;
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
  openStep: StepKey | null;
  setOpenStep: (step: StepKey | null) => void;
}) {
  const step = openStep;

  const syncStep = (next: StepKey | null) => {
    setOpenStep(next);
  };

  const toggle = (key: StepKey) => syncStep(step === key ? null : key);

  const done: Record<StepKey, boolean> = {
    concept: Boolean(persona.conceptId),
    name: Boolean(persona.nickname.trim()),
    style: Boolean(persona.styleId) || Boolean(persona.avatarId),
    detail: Boolean(persona.faceComboId) || persona.paletteId !== 'hanji-ink',
    photo: Boolean(persona.avatarId || persona.uploadDataUrl),
    voice: persona.script.trim().length > 0,
  };

  const summaries: Record<StepKey, string> = {
    concept: persona.conceptTitle || '컨셉을 골라 주세요',
    name: persona.nickname || '이름 없음',
    style: `${persona.gender === 'female' ? '여성' : '남성'} · ${AGE_BANDS.find((a) => a.id === persona.ageBand)?.label ?? ''} · ${
      MEDIUMS.find((m) => m.id === persona.medium)?.label ?? ''
    }`,
    detail: `${persona.palette.name}${faceComboById(persona.faceComboId) ? ` · ${faceComboById(persona.faceComboId)?.label}` : ''}`,
    photo: `${avatarById(persona.avatarId)?.label ?? (persona.uploadDataUrl ? '올린 이미지' : '미선택')} · ${
      persona.crop === 'face' ? '가까운 얼굴' : '상반신'
    }`,
    voice: talkById(persona.talkId).label,
  };

  return (
    <div className="builder">
      <div className="builder__progress" aria-hidden="true">
        {ORDER.map((key, i) => (
          <button
            key={key}
            type="button"
            className={`pdot${done[key] ? ' is-done' : ''}${step === key ? ' is-open' : ''}`}
            onClick={() => syncStep(key)}
            title={`${i + 1}단계 · ${summaries[key]}`}
          >
            {String(i + 1).padStart(2, '0')}
          </button>
        ))}
        <span className="builder__progressLabel">
          {ORDER.filter((k) => done[k]).length}/6 단계 완료
        </span>
      </div>

      <StepCard
        index="01"
        title="컨셉"
        subtitle="10개 카테고리 · 40개 컨셉"
        open={step === 'concept'}
        summary={summaries.concept}
        onToggle={() => toggle('concept')}
      >
        <StepConcept persona={persona} onPick={onPickConcept} />
      </StepCard>

      <StepCard
        index="02"
        title="이름"
        subtitle="MY NAME · 설명으로 닉네임 6개 추천"
        open={step === 'name'}
        summary={summaries.name}
        onToggle={() => toggle('name')}
      >
        <StepName persona={persona} ai={ai} update={update} onNotice={onNotice} />
      </StepCard>

      <StepCard
        index="03"
        title="성별 · 스타일"
        subtitle="VIDEO STYLE · 16개 스타일 카테고리"
        open={step === 'style'}
        summary={summaries.style}
        onToggle={() => toggle('style')}
      >
        <StepStyle persona={persona} update={update} onPickStyle={onPickStyle} />
      </StepCard>

      <StepCard
        index="04"
        title="세부 조정"
        subtitle="팬톤 팔레트 · 얼굴 특징 조합 30종"
        open={step === 'detail'}
        summary={summaries.detail}
        onToggle={() => toggle('detail')}
        optional
      >
        <StepDetail persona={persona} update={update} />
      </StepCard>

      <StepCard
        index="05"
        title="AI 인물 사진 · 표정 5종"
        subtitle="내장 인물 6종 · 업로드 · 장면 구도"
        open={step === 'photo'}
        summary={summaries.photo}
        onToggle={() => toggle('photo')}
      >
        <StepPhoto
          persona={persona}
          update={update}
          image={image}
          imageStatus={imageStatus}
          ai={ai}
          onNotice={onNotice}
        />
      </StepCard>

      <StepCard
        index="06"
        title="말투 · 목소리"
        subtitle="말투 4종 · 미리듣기 · 릴스 대본"
        open={step === 'voice'}
        summary={summaries.voice}
        onToggle={() => toggle('voice')}
      >
        <StepVoice persona={persona} update={update} concept={concept} ai={ai} onNotice={onNotice} />
      </StepCard>

      <p className="builder__foot">
        컨셉 → 이름 → 스타일 → 사진 → 말투 순서로 채우면 오른쪽 미리보기가 바로 바뀝니다. 저장은 상단
        ‘인물 저장’에서.
      </p>
    </div>
  );
}
