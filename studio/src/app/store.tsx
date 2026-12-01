/**
 * store.tsx — 앱 전체가 공유하는 프로젝트 상태.
 *
 * 고른 상황(또는 콘셉트)·이름·성별·스타일·컬러·목소리가
 * 오른쪽 「내 영상 미리보기」와 릴스 저장에 바로 반영됩니다.
 *
 * 상황을 고르면 lib/situationEngine이 6컷 대본·자막·카드 5장·게시 문구를
 * 한 번에 조합하고, 그 결과가 이 상태를 통해 앱 전체로 퍼집니다.
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { CONCEPTS } from './data/concepts';
import type { CategoryId, Concept } from './data/concepts';
import { situationOf, type Situation } from './data/situations';
import { composeKit, toCaption, type Kit } from './lib/situationEngine';
import { DEFAULT_TTS_VOICE } from './lib/tts';
import {
  LIBRARY_PEOPLE,
  PALETTES,
  STYLE_PRESETS,
  type Age,
  type Gender,
  type PaletteFamily,
  type RenderMode,
  type StylePreset,
  type SubtitleStyleId,
  type ToneId,
} from './data/styles';

export type TabId =
  | 'products'
  | 'studio'
  | 'combo'
  | 'review'
  | 'orders'
  | 'settle'
  | 'ads'
  | 'meta'
  | 'account';

export type TtsProvider = 'google' | 'browser';

export type Project = {
  tab: TabId;
  /** 고른 상황 — 비어 있으면 예전 콘셉트(conceptId)를 씁니다. */
  situationId: string;
  /** 상황 질문 답 (질문 id → 고른 답) — 말투만 맞춥니다. */
  asks: Record<string, string>;
  /** 다시 생성 횟수 — 훅·CTA 조합이 바뀝니다. */
  variant: number;
  conceptId: string;
  category: CategoryId | 'all';
  query: string;
  name: string;
  nameChecked: boolean;
  gender: Gender;
  age: Age;
  renderMode: RenderMode;
  styleId: string;
  customPrompt: string;
  colorMode: 'keep' | 'recolor' | 'custom' | 'ai';
  paletteId: string | null;
  family: PaletteFamily | '전체';
  generated: boolean;
  pickedTile: string;
  tone: ToneId;
  voiceURI: string;
  rate: number;
  subtitleStyle: SubtitleStyleId;
  subtitleOn: boolean;
  lines: string[] | null;
  captionIndex: number;
  /** 목소리 — Google Chirp 3: HD 또는 브라우저 음성 */
  ttsProvider: TtsProvider;
  ttsKey: string;
  ttsVoice: string;
  ttsRate: number;
  /** 이번 주 자동 편성 기준일 (YYYY-MM-DD) */
  weekStart: string;
};

const DEFAULT_PROJECT: Project = {
  tab: 'studio',
  situationId: 'reunion-01',
  asks: {},
  variant: 0,
  conceptId: 'love-01',
  category: 'all',
  query: '',
  name: '재회 연락 타이밍 도령',
  nameChecked: true,
  gender: '여성',
  age: '30대',
  renderMode: '실사 AI 가상인물',
  styleId: 'moon-doryeong',
  customPrompt:
    '따뜻한 꽃빛 공간에서 사랑과 관계의 고민을 함께 풀어 주는 사주 전문가. 연락할까 망설이는 마음을 먼저 읽어 주는 사람',
  colorMode: 'recolor',
  paletteId: 'true-red',
  family: '전체',
  generated: false,
  pickedTile: 'front',
  tone: 'doryeong',
  voiceURI: '',
  rate: 1,
  subtitleStyle: 'basic',
  subtitleOn: true,
  lines: null,
  captionIndex: 0,
  ttsProvider: 'browser',
  ttsKey: '',
  ttsVoice: DEFAULT_TTS_VOICE,
  ttsRate: 0.96,
  weekStart: '',
};

const STORAGE_KEY = 'haemuri-seller-project-v2';

function load(): Project {
  if (typeof localStorage === 'undefined') return DEFAULT_PROJECT;
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem('haemuri-seller-project-v1');
    if (!raw) return DEFAULT_PROJECT;
    const parsed = JSON.parse(raw) as Partial<Project>;
    const merged = { ...DEFAULT_PROJECT, ...parsed, tab: 'studio' as const };
    // v1(상황 이전)에서 올라온 저장소면, 상황에 맞는 이름·말투·스타일로 다시 맞춥니다.
    if (!parsed.situationId) {
      const s = situationOf(merged.situationId);
      return {
        ...merged,
        situationId: s.id,
        name: `${s.label} ${s.archetype}`,
        nameChecked: true,
        tone: s.tone,
        styleId: s.styleId,
        paletteId: s.paletteId,
        lines: null,
        asks: {},
        variant: 0,
      };
    }
    return merged;
  } catch {
    return DEFAULT_PROJECT;
  }
}

type Store = {
  p: Project;
  set: (patch: Partial<Project>) => void;
  /** 상황을 고르면 이름·말투·스타일·팔레트까지 한 번에 맞춥니다. */
  pickSituation: (id: string) => void;
  /** 같은 상황에서 훅·CTA 조합을 바꿉니다. */
  regenerate: () => void;
  situation: Situation | null;
  concept: Concept;
  kit: Kit | null;
  style: StylePreset;
  palette: (typeof PALETTES)[number];
  script: string[];
  captions: string[];
  displayName: string;
  setLines: (lines: string[] | null) => void;
};

const Ctx = createContext<Store | null>(null);

const CAT_OF: Record<string, CategoryId> = {
  love: 'love',
  breakup: 'farewell',
  reunion: 'farewell',
  crush: 'love',
  marriage: 'marriage',
  work: 'work',
  money: 'money',
  relation: 'self',
  family: 'family',
  self: 'self',
  newyear: 'turn',
};

