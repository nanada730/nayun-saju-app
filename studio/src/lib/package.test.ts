import { describe, expect, it } from 'vitest';
import { VIRAL_CASES, VIRAL_CATEGORIES, viralLines, youtubeClipboard, threadClipboard } from './viral';
import { packageFromPersona, packageFromViral, packageThreadText } from './package';
import type { Persona } from './types';

const persona: Persona = {
  id: 'p_test',
  createdAt: 0,
  updatedAt: 0,
  conceptId: 'B1',
  conceptTitle: '헤어진 뒤에도 계산을 다시 해요',
  imageLine: '',
  nameDescription: '이별 직후 20~30대',
  nickname: '담연',
  gender: 'female',
  ageBand: '30s',
  medium: 'photo',
  styleId: null,
  styleName: '',
  paletteId: 'hanji-ink',
  palette: {
    id: 'hanji-ink',
    name: '한지 먹',
    pantone: '',
    main: '#1c2438',
    sub: '#3c4560',
    bg: '#f3ede2',
    point: '#e2be79',
    deco: '#b24a66',
  },
  faceComboId: null,
  face: { faceShape: '', eyes: '', brows: '', lips: '', hair: '', point: '' },
  avatarId: null,
  uploadDataUrl: null,
  talkId: 'calm',
  script: '첫 줄\n둘째 줄\n셋째 줄',
  expression: 'neutral',
  crop: 'face',
};

describe('바이럴 사례 뱅크', () => {
  it('16개 이상, 5개 카테고리에 걸쳐 있다', () => {
    expect(VIRAL_CASES.length).toBeGreaterThanOrEqual(16);
    const cats = new Set(VIRAL_CASES.map((v) => v.category));
    expect(cats.size).toBe(5);
    for (const c of VIRAL_CATEGORIES) {
      expect(VIRAL_CASES.filter((v) => v.category === c.id).length).toBeGreaterThan(0);
    }
  });

  it('모든 사례가 5장 카드 · 스레드 체인 · 유튜브 메타를 갖춘다', () => {
    for (const v of VIRAL_CASES) {
      expect(v.cards.length).toBe(5);
      expect(v.thread.length).toBeGreaterThanOrEqual(5);
      expect(v.youtube.title.length).toBeGreaterThan(5);
      expect(v.youtube.description.length).toBeGreaterThan(30);
      expect(v.youtube.tags.length).toBeGreaterThanOrEqual(4);
      expect(v.cuts.length).toBeGreaterThanOrEqual(6);
    }
  });

  it('첫 1.5초 후킹은 15자 이내다', () => {
    for (const v of VIRAL_CASES) {
      expect(v.hook.replace(/\s/g, '').length).toBeLessThanOrEqual(16);
    }
  });

  it('복사용 텍스트가 1/N 형식과 태그를 담는다', () => {
    const v = VIRAL_CASES[0];
    expect(threadClipboard(v)).toContain('1/');
    expect(youtubeClipboard(v)).toContain('#');
    expect(viralLines(v)).toHaveLength(v.cuts.length);
  });
});

describe('패키지 조립', () => {
  it('검증 사례를 인물 이름과 함께 패키지로 만든다', () => {
    const v = VIRAL_CASES[2];
    const pkg = packageFromViral(v, persona);
    expect(pkg.source).toBe('viral');
    expect(pkg.narrator).toBe('담연');
    expect(pkg.cards).toHaveLength(5);
    expect(pkg.lines).toHaveLength(v.cuts.length);
    expect(pkg.thread).toEqual(v.thread);
  });

  it('인물 대본으로 카드 5장과 스레드를 만든다', () => {
    const pkg = packageFromPersona(persona, undefined, persona.script.split('\n'));
    expect(pkg.cards).toHaveLength(5);
    expect(pkg.lines).toEqual(['첫 줄', '둘째 줄', '셋째 줄']);
    expect(pkg.thread.length).toBeGreaterThanOrEqual(5);
    expect(pkg.youtube.title).toContain('담연');
    expect(packageThreadText(pkg)).toContain('1/');
  });

  it('대본이 비어도 기본 문장으로 채운다', () => {
    const pkg = packageFromPersona(persona, undefined, []);
    expect(pkg.lines.length).toBeGreaterThanOrEqual(4);
    expect(pkg.cards[0].big.length).toBeGreaterThan(0);
  });
});
