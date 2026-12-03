/**
 * ConceptBuilder.tsx — 중앙 01~06 스텝 아코디언 빌더.
 * 01 고민 · 02 이름 · 03 비디오 스타일 · 04 인물 이미지 · 05 말투·TTS · 06 딸각 패키지
 */
import type { AiSettings } from '../lib/ai';
import type { ExpressionImages } from '../hooks/useImageSource';
import { AGE_BANDS, MEDIUMS, avatarById, faceComboById, talkById } from '../lib/styles';
import type { TtsSettings } from '../lib/tts';
import type { StudioPackage } from '../lib/package';
import type { ConceptCard, Persona, StyleCard } from '../lib/types';
import type { ReelEdit } from '../lib/editor';
import { StepCard } from './ui';
import { StepConcept } from './steps/StepConcept';
import { StepName } from './steps/StepName';
import { StepStyle } from './steps/StepStyle';
import { StepDetail } from './steps/StepDetail';
import { StepPhoto } from './steps/StepPhoto';
import { StepVoice } from './steps/StepVoice';
import { StepPackage, type PackageActions } from './steps/StepPackage';

export type StepKey = 'concept' | 'name' | 'style' | 'photo' | 'voice' | 'package';

const ORDER: StepKey[] = ['concept', 'name', 'style', 'photo', 'voice', 'package'];

export function ConceptBuilder({
  persona,
  update,
  ai,
  image,
  images,
  imageStatus,
  concept,
  onPickConcept,
  onPickStyle,
  onNotice,
  openStep,
  setOpenStep,
  tts,
  onTtsChange,
  pkg,
  actions,
  fontsReady,
  onGoViral,
  onGoPublish,
  edit,
  onEditChange,
  reelLines,
}: {
  persona: Persona;
  update: (patch: Partial<Persona>) => void;
  ai: AiSettings;
  image: HTMLImageElement | null;
  images?: ExpressionImages;
  imageStatus: 'empty' | 'loading' | 'ready' | 'missing';
  concept: ConceptCard | undefined;
  onPickConcept: (card: ConceptCard) => void;
  onPickStyle: (card: StyleCard) => void;
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
  openStep: StepKey | null;
  setOpenStep: (step: StepKey | null) => void;
  tts: TtsSettings;
  onTtsChange: (next: TtsSettings) => void;
  pkg: StudioPackage | null;
  actions: PackageActions;
  fontsReady: boolean;
  onGoViral: () => void;
  onGoPublish: () => void;
  edit: ReelEdit;
  onEditChange: (next: ReelEdit) => void;
  reelLines: string[];
}) {
  const step = openStep;
  const syncStep = (next: StepKey | null) => setOpenStep(next);
  const toggle = (key: StepKey) => syncStep(step === key ? null : key);

  const done: Record<StepKey, boolean> = {
    concept: Boolean(persona.conceptId),
    name: Boolean(persona.nickname.trim()),
    style: Boolean(persona.styleId) || Boolean(persona.avatarId),
    photo: Boolean(persona.avatarId || persona.uploadDataUrl),
    voice: persona.script.trim().length > 0,
    package: Boolean(pkg),
  };

  const summaries: Record<StepKey, string> = {
    concept: persona.conceptTitle || '고민을 골라 주세요',
    name: persona.nickname || '이름 없음',
    style: `${persona.gender === 'female' ? '여성' : '남성'} · ${AGE_BANDS.find((a) => a.id === persona.ageBand)?.label ?? ''} · ${
      MEDIUMS.find((m) => m.id === persona.medium)?.label ?? ''
    }`,
    photo: `${avatarById(persona.avatarId)?.label ?? (persona.uploadDataUrl ? '올린 이미지' : '미선택')} · ${
      persona.crop === 'face' ? '가까운 얼굴' : '상반신'
    }`,
    voice: `${talkById(persona.talkId).label} · ${persona.script.split('\n').filter((l) => l.trim()).length}컷`,
    package: pkg ? `${pkg.cards.length}장 · ${pkg.lines.length}컷 · 체인 ${pkg.thread.length}개` : '아직 생성 전',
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
        title="누구의 고민을 풀어 줄까요?"
        subtitle="10개 카테고리 · 40개 컨셉 · 오늘의 고민 8가지 빠른 선택"
        open={step === 'concept'}
        summary={summaries.concept}
        onToggle={() => toggle('concept')}
      >
        <StepConcept persona={persona} onPick={onPickConcept} />
      </StepCard>

      <StepCard
        index="02"
        title="MY NAME & 캐릭터"
        subtitle="한 줄 소개로 닉네임 6개 추천"
        open={step === 'name'}
        summary={summaries.name}
        onToggle={() => toggle('name')}
      >
        <StepName persona={persona} ai={ai} update={update} onNotice={onNotice} />
      </StepCard>

      <StepCard
        index="03"
        title="VIDEO STYLE & 세부 조정"
        subtitle="성별·연령대·화풍(웹툰/동양화/3D/실사) · 팔레트 · 얼굴·의상 분위기"
        open={step === 'style'}
        summary={summaries.style}
        onToggle={() => toggle('style')}
      >
        <div className="stack">
          <StepStyle persona={persona} update={update} onPickStyle={onPickStyle} />
          <div className="stepDivider">얼굴 · 분위기 세부 조정</div>
          <StepDetail persona={persona} update={update} />
        </div>
      </StepCard>

      <StepCard
        index="04"
        title="AI 인물 이미지 & 장면"
        subtitle="대표 캐릭터 5표정 · 내장 사주 캐릭터 7종 · 직접 업로드 · 구도"
        open={step === 'photo'}
        summary={summaries.photo}
        onToggle={() => toggle('photo')}
      >
        <StepPhoto
          persona={persona}
          update={update}
          image={image}
          images={images}
          imageStatus={imageStatus}
          ai={ai}
          onNotice={onNotice}
          edit={edit}
          onEditChange={onEditChange}
          reelLines={reelLines}
        />
      </StepCard>

      <StepCard
        index="05"
        title="말투 & 목소리(TTS)"
        subtitle="말투 4종 · Chirp3-HD 6종 · 미리듣기 · 릴스 대본"
        open={step === 'voice'}
        summary={summaries.voice}
        onToggle={() => toggle('voice')}
      >
        <StepVoice
          persona={persona}
          update={update}
          concept={concept}
          ai={ai}
          onNotice={onNotice}
          tts={tts}
          onTtsChange={onTtsChange}
        />
      </StepCard>

      <StepCard
        index="06"
        title="딸각! 전체 패키지 생성 & 9:16 미리보기"
        subtitle="영상 · 카드뉴스 5장 · 스레드 체인 · 유튜브 메타를 한 번에"
        open={step === 'package'}
        summary={summaries.package}
        onToggle={() => toggle('package')}
      >
        <StepPackage
          pkg={pkg}
          actions={actions}
          palette={persona.palette}
          fontsReady={fontsReady}
          onGoViral={onGoViral}
          onGoPublish={onGoPublish}
        />
      </StepCard>

      <p className="builder__foot">
        고민 → 이름 → 스타일 → 사진 → 말투 → 딸각 순서로 채우면 오른쪽 미리보기가 바로 바뀝니다. 저장은 상단
        ‘인물 저장’에서.
      </p>
    </div>
  );
}
