/**
 * script.ts — 영상(화면 녹화 3개, 총 4분 18초)을 옮긴 타임라인.
 * 장면 순서·길이·자막은 녹화본에서 잰 값이고, 나레이션은 같은 흐름으로 새로 쓴 대사입니다.
 */

export type SceneKind = 'intro' | 'doubt' | 'trust' | 'click' | 'emblem' | 'app';
export type AppStep = 'concept' | 'gender' | 'color' | 'upload' | 'style' | 'generate';

export type Scene = {
  id: string;
  kind: SceneKind;
  step?: AppStep;
  /** 초 */
  duration: number;
  /** 음성(TTS)으로 읽는 대사 */
  narration: string;
  /** 검은 띠에 크게 얹히는 안내 문구 — 녹화본과 같은 표기 */
  annotation?: string;
  /** 목차 이름 */
  chapter: string;
};

export const SCENES: Scene[] = [
  {
    id: 'intro',
    kind: 'intro',
    duration: 13,
    chapter: '오늘 가져갈 두 가지',
    narration:
      'AI 사주로 돈 버는 방법, 오늘 두 가지만 가져가시면 됩니다. 첫째, AI 사주 전문가 영상 만들기. 둘째, AI 사주 리포트 자동화 만들기.',
  },
  {
    id: 'doubt',
    kind: 'doubt',
    duration: 8,
    chapter: '어려울까 봐',
    narration: '처음엔 다들 이렇게 물어요. 하, 어려운 거 아니야? 하고요. 아니에요.',
  },
  {
    id: 'trust',
    kind: 'trust',
    duration: 20,
    chapter: '저만 믿으라고',
    narration:
      '제가 처음부터 말씀드렸죠. 저만 믿으라고. 도구는 이미 다 만들어져 있고, 여러분은 순서대로 따라오기만 하면 됩니다.',
  },
  {
    id: 'click',
    kind: 'click',
    duration: 5,
    chapter: '마우스로 딸깍',
    narration: '여러분은 마우스로 딸깍, 하면 됩니다.',
  },
  {
    id: 'emblem',
    kind: 'emblem',
    duration: 6,
    chapter: 'AI 사주 전문가 만들기',
    narration: '이제 같이 해볼까요. AI 사주 전문가 만들기, 지금부터 시작합니다.',
  },
  {
    id: 'app-concept',
    kind: 'app',
    step: 'concept',
    duration: 38,
    chapter: '1. 컨셉 설정',
    annotation: '컨셉 설정 클릭',
    narration:
      '왼쪽 메뉴에서 AI 컨셉 만들기를 눌러 주세요. 컨셉트 콘텐츠에서 누구의 고민을 풀어 줄지 고르면, 그 사람에게 맞는 컨셉 카드가 자동으로 정리됩니다.',
  },
  {
    id: 'app-gender',
    kind: 'app',
    step: 'gender',
    duration: 35,
    chapter: '2. 성별·스타일 설정',
    annotation: '성별 스타일 설정 클릭',
    narration:
      '다음은 성별 스타일 설정입니다. 같은 고민이라도 남성과 여성, 연령에 따라 말투와 사례가 달라져요. 마음에 드는 스타일을 고르면 됩니다.',
  },
  {
    id: 'app-color',
    kind: 'app',
    step: 'color',
    duration: 35,
    chapter: '3. 색깔 업로드',
    annotation: '색깔 업로드 설정 클릭',
    narration:
      '색깔 업로드 설정에서는 브랜드 컬러와 배경 톤을 정합니다. 내 채널의 색을 그대로 쓰면 영상이 훨씬 자연스러워집니다.',
  },
  {
    id: 'app-upload',
    kind: 'app',
    step: 'upload',
    duration: 30,
    chapter: '4. 인물 업로드',
    annotation: '인물 업로드 클릭',
    narration:
      '인물 업로드에서는 내 사진이나 마음에 드는 모델 사진을 올립니다. 얼굴이 잘 보이는 정면 사진 한 장이면 충분합니다.',
  },
  {
    id: 'app-style',
    kind: 'app',
    step: 'style',
    duration: 25,
    chapter: '5. 인물 스타일',
    annotation: '인물 스타일 클릭',
    narration:
      '인물 스타일에서 한복, 정장, 캐주얼 중 하나를 고르면 사주 채널에 맞는 분위기로 정리됩니다.',
  },
  {
    id: 'app-generate',
    kind: 'app',
    step: 'generate',
    duration: 43,
    chapter: '6. AI 인물 생성',
    annotation: 'ai 인물 생성 중',
    narration:
      '이제 생성 버튼만 누르면 끝입니다. AI가 표정과 구도가 다른 인물을 여러 장 만들어 줍니다. 마음에 드는 인물을 고르고 자막만 얹으면 릴스 한 편이 완성됩니다.',
  },
];

/** 자막을 끘을 때 나오는 안내 문구 — 녹화본에 깔려 있던 그대로 */
export const NOTICE_LINES = [
  '쾌적한 방송 진행을 위해 악성 댓글 및 방송 방해성 댓글은 삭제될 수 있습니다.',
  '무료 강의 자료는 라이브 종료 후 카카오톡 채팅방에서 전달됩니다.',
];

export type Cue = { scene: Scene; index: number; start: number; end: number };

export const CUES: Cue[] = (() => {
  let at = 0;
  return SCENES.map((scene, index) => {
    const cue = { scene, index, start: at, end: at + scene.duration };
    at += scene.duration;
    return cue;
  });
})();

export const TOTAL = CUES.reduce((sum, c) => sum + c.scene.duration, 0);

export function cueAt(t: number): Cue {
  const clamped = Math.max(0, Math.min(t, TOTAL - 0.001));
  for (const cue of CUES) {
    if (clamped < cue.end) return cue;
  }
  return CUES[CUES.length - 1];
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
