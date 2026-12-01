/**
 * types.ts — 맞춤 사주(만세력) 쪽 산출물 타입.
 *
 * 스튜디오 v2 본체(src/lib/types.ts)와 이름이 겹치지 않도록 이 폴더 안에서만 씁니다.
 * 팩(주제) 쪽 타입은 v2의 ContentPack을 그대로 받습니다 — 필드 모양이 같습니다.
 */

export type CategoryId = 'love' | 'family' | 'work' | 'money' | 'newyear';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  short: string;
  emoji: string;
  hint: string;
  /** 화면·영상 그라데이션 (왼쪽 → 오른쪽) */
  accent: [string, string];
  /** 강조 글자색 */
  ink: string;
}

/** 스튜디오가 실제로 그리는 콘텐츠 한 편 */
export interface Slide {
  /** 표지면 cover, 본문이면 body, 마지막이면 cta */
  kind: 'cover' | 'body' | 'cta';
  /** 작은 라벨 (01 표지 / 본문1 …) */
  label: string;
  /** 큰 글씨 (줄바꿈 \n 포함) */
  big: string;
  /** 본문 (줄바꿈 \n 포함, 여러 문장) */
  body: string;
  /** 하단 작은 안내 (표지 키워드 등) */
  foot?: string;
}

/** 릴스 장면 하나 — 나레이션 한 줄 묶음이 자막이 됩니다 */
export interface Scene {
  /** 이 장면이 화면에 머무는 시간(초) */
  dur: number;
  /** 화면 큰 글씨 */
  head: string;
  /** 자막 줄들 (한 줄 = 한 줄) */
  lines: string[];
  kind: 'hook' | 'body' | 'cta';
}

export interface ContentPack {
  id: string;
  categoryId: CategoryId;
  title: string;
  /** 영상 장면 */
  scenes: Scene[];
  /** 카드뉴스 5장 */
  slides: Slide[];
  /** 표지 위 작은 라벨 */
  kicker: string;
  /** 스레드 본문 (질문 포함) */
  thread: string;
  /** 인스타 캡션 + 해시태그 */
  instagram: string;
  /** 네이버 블로그 초안 (김나윤 님 말투) */
  blog: string;
  /** 나레이션 전체 대본 (TTS/더빙용) */
  narration: string;
  /** 해시태그만 */
  hashtags: string[];
  /** 맞춤 사주 라인 (없으면 null) */
  chart: ChartSummary | null;
}

export interface ChartSummary {
  /** 예: '경오일주' */
  dayPillar: string;
  /** 예: '경금' */
  dayMaster: string;
  /** 예: '금 3 · 화 2 · 토 1 · 수 1 · 목 1' */
  elementLine: string;
  /** 예: '관성 3 · 비겁 2 · 식상 2 · 재성 1' */
  tenGodLine: string;
  /** 예: '을유 대운 (32~41세)' */
  luckLine: string;
  /** 표지에 붙는 짧은 배지 */
  badge: string;
  /** 본문에 끼워 넣은 맞춤 문장 3개 */
  lines: string[];
  /** 명식 네 기둥 (연/월/일/시) */
  pillars: string[];
}
