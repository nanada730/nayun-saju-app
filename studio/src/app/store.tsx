/**
 * store.tsx — 앱 전체가 공유하는 프로젝트 상태.
 * 고른 콘셉트·이름·성별·스타일·컬러가 오른쪽 「내 영상 미리보기」에 바로 반영됩니다.
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { CONCEPTS } from './data/concepts';
import type { CategoryId, Concept } from './data/concepts';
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

export type Project = {
  tab: TabId;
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
};

const DEFAULT_PROJECT: Project = {
  tab: 'studio',
  conceptId: 'love-01',
  category: 'all',
  query: '',
  name: '썸에서 연인으로 보살',
  nameChecked: true,
  gender: '여성',
  age: '30대',
  renderMode: '실사 AI 가상인물',
  styleId: 'hanbok-cream',
  customPrompt:
    '따뜻한 꽃빛 공간에서 사랑의 성향과 관계의 고민을 함께 풀어 주는 사주 전문가. 친절인지 호감인지 헷갈리고 관계가 모호함',
  colorMode: 'recolor',
  paletteId: 'true-red',
  family: '전체',
  generated: false,
  pickedTile: 'front',
  tone: 'bosal',
  voiceURI: '',
  rate: 1,
  subtitleStyle: 'basic',
  subtitleOn: true,
  lines: null,
  captionIndex: 0,
};

const STORAGE_KEY = 'haemuri-seller-project-v1';

function load(): Project {
  if (typeof localStorage === 'undefined') return DEFAULT_PROJECT;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROJECT;
    const parsed = JSON.parse(raw) as Partial<Project>;
    return { ...DEFAULT_PROJECT, ...parsed, tab: 'studio' };
  } catch {
    return DEFAULT_PROJECT;
  }
}

type Store = {
  p: Project;
  set: (patch: Partial<Project>) => void;
  concept: Concept;
  style: StylePreset;
  palette: (typeof PALETTES)[number];
  script: string[];
  displayName: string;
  setLines: (lines: string[] | null) => void;
};

const Ctx = createContext<Store | null>(null);

export function nameFor(concept: Concept, gender: Gender): string {
  const base = concept.title.replace(/\s*(보살|도령|도사|해설가)$/, '');
  return gender === '남성' ? `${base} 도령` : `${base} 보살`;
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
  doryeong: (name) => `정확한 것은 여덟 글자를 봐야 아오. 프로필 링크에서 보시오.`,
  counsel: (name) => `당신 사주에서 이게 어디쯤인지, 프로필 링크에서 여덟 글자로 같이 확인해요.`,
  plain: (name) => `정확한 위치는 생년월일 여덟 자로 확인합니다. 프로필 링크에서 무료로 보실 수 있습니다.`,
};

/**
 * 릴스 대본 6컷 — 훅 → 공감 → 사주 풀이 3컷 → 구매(상세 풀이) 유도 CTA.
 * 컷마다 화면(표정 5종)과 자막, 나레이션이 함께 넘어갑니다.
 */
export function buildScript(p: Project, concept: Concept, name: string): string[] {
  const [c0, c1, c2] = concept.covers;
  const worry = concept.worry.replace(/\s+/g, ' ').trim();
  return [
    // 1 · 훅 — 시청자가 자기 얘기라고 멈추는 질문
    concept.quote,
    // 2 · 공감 + 이름
    TONE_OPEN[p.tone](name, worry),
    // 3 · 풀이 1 — 기질
    `${c0}. 여덟 글자에서 이 자리는 기질이 먼저 드러나는 곳이에요.`,
    // 4 · 풀이 2 — 기준
    `${c1}. 기준이 하나만 달라져도 결과가 달라집니다.`,
    // 5 · 풀이 3 — 오늘 할 한 가지(나머지는 앱으로 넘기는 열린 결말)
    `${c2}. 오늘은 이것 하나만 해 보세요. 나머지는 아직 정하지 마시고요.`,
    // 6 · CTA
    TONE_CTA[p.tone](name),
  ];
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [p, setP] = useState<Project>(load);
  const saveRef = useRef(0);

  const set = (patch: Partial<Project>) => setP((prev) => ({ ...prev, ...patch }));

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
    const concept = CONCEPTS.find((x) => x.id === p.conceptId) ?? CONCEPTS[0];
    const style = STYLE_PRESETS.find((s) => s.id === p.styleId) ?? STYLE_PRESETS[0];
    const palette = PALETTES.find((x) => x.id === p.paletteId) ?? PALETTES[0];
    const displayName = p.name.trim() || nameFor(concept, p.gender);
    return {
      p,
      set,
      concept,
      style,
      palette,
      displayName,
      script: p.lines ?? buildScript(p, concept, displayName),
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