export function nameFor(concept: Concept, gender: Gender): string {
  const base = concept.title.replace(/\s*(보살|도령|도사|해설가|상담가)$/, '');
  return gender === '남성' ? `${base} 도령` : `${base} 보살`;
}

/** 상황 → 기존 콘셉트 구조(제목·타깃·고민·풀이)로 변환해 앱 전체가 같은 값을 쓰게 합니다. */
export function conceptFromSituation(situation: Situation): Concept {
  return {
    id: situation.id,
    cat: CAT_OF[situation.group] ?? 'turn',
    title: `${situation.label} ${situation.archetype}`,
    target: situation.target,
    worry: situation.worry,
    covers: [...situation.reads],
    quote: situation.hooks[0],
  };
}

/** 2번째 컷 — 시청자의 고민을 그대로 읽어 주며 이름을 밝힙니다(공감 + 궁금증 유지). */
const TONE_OPEN: Record<ToneId, (name: string, worry: string) => string> = {
  bosal: (name, worry) => `"${worry}" — 이 마음, 이유부터 볼게요. ${name}이에요.`,
  doryeong: (name, worry) => `"${worry}" — 그 이유, 사주에 다 적혀 있소. ${name}이라 하오.`,
  counsel: (name, worry) => `"${worry}" — 그 마음, 어디서 왔는지 같이 볼까요? ${name}입니다.`,
  plain: (name, worry) => `"${worry}" — 이 마음의 이유를 사주에서 확인하겠습니다. ${name}입니다.`,
};

/** 6번째 컷 — 상세 풀이로 넘기는 CTA. */
const TONE_CTA: Record<ToneId, (name: string) => string> = {
  bosal: (name) => `더 정확한 건 여덟 글자를 봐야 알 수 있어요. 프로필 링크에서 ${name}이 무료로 봐 드릴게요.`,
  doryeong: () => `정확한 것은 여덟 글자를 봐야 아오. 프로필 링크에서 보시오.`,
  counsel: () => `당신 사주에서 이게 어디쯤인지, 프로필 링크에서 여덟 글자로 같이 확인해요.`,
  plain: () => `정확한 위치는 생년월일 여덟 자로 확인합니다. 프로필 링크에서 무료로 보실 수 있습니다.`,
};

/**
 * 예전 콘셉트용 대본 6컷 — 상황을 고르지 않았을 때만 씁니다.
 * (상황을 고르면 situationEngine의 조합이 대신합니다)
 */
export function buildScript(p: Project, concept: Concept, name: string): string[] {
  const [c0, c1, c2] = concept.covers;
  const worry = concept.worry.replace(/\s+/g, ' ').trim();
  return [
    concept.quote,
    TONE_OPEN[p.tone](name, worry),
    `${c0}. 여덟 글자에서 이 자리는 기질이 먼저 드러나는 곳이에요.`,
    `${c1}. 기준이 하나만 달라져도 결과가 달라집니다.`,
    `${c2}. 오늘은 이것 하나만 해 보세요. 나머지는 아직 정하지 마시고요.`,
    TONE_CTA[p.tone](name),
  ];
}

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [p, setP] = useState<Project>(() => {
    const loaded = load();
    return { ...loaded, weekStart: loaded.weekStart || todayISO() };
  });
  const saveRef = useRef(0);

  const set = (patch: Partial<Project>) => setP((prev) => ({ ...prev, ...patch }));

  const pickSituation = (id: string) => {
    const s = situationOf(id);
    setP((prev) => ({
      ...prev,
      situationId: s.id,
      name: `${s.label} ${s.archetype}`,
      nameChecked: true,
      tone: s.tone,
      styleId: s.styleId,
      paletteId: s.paletteId,
      colorMode: 'recolor',
      lines: null,
      asks: {},
      variant: 0,
      captionIndex: 0,
    }));
  };

  const regenerate = () => setP((prev) => ({ ...prev, variant: prev.variant + 1, lines: null }));

  useEffect(() => {
    window.clearTimeout(saveRef.current);
    saveRef.current = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
      } catch {
        /* 저장 실패는 화면을 막지 않습니다. */
      }
    }, 300);
  }, [p]);

  useEffect(() => {
    document.documentElement.dataset.tab = p.tab;
  }, [p.tab]);

  const value = useMemo<Store>(() => {
    const situation = p.situationId ? situationOf(p.situationId) : null;
    const concept = situation
      ? conceptFromSituation(situation)
      : (CONCEPTS.find((x) => x.id === p.conceptId) ?? CONCEPTS[0]);
    const style = STYLE_PRESETS.find((s) => s.id === p.styleId) ?? STYLE_PRESETS[0];
    const palette = PALETTES.find((x) => x.id === p.paletteId) ?? PALETTES[0];
    const displayName = p.name.trim() || nameFor(concept, p.gender);
    const kit = situation
      ? composeKit({
          situationId: situation.id,
          tone: p.tone,
          name: displayName,
          variant: p.variant,
          asks: p.asks,
        })
      : null;
    const script = p.lines ?? (kit ? kit.script : buildScript(p, concept, displayName));
    const captions = p.lines
      ? p.lines.map(toCaption)
      : kit
        ? kit.captions
        : script.map(toCaption);
    return {
      p,
      set,
      pickSituation,
      regenerate,
      situation,
      concept,
      kit,
      style,
      palette,
      displayName,
      script,
      captions,
      setLines: (lines) => set({ lines }),
    };
  }, [p]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('StoreProvider 안에서만 쓸 수 있습니다.');
  return v;
}

export function usePeople() {
  return LIBRARY_PEOPLE;
}
