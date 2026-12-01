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

const TONE_LINE: Record<ToneId, (name: string) => string> = {
  bosal: (name) => `안녕하세요, ${name}이에요. 오늘 이야기 천천히 같이 풀어 볼게요.`,
  doryeong: (name) => `${name}이라 하오. 오늘은 짧고 또렷하게 짚어 드리겠소.`,
  counsel: (name) => `${name}입니다. 요즘 어떤 마음이 가장 먼저 떠오르시나요?`,
  plain: (name) => `${name}입니다. 오늘은 세 가지만 순서대로 확인해 보겠습니다.`,
};

export function buildScript(p: Project, concept: Concept, name: string): string[] {
  const covers = concept.covers;
  return [
    TONE_LINE[p.tone](name),
    `${concept.target}, ${concept.worry}.`,
    `${covers[0]}부터 볼게요. 지금 상황을 한 줄로 적어 보시면 좋아요.`,
    `다음은 ${covers[1]}. 여기서 기준이 하나만 달라져도 결과가 달라집니다.`,
    `마지막은 ${covers[2]}. 오늘은 한 가지만 해 보세요.`,
    '기억하세요. 사주는 정해진 답이 아니라, 고르는 기준을 알려 주는 지도예요.',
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
