/**
 * App.tsx — 3단 레이아웃(좌 메뉴 · 중앙 작업 · 우 미리보기)과 상태의 중심.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConceptBuilder, type StepKey } from './components/ConceptBuilder';
import { ClonerPanel } from './components/ClonerPanel';
import { ReelEditor } from './components/ReelEditor';
import { OneClickStudio } from './components/OneClickStudio';
import { PersonLibrary } from './components/PersonLibrary';
import { PublishPanel } from './components/PublishPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { Sidebar, type ViewKey } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { VideoStage, type RenderedVideo } from './components/VideoStage';
import { ViralBank } from './components/ViralBank';
import type { PackageActions } from './components/steps/StepPackage';
import { useImageSource } from './hooks/useImageSource';
import { aiReady, DEFAULT_AI_SETTINGS, type AiSettings } from './lib/ai';
import { buildPackageZip, renderCards } from './lib/cardnews';
import { CONCEPT_CARDS, conceptById } from './lib/concepts';
import { ensureFonts } from './lib/fonts';
import {
  packageCaptionText,
  packageFromPersona,
  packageFromViral,
  packageSlug,
  packageThreadText,
  packageYoutubeText,
  type StudioPackage,
} from './lib/package';
import { buildPersonaPrompt } from './lib/prompt';
import { composeScript } from './lib/script';
import {
  clearDraft,
  duplicatePersona,
  loadAiSettings,
  loadDraft,
  loadEdit,
  loadPeople,
  makeId,
  removePersona,
  saveAiSettings,
  saveDraft,
  saveEdit,
  upsertPersona,
} from './lib/storage';
import {
  DEFAULT_PUBLISH,
  isConnected,
  loadPublishSettings,
  savePublishSettings,
  type PlatformKey,
  type PublishSettings,
} from './lib/publish';
import { AVATARS, HAEMURI_AVATAR_ID, PALETTES, STYLE_CARDS, TALK_STYLES, faceComboById, paletteById, talkById } from './lib/styles';
import { downloadBlob, safeFilename } from './lib/recorder';
import {
  defaultExpressions,
  fitExpressions,
  hookOf,
  linesWithCta,
  type ReelEdit,
} from './lib/editor';
import {
  DEFAULT_TTS,
  loadTtsSettings,
  saveTtsSettings,
  type TtsSettings,
} from './lib/tts';
import type { ConceptCard, Persona, StyleCard } from './lib/types';
import { VIRAL_CASES, type ViralCase } from './lib/viral';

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
    avatarId: HAEMURI_AVATAR_ID,
    uploadDataUrl: null,
    talkId: TALK_STYLES[0].id,
    script: '',
    expression: 'neutral',
    crop: 'face',
  };
}

function demoPersona(): Persona {
  const concept = CONCEPT_CARDS.find((c) => c.id === 'L1') ?? CONCEPT_CARDS[0];
  const style = STYLE_CARDS.find((card) => card.paletteId === 'hanji-ink') ?? STYLE_CARDS[0];
  const palette = paletteById(style.paletteId);
  const avatar = AVATARS.find((a) => a.featured) ?? AVATARS.find((a) => a.gender === 'female') ?? AVATARS[0];
  const talk = TALK_STYLES[2] ?? TALK_STYLES[0];
  const nickname = '해무리';
  return {
    ...basePersona(),
    conceptId: concept.id,
    conceptTitle: concept.title,
    imageLine: `${style.name} · ${style.summary}`,
    nameDescription: `${concept.target}. ${concept.concern}.`,
    nickname,
    styleId: style.id,
    styleName: style.name,
    paletteId: palette.id,
    palette,
    avatarId: avatar.id,
    talkId: talk.id,
    script: composeScript({ nickname, talk, concept, conceptTitle: concept.title }).join('\n'),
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

const TITLES: Record<ViewKey, { eyebrow: string; title: string }> = {
  cloner: { eyebrow: 'VIRAL CLONER', title: '🔥 터진 영상 복제기' },
  reel: { eyebrow: 'TALKING REEL', title: '🎬 토킹 릴스 편집기' },
  oneclick: { eyebrow: 'HAEMURI STUDIO', title: '딸각! 원클릭 스튜디오' },
  concept: { eyebrow: 'AI CONCEPT BUILDER', title: 'AI 컨셉 빌더 · 6단계' },
  viral: { eyebrow: 'VIRAL BANK', title: '바이럴 사례 뱅크' },
  library: { eyebrow: 'PERSONA LIBRARY', title: '인물 보관함' },
  publish: { eyebrow: 'AUTO PUBLISH', title: '자동 업로드 연동' },
  settings: { eyebrow: 'SETTINGS', title: '계정 · AI 설정' },
};

function initialPersona(): Persona {
  const draft = loadDraft();
  if (!draft) return demoPersona();
  const blank = !draft.conceptId && !draft.nickname.trim() && !draft.script.trim();
  if (blank) return demoPersona();
  // 인물을 아직 고르지 않은 예전 저장본은 대표 캐릭터(1순위)로 이어 줍니다.
  if (!draft.avatarId && !draft.uploadDataUrl) return { ...draft, avatarId: HAEMURI_AVATAR_ID };
  return draft;
}

export default function App() {
  const [view, setView] = useState<ViewKey>('oneclick');
  const [persona, setPersona] = useState<Persona>(() => initialPersona());
  const [people, setPeople] = useState<Persona[]>(() => loadPeople());
  const [edit, setEdit] = useState<ReelEdit>(() => loadEdit());
  const [ai, setAi] = useState<AiSettings>(() => loadAiSettings() ?? DEFAULT_AI_SETTINGS);
  const [tts, setTts] = useState<TtsSettings>(() => loadTtsSettings());
  const [publish, setPublish] = useState<PublishSettings>(() => loadPublishSettings() ?? DEFAULT_PUBLISH);
  const [openStep, setOpenStep] = useState<StepKey | null>(NEW_STEPS);
  const [pkg, setPkg] = useState<StudioPackage | null>(null);
  const [selectedViral, setSelectedViral] = useState<string | null>(null);
  const [video, setVideo] = useState<RenderedVideo | null>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const rendererRef = useRef<(() => Promise<void>) | null>(null);

  const { image, status: imageStatus, images } = useImageSource(persona);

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

  useEffect(() => {
    saveEdit(edit);
  }, [edit]);

  const updateEdit = useCallback((next: ReelEdit) => setEdit(next), []);

  const notify = useCallback((message: string, tone: 'ok' | 'warn' = 'ok') => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    const next = { id: Date.now(), message, tone };
    setToast(next);
    toastTimer.current = window.setTimeout(() => setToast(null), 4600);
  }, []);

  const update = useCallback((patch: Partial<Persona>) => {
    setPersona((prev) => ({ ...prev, ...patch, updatedAt: Date.now() }));
  }, []);

  const concept = useMemo(() => conceptById(persona.conceptId), [persona.conceptId]);

  const previewLines = useMemo(() => {
    if (pkg) return pkg.lines;
    return persona.script.split('\n').map((l) => l.trim()).filter(Boolean);
  }, [pkg, persona.script]);

  /** 대사 + 마지막 CTA 컷 — 미리보기와 녹화가 함께 쓰는 실제 대사 목록 */
  const reelLines = useMemo(() => linesWithCta(previewLines, edit), [previewLines, edit]);

  const stageTags = useMemo(
    () => (pkg ? pkg.hashtags.slice(0, 3) : concept?.keywords.slice(0, 3)),
    [pkg, concept],
  );

  const stagePersona = useMemo(() => {
    if (!pkg) return persona;
    return {
      ...persona,
      nickname: persona.nickname || '해무리',
      conceptTitle: pkg.title,
    };
  }, [pkg, persona]);

  const stageHook = useMemo(() => hookOf(edit, stagePersona.conceptTitle), [edit, stagePersona.conceptTitle]);

  /** 복제기에서 뽑은 대사를 현재 캐릭터의 대본으로 올립니다. */
  const handleUseCloneScript = useCallback(
    (payload: { lines: string[]; hook: string; keyword: string; templateId: string; source: string }) => {
      const ctaWords = /댓글|DM|디엠|링크|팔로우|저장/;
      const body = payload.lines.filter((line) => !(ctaWords.test(line) && line === payload.lines[payload.lines.length - 1]));
      setPersona((prev) => ({
        ...prev,
        script: body.join('\n'),
        conceptTitle: prev.conceptTitle || payload.hook,
        updatedAt: Date.now(),
      }));
      setEdit((prev) => ({
        ...prev,
        hookText: payload.hook,
        cta: { enabled: true, keyword: payload.keyword, templateId: payload.templateId },
        cutExpressions: fitExpressions(prev.cutExpressions, body.length + 1),
      }));
      setPkg(null);
      setVideo(null);
      setView('reel');
    },
    [],
  );

  const copyText = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        notify(`${label}을(를) 복사했어요.`, 'ok');
      } catch {
        notify('클립보드에 복사하지 못했어요. 브라우저 권한을 확인해 주세요.', 'warn');
      }
    },
    [notify],
  );

  const generatePackage = useCallback(() => {
    setBusy('package');
    window.setTimeout(() => {
      let activeConcept = concept;
      let base = persona;
      if (!activeConcept) {
        activeConcept = CONCEPT_CARDS[Math.floor(Math.random() * CONCEPT_CARDS.length)];
        const seededScript =
          persona.script.trim() ||
          composeScript({
            nickname: persona.nickname || '해무리',
            talk: talkById(persona.talkId),
            concept: activeConcept,
            conceptTitle: activeConcept.title,
          }).join('\n');
        base = {
          ...persona,
          conceptId: activeConcept.id,
          conceptTitle: activeConcept.title,
          script: seededScript,
          updatedAt: Date.now(),
        };
        setPersona(base);
      }
      const lines = base.script.split('\n').map((l) => l.trim()).filter(Boolean);
      const fallback = composeScript({
        nickname: base.nickname || '해무리',
        talk: talkById(base.talkId),
        concept: activeConcept,
        conceptTitle: base.conceptTitle,
      });
      const next = packageFromPersona(base, activeConcept, lines.length > 0 ? lines : fallback);
      setPkg(next);
      setVideo(null);
      setOpenStep('package');
      setBusy(null);
      notify(`딸각! ‘${next.title}’ 패키지를 만들었어요 — 영상·카드 5장·스레드 ${next.thread.length}개·유튜브 메타.`, 'ok');
    }, 340);
  }, [concept, notify, persona]);

  const useViralCase = useCallback(
    (v: ViralCase) => {
      const palette = paletteById(v.paletteId);
      const nextPersona = { ...persona, paletteId: palette.id, palette, updatedAt: Date.now() };
      setPersona(nextPersona);
      setEdit((prev) => ({ ...prev, hookText: '' }));
      const next = packageFromViral(v, nextPersona);
      setPkg(next);
      setSelectedViral(v.id);
      setVideo(null);
      setView('oneclick');
      setOpenStep('package');
      notify(`‘${v.title}’ 사례로 딸각! 릴스 ${next.lines.length}컷과 카드 5장을 준비했어요.`, 'ok');
    },
    [notify, persona],
  );

  const handleDownloadZip = useCallback(async () => {
    if (!pkg) return;
    setBusy('zip');
    try {
      const { blob } = await buildPackageZip(
        pkg,
        persona.palette,
        fontsReady,
        video ? { blob: video.blob, name: video.name } : null,
      );
      const name = `${packageSlug(pkg)}-package.zip`;
      downloadBlob(blob, name);
      notify(`${name}을(를) 받았어요. (${Math.round(blob.size / 1024)}KB)`, 'ok');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'ZIP을 만들지 못했어요.', 'warn');
    } finally {
      setBusy(null);
    }
  }, [fontsReady, notify, persona.palette, pkg, video]);

  const handleDownloadCards = useCallback(async () => {
    if (!pkg) return;
    setBusy('cards');
    try {
      const cards = await renderCards(pkg, persona.palette, fontsReady);
      for (const card of cards) {
        downloadBlob(card.blob, card.name);
        await new Promise((resolve) => window.setTimeout(resolve, 220));
      }
      notify(`카드뉴스 ${cards.length}장(1080×1350)을 저장했어요.`, 'ok');
    } catch (error) {
      notify(error instanceof Error ? error.message : '카드뉴스를 만들지 못했어요.', 'warn');
    } finally {
      setBusy(null);
    }
  }, [fontsReady, notify, persona.palette, pkg]);

  const packageActions: PackageActions = useMemo(
    () => ({
      generate: generatePackage,
      downloadZip: () => void handleDownloadZip(),
      downloadCards: () => void handleDownloadCards(),
      renderVideo: () => {
        if (!rendererRef.current) {
          notify('미리보기가 아직 준비되지 않았어요. 잠시 뒤 다시 눌러 주세요.', 'warn');
          return;
        }
        notify('영상을 렌더링해요. 완료되면 파일이 저장됩니다.', 'ok');
        void rendererRef.current();
      },
      copyThread: () => {
        if (pkg) void copyText(packageThreadText(pkg), '스레드 체인');
      },
      copyYoutube: () => {
        if (pkg) void copyText(packageYoutubeText(pkg), '유튜브 제목·설명·태그');
      },
      copyCaption: () => {
        if (pkg) void copyText(packageCaptionText(pkg), '인스타 캡션');
      },
      busy,
      hasVideo: Boolean(video),
    }),
    [busy, copyText, generatePackage, handleDownloadCards, handleDownloadZip, notify, pkg, video],
  );

  const handlePickConcept = (card: ConceptCard) => {
    const lines = composeScript({
      nickname: persona.nickname || '해무리',
      talk: talkById(persona.talkId),
      concept: card,
      conceptTitle: card.title,
    });
    setEdit((prev) => ({ ...prev, hookText: '' }));
    update({
      conceptId: card.id,
      conceptTitle: card.title,
      nameDescription: persona.nameDescription || `${card.target}. ${card.concern}.`,
      imageLine: persona.imageLine || card.hook,
      script: persona.script.trim() ? persona.script : lines.join('\n'),
    });
    setPkg(null);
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
    setEdit((prev) => ({ ...prev, hookText: '' }));
    setPkg(null);
    setVideo(null);
    setOpenStep('concept');
    setView('concept');
    setSavedAt(null);
    notify('새 인물을 시작합니다. 01 고민부터 골라 주세요.', 'ok');
  };

  const handleRecommended = () => {
    const next = recommendedPersona();
    setPersona(next);
    setPkg(null);
    setVideo(null);
    setOpenStep('photo');
    setView('concept');
    notify(`추천 조합으로 채웠어요 — ‘${next.conceptTitle}’ · ${next.nickname}. 표정과 말투만 바꾸면 됩니다.`, 'ok');
  };

  const handleLoad = (id: string) => {
    const found = people.find((p) => p.id === id);
    if (!found) return;
    setPersona(found);
    setPkg(null);
    setVideo(null);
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

  const handleAiChange = (next: AiSettings) => {
    setAi(next);
    saveAiSettings(next);
  };

  const handleTtsChange = (next: TtsSettings) => {
    setTts(next);
    saveTtsSettings(next);
  };

  const handlePublishChange = (next: PublishSettings) => {
    setPublish(next);
    if (!savePublishSettings(next)) notify('연동 정보를 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.', 'warn');
  };

  const connectedCount = (['youtube', 'instagram', 'threads'] as PlatformKey[]).filter((p) =>
    isConnected(p, publish),
  ).length;

  const meta = TITLES[view];

  return (
    <div className="app">
      <TopBar
        eyebrow={meta.eyebrow}
        title={meta.title}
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
        caseCount={VIRAL_CASES.length}
        connectedCount={connectedCount}
      />

      <main className="main">
        {view === 'cloner' ? (
          <ClonerPanel edit={edit} onUseScript={handleUseCloneScript} onNotice={notify} />
        ) : null}

        {view === 'reel' ? (
          <ReelEditor
            persona={stagePersona}
            lines={reelLines}
            image={image}
            images={images}
            fontsReady={fontsReady}
            tags={stageTags}
            edit={edit}
            onEditChange={updateEdit}
            tts={tts}
            onNotice={notify}
            onVideo={setVideo}
            onBack={() => setView('oneclick')}
          />
        ) : null}

        {view === 'oneclick' ? (
          <OneClickStudio
            persona={persona}
            pkg={pkg}
            video={video}
            actions={packageActions}
            onUseViral={useViralCase}
            onOpenViral={() => setView('viral')}
            onOpenConcept={() => {
              setView('concept');
              setOpenStep('concept');
            }}
            onGoPublish={() => setView('publish')}
            onCopyThread={packageActions.copyThread}
            onCopyYoutube={packageActions.copyYoutube}
            onOpenCloner={() => setView('cloner')}
            onOpenReel={() => setView('reel')}
          />
        ) : null}

        {view === 'concept' ? (
          <ConceptBuilder
            persona={persona}
            update={update}
            ai={ai}
            image={image}
            images={images}
            imageStatus={imageStatus}
            concept={concept}
            onPickConcept={handlePickConcept}
            onPickStyle={handlePickStyle}
            onNotice={notify}
            openStep={openStep}
            setOpenStep={setOpenStep}
            tts={tts}
            onTtsChange={handleTtsChange}
            pkg={pkg}
            actions={packageActions}
            fontsReady={fontsReady}
            onGoViral={() => setView('viral')}
            onGoPublish={() => setView('publish')}
            edit={edit}
            onEditChange={updateEdit}
            reelLines={reelLines}
          />
        ) : null}

        {view === 'viral' ? (
          <ViralBank
            selectedId={selectedViral}
            onSelect={setSelectedViral}
            onUse={useViralCase}
            onNotice={notify}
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

        {view === 'publish' ? (
          <PublishPanel
            settings={publish}
            onChange={handlePublishChange}
            pkg={pkg}
            video={video}
            onDownloadZip={() => void handleDownloadZip()}
            onCopyThread={packageActions.copyThread}
            onCopyYoutube={packageActions.copyYoutube}
            onNotice={notify}
            onGoConcept={() => setView('oneclick')}
          />
        ) : null}

        {view === 'settings' ? (
          <SettingsPanel ai={ai} onChange={handleAiChange} onNotice={notify} />
        ) : null}
      </main>

      <aside className="rightpane">
        <VideoStage
          persona={stagePersona}
          lines={reelLines}
          image={image}
          images={images}
          fontsReady={fontsReady}
          tags={stageTags}
          edit={edit}
          onEditChange={updateEdit}
          onNotice={notify}
          registerRenderer={(fn) => {
            rendererRef.current = fn;
          }}
          onVideo={setVideo}
          tts={tts}
          onOpenEditor={() => setView('reel')}
        />

        <div className="sidecard">
          <div className="sidecard__head">
            <h3>{pkg ? '지금 만든 패키지' : '이 인물의 프롬프트'}</h3>
            <span className="tag">{pkg ? (pkg.source === 'viral' ? pkg.sourceId : '내 인물') : 'AI 프롬프트'}</span>
          </div>
          {pkg ? (
            <>
              <p className="sidecard__text">{pkg.title}</p>
              <p className="hint">
                {pkg.lines.length}컷 · 카드 {pkg.cards.length}장 · 스레드 {pkg.thread.length}개
              </p>
              <button
                type="button"
                className="btn btn--ghost btn--block"
                onClick={() => {
                  setPkg(null);
                  setVideo(null);
                }}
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
                onClick={() => void copyText(buildPersonaPrompt(persona), '프롬프트')}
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
              <span>목소리</span>
              <strong>{tts.engine === 'auto' ? '자동' : tts.engine === 'chirp' ? 'Chirp3-HD' : tts.engine === 'browser' ? '브라우저' : '합성 톤'}</strong>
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
            <li>
              <span>업로드</span>
              <strong>{connectedCount > 0 ? `${connectedCount}채널 연결` : '미연결'}</strong>
            </li>
          </ul>
        </div>
      </aside>

      {toast ? (
        <div className={`toast toast--${toast.tone}`} role="status">
          {toast.message}
        </div>
      ) : null}

      {busy === 'zip' || busy === 'cards' ? (
        <div className="busyOverlay" role="status">
          <div className="busyOverlay__card">
            <span className="spinner__dot" />
            <strong>{busy === 'zip' ? '패키지 ZIP을 묶는 중…' : '카드뉴스를 그리는 중…'}</strong>
            <span>잠시만 기다려 주세요.</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
