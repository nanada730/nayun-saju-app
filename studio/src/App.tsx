/**
 * App.tsx — 3단 레이아웃(좌 메뉴 · 중앙 빌더 · 우 미리보기)과 상태의 중심.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConceptBuilder, type StepKey } from './components/ConceptBuilder';
import { ContentStudio } from './components/ContentStudio';
import { PersonLibrary } from './components/PersonLibrary';
import { SettingsPanel } from './components/SettingsPanel';
import { Sidebar, type ViewKey } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { VideoStage } from './components/VideoStage';
import { useImageSource } from './hooks/useImageSource';
import { aiReady, DEFAULT_AI_SETTINGS, type AiSettings } from './lib/ai';
import { packById, reelLinesOf } from './lib/catalog';
import { CONCEPT_CARDS, conceptById } from './lib/concepts';
import { ensureFonts } from './lib/fonts';
import { buildPersonaPrompt } from './lib/prompt';
import { composeScript } from './lib/script';
import {
  clearDraft,
  duplicatePersona,
  loadAiSettings,
  loadDraft,
  loadPeople,
  loadStudioTopic,
  makeId,
  removePersona,
  saveAiSettings,
  saveDraft,
  saveStudioTopic,
  upsertPersona,
} from './lib/storage';
import {
  AVATARS,
  PALETTES,
  STYLE_CARDS,
  TALK_STYLES,
  faceComboById,
  paletteById,
  talkById,
} from './lib/styles';
import type { ConceptCard, ContentPack, Persona, StyleCard } from './lib/types';

type Toast = { id: number; message: string; tone: 'ok' | 'warn' };

const NEW_STEPS: StepKey = 'concept';

function basePersona(): Persona {
  return {
    id: makeId(),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    conceptId: null,
    conceptTitle: '',
    imageLine: '',
    nameDescription: '',
    nickname: '',
    gender: 'female',
    ageBand: '30s',
    medium: 'photo',
    styleId: null,
    styleName: '',
    paletteId: PALETTES[0].id,
    palette: PALETTES[0],
    faceComboId: null,
    face: { faceShape: '', eyes: '', brows: '', lips: '', hair: '', point: '' },
    avatarId: null,
    uploadDataUrl: null,
    talkId: TALK_STYLES[0].id,
    script: '',
    expression: 'neutral',
    crop: 'face',
  };
}

function recommendedPersona(): Persona {
  const concept = CONCEPT_CARDS[Math.floor(Math.random() * CONCEPT_CARDS.length)];
  const style = STYLE_CARDS.find((card) => card.paletteId === 'hanji-ink') ?? STYLE_CARDS[0];
  const palette = paletteById(style.paletteId);
  const gender = Math.random() > 0.5 ? ('male' as const) : ('female' as const);
  const avatar = AVATARS.find((a) => a.gender === gender) ?? AVATARS[0];
  const talk = TALK_STYLES[1];
  const nickname = ['한결', '소담', '여울', '담연', '윤슬', '온재'][Math.floor(Math.random() * 6)];

  return {
    ...basePersona(),
    conceptId: concept.id,
    conceptTitle: concept.title,
    imageLine: `${style.name} · ${style.summary}`,
    nameDescription: `${concept.target}. ${concept.concern}. ${style.summary}.`,
    nickname,
    gender,
    styleId: style.id,
    styleName: style.name,
    paletteId: palette.id,
    palette,
    avatarId: avatar.id,
    talkId: talk.id,
    script: composeScript({ nickname, talk, concept, conceptTitle: concept.title }).join('\n'),
  };
}

export default function App() {
  const [view, setView] = useState<ViewKey>('concept');
  const [persona, setPersona] = useState<Persona>(() => loadDraft() ?? basePersona());
  const [people, setPeople] = useState<Persona[]>(() => loadPeople());
  const [ai, setAi] = useState<AiSettings>(() => loadAiSettings() ?? DEFAULT_AI_SETTINGS);
  const [openStep, setOpenStep] = useState<StepKey | null>(NEW_STEPS);
  const [topicId, setTopicId] = useState<string | null>(() => loadStudioTopic());
  const [previewPackId, setPreviewPackId] = useState<string | null>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const { image, status: imageStatus } = useImageSource(persona);

  useEffect(() => {
    let alive = true;
    ensureFonts().then(() => {
      if (alive) setFontsReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    saveDraft(persona);
  }, [persona]);

  const notify = useCallback((message: string, tone: 'ok' | 'warn' = 'ok') => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    const next = { id: Date.now(), message, tone };
    setToast(next);
    toastTimer.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  const update = useCallback((patch: Partial<Persona>) => {
    setPersona((prev) => ({ ...prev, ...patch, updatedAt: Date.now() }));
  }, []);

  const concept = useMemo(() => conceptById(persona.conceptId), [persona.conceptId]);
  const previewPack = useMemo(() => packById(previewPackId ?? ''), [previewPackId]);

  const previewLines = useMemo(() => {
    if (previewPack) return reelLinesOf(previewPack);
    return persona.script.split('\n').map((l) => l.trim()).filter(Boolean);
  }, [previewPack, persona.script]);

  const stageTags = useMemo(
    () => (previewPack ? previewPack.keywords.slice(0, 3) : concept?.keywords.slice(0, 3)),
    [previewPack, concept],
  );

  const stagePersona = useMemo(() => {
    if (!previewPack) return persona;
    return persona.nickname
      ? persona
      : { ...persona, nickname: '해무리', conceptTitle: previewPack.title };
  }, [previewPack, persona]);

  const handlePickConcept = (card: ConceptCard) => {
    const lines = composeScript({
      nickname: persona.nickname || '해무리',
      talk: talkById(persona.talkId),
      concept: card,
      conceptTitle: card.title,
    });
    update({
      conceptId: card.id,
      conceptTitle: card.title,
      nameDescription: persona.nameDescription || `${card.target}. ${card.concern}.`,
      imageLine: persona.imageLine || card.hook,
      script: persona.script.trim() ? persona.script : lines.join('\n'),
    });
    setOpenStep('name');
    notify(`‘${card.title}’ 컨셉을 골랐어요. 이제 이름을 정해 볼까요?`, 'ok');
  };

  const handlePickStyle = (card: StyleCard) => {
    const palette = paletteById(card.paletteId);
    update({ styleId: card.id, styleName: card.name, paletteId: palette.id, palette });
    notify(`‘${card.name}’ 스타일과 ${palette.name} 팔레트를 적용했어요.`, 'ok');
  };

  const handleSave = () => {
    if (!persona.nickname.trim()) {
      notify('닉네임을 먼저 정해 주세요. 02 · 이름에서 확정할 수 있어요.', 'warn');
      setOpenStep('name');
      return;
    }
    const result = upsertPersona(people, persona);
    setPeople(result.people);
    if (!result.saved) {
      notify('브라우저 저장 공간이 가득 차 저장하지 못했어요. 올린 이미지를 빼거나 오래된 인물을 지워 주세요.', 'warn');
      return;
    }
    const time = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    setSavedAt(time);
    notify(`‘${persona.nickname}’을(를) 보관함에 저장했어요. (${result.people.length}명)`, 'ok');
  };

  const handleNew = () => {
    clearDraft();
    setPersona(basePersona());
    setPreviewPackId(null);
    setOpenStep('concept');
    setView('concept');
    setSavedAt(null);
    notify('새 인물을 시작합니다. 01 컨셉부터 골라 주세요.', 'ok');
  };

  const handleRecommended = () => {
    const next = recommendedPersona();
    setPersona(next);
    setPreviewPackId(null);
    setOpenStep('photo');
    setView('concept');
    notify(`추천 조합으로 채웠어요 — ‘${next.conceptTitle}’ · ${next.nickname}. 표정과 말투만 바꾸면 됩니다.`, 'ok');
  };

  const handleLoad = (id: string) => {
    const found = people.find((p) => p.id === id);
    if (!found) return;
    setPersona(found);
    setPreviewPackId(null);
    setView('concept');
    setOpenStep('name');
    notify(`‘${found.nickname || '이름 없음'}’을(를) 불러왔어요.`, 'ok');
  };

  const handleDuplicate = (id: string) => {
    const result = duplicatePersona(people, id);
    setPeople(result.people);
    if (!result.copy) return;
    setPersona(result.copy);
    setView('concept');
    if (!result.saved) {
      notify('복제본을 만들었지만 저장 공간이 부족해 남기지 못했어요. 필요 없는 인물을 먼저 지워 주세요.', 'warn');
      return;
    }
    notify(`‘${result.copy.nickname}’(으)로 복제했어요. 이름만 바꿔 쓰면 됩니다.`, 'ok');
  };

  const handleDelete = (id: string) => {
    setPeople(removePersona(people, id));
    notify('보관함에서 지웠어요.', 'ok');
  };

  const handleSelectTopic = (packId: string) => {
    setTopicId(packId);
    saveStudioTopic(packId);
    setPreviewPackId(packId);
  };

  const handleSendToPreview = (packId: string) => {
    const pack: ContentPack | undefined = packById(packId);
    setPreviewPackId(packId);
    setTopicId(packId);
    saveStudioTopic(packId);
    if (pack) notify(`‘${pack.title}’ 릴스 컷을 미리보기에 올렸어요.`, 'ok');
  };

  const handleAiChange = (next: AiSettings) => {
    setAi(next);
    saveAiSettings(next);
  };

  return (
    <div className="app">
      <TopBar
        peopleCount={people.length}
        savedAt={savedAt}
        onSave={handleSave}
        onOpenLibrary={() => setView('library')}
        onNewPersona={handleNew}
        onFillRecommended={handleRecommended}
        canSave={Boolean(persona.nickname.trim())}
      />

      <Sidebar
        view={view}
        onView={(next) => {
          setView(next);
          if (next === 'concept') setOpenStep((step) => step ?? 'concept');
        }}
        peopleCount={people.length}
        aiReady={aiReady(ai)}
      />

      <main className="main">
        {view === 'concept' ? (
          <ConceptBuilder
            persona={persona}
            update={update}
            ai={ai}
            image={image}
            imageStatus={imageStatus}
            concept={concept}
            onPickConcept={handlePickConcept}
            onPickStyle={handlePickStyle}
            onNotice={notify}
            openStep={openStep}
            setOpenStep={setOpenStep}
          />
        ) : null}

        {view === 'library' ? (
          <PersonLibrary
            people={people}
            onLoad={handleLoad}
            onDuplicate={handleDuplicate}
            onDelete={handleDelete}
            onCreate={handleNew}
          />
        ) : null}

        {view === 'studio' ? (
          <ContentStudio
            topicId={topicId}
            onSelect={handleSelectTopic}
            onSendToPreview={handleSendToPreview}
            palette={persona.palette}
            fontsReady={fontsReady}
            onNotice={notify}
          />
        ) : null}

        {view === 'settings' ? (
          <SettingsPanel ai={ai} onChange={handleAiChange} onNotice={notify} />
        ) : null}
      </main>

      <aside className="rightpane">
        <VideoStage
          persona={stagePersona}
          lines={previewLines}
          image={image}
          fontsReady={fontsReady}
          tags={stageTags}
          onNotice={notify}
        />

        <div className="sidecard">
          <div className="sidecard__head">
            <h3>{previewPack ? '지금 올린 주제' : '이 인물의 프롬프트'}</h3>
            <span className="tag">{previewPack ? previewPack.id : 'AI 프롬프트'}</span>
          </div>
          {previewPack ? (
            <>
              <p className="sidecard__text">{previewPack.title}</p>
              <p className="hint">{previewPack.purpose}</p>
              <button
                type="button"
                className="btn btn--ghost btn--block"
                onClick={() => setPreviewPackId(null)}
              >
                인물 대본으로 되돌리기
              </button>
            </>
          ) : (
            <>
              <p className="sidecard__text sidecard__text--mono">{buildPersonaPrompt(persona)}</p>
              <button
                type="button"
                className="btn btn--ghost btn--block"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(buildPersonaPrompt(persona));
                    notify('프롬프트를 복사했어요. 다른 이미지 도구에 붙여도 됩니다.', 'ok');
                  } catch {
                    notify('복사하지 못했어요.', 'warn');
                  }
                }}
              >
                프롬프트 복사
              </button>
            </>
          )}
        </div>

        <div className="sidecard sidecard--quiet">
          <h3>지금 상태</h3>
          <ul className="statusList">
            <li>
              <span>AI</span>
              <strong>{aiReady(ai) ? `${ai.provider === 'gemini' ? 'Gemini' : 'OpenAI'} 연결` : '로컬 모드'}</strong>
            </li>
            <li>
              <span>인물 사진</span>
              <strong>
                {imageStatus === 'ready' ? '준비됨' : imageStatus === 'missing' ? '대체 그림' : '미선택'}
              </strong>
            </li>
            <li>
              <span>얼굴 조합</span>
              <strong>{faceComboById(persona.faceComboId)?.label ?? '직접 조정'}</strong>
            </li>
            <li>
              <span>보관함</span>
              <strong>{people.length}명</strong>
            </li>
          </ul>
        </div>
      </aside>

      {toast ? (
        <div className={`toast toast--${toast.tone}`} role="status">
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
