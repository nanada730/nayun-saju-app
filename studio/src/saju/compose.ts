/**
 * 팩 주제 → 스튜디오 산출물(영상 장면·카드 5장·스레드/인스타/블로그 글).
 * 팩 문구는 그대로 쓰고, 맞춤 사주가 있으면 '명식에서 나온 문장'만 한 줄씩 더합니다.
 */
import type { ContentPack as PackTopic } from '../lib/types';
import { categoryOf } from './meta';
import { APP_URL, bodyLines, len } from './text-rules';
import type { ChartSummary, ContentPack, Scene, Slide } from './types';

/** 카테고리별 해시태그 — 인스타·블로그 끝에 붙습니다. */
const TAGS: Record<string, string[]> = {
  love: ['#사주', '#연애운', '#궁합', '#재회', '#연애심리'],
  family: ['#사주', '#가족관계', '#인간관계', '#부모자식', '#마음상담'],
  work: ['#사주', '#직장운', '#이직', '#진로', '#커리어'],
  money: ['#사주', '#재물운', '#돈관리', '#소비습관', '#금전운'],
  newyear: ['#사주', '#신년운세', '#2027정미년', '#세운', '#한해운세'],
};

const BLOG_OPEN: Record<string, string[]> = {
  love: ['오늘은 요 얘기 해볼게요', '요즘 이런 말 많이 듣는다요', '연애 얘기 좋아하시죠'],
  family: ['오늘은 집 얘기 잠깐 해볼게요', '요즘 이런 고민 많다더라고요', '가족 얘기는 늘 조심스럽답니다'],
  work: ['오늘은 일 얘기 해볼게요', '요즘 회사 고민 많은 분들 많죠', '이직 고민 있으신 분들께'],
  money: ['오늘은 돈 얘기 살짝 해볼게요', '요즘 통장 보면서 한숨 쉬셨죠', '돈은 참 이상하답니다'],
  newyear: ['벌써 2027년 얘기를 해볼게요', '새해 계획 세우셨나요', '해가 바뀌는 얘기 좋아하시죠'],
};

const BLOG_MID: Record<string, string[]> = {
  love: ['저도 이 부분에서 한참 멈췄답니다', '읽다 보면 딱 내 얘기 같죠', '이건 성격 문제가 아니더라고요'],
  family: ['저도 이 대목에서 마음이 좀 놓였어요', '집안일은 늘 정답이 없답니다', '이거 알고 나면 조금 덜 서운해요'],
  work: ['저도 회사 다니면서 많이 느꼈어요', '이건 노력 문제가 아니더라고요', '이직은 타이밍이 반이랍니다'],
  money: ['저도 이건 진짜 공감했어요', '돈은 세는 것보다 흐름이더라고요', '이거 알고 나면 덜 불안해요'],
  newyear: ['저도 달력 새로 걸고 한참 멈췄답니다', '새해 다짐은 2월이 진짜랍니다', '한 해는 천천히 오더라고요'],
};

const BLOG_FILL: Record<string, string[]> = {
  love: [
    '연애는 늘 사람 문제인 줄 알았는데요',
    '막상 겪어 보면 내 자리 문제일 때가 많더라고요',
    '그래서 오늘은 조금 다르게 얘기해 볼게요',
    '상대를 바꾸는 일보다 내 자리를 아는 게 먼저랍니다',
  ],
  family: [
    '가족은 가까워서 더 어렵답니다',
    '밖에서는 잘 하면서 집에서만 서운한 일 있죠',
    '그건 효도 문제가 아니라 순서 문제더라고요',
    '오늘은 그 순서를 한번 볼게요',
  ],
  work: [
    '일은 노력만으로 안 되는 부분이 있더라고요',
    '저도 한참 헤맸던 얘기라 조심스럽게 꺼내 봅니다',
    '회사를 옮기는 일보다 방향을 아는 게 먼저예요',
    '그래서 오늘은 이 얘기를 해볼게요',
  ],
  money: [
    '돈은 참 이상하게도 내 습관을 그대로 보여 줍니다',
    '버는 것보다 남기는 게 어렵다는 말 정말 맞더라고요',
    '저도 이 부분은 아직 배우는 중이에요',
    '오늘은 조금 가볍게 얘기해 볼게요',
  ],
  newyear: [
    '해가 바뀌면 다 달라질 줄 알았는데요',
    '달력은 바뀌었는데 마음은 그대로일 때 있죠',
    '그게 이상한 게 아니더라고요',
    '오늘은 그 얘기를 해볼게요',
  ],
};

const BLOG_STORY: Record<string, string[]> = {
  love: [
    '저는 예전에 이 사람이랑 안 맞나 싶어서 몇 번을 갈등했는데요',
    '나중에 보니 그 달만 지나면 같은 얘기가 우습게 들리더라고요',
    '사람이 바뀐 게 아니라 때가 지나간 거였어요',
  ],
  family: [
    '집에서 나오는 말은 대개 밖에서 못 한 말이더라고요',
    '그래서 집에서만 예민해지는 건 이상한 게 아니에요',
    '한 번은 그 말을 그대로 받아 적어 본 적이 있는데요',
    '적어 놓고 보니 제가 하고 싶은 말이 딱 한 줄이었어요',
  ],
  work: [
    '저는 오래 일을 못 버티는 편이라 늘 제가 문제인 줄 알았어요',
    '그런데 방식이 안 맞으면 아무리 노력해도 안 늘더라고요',
    '내가 잘하는 방식부터 찾으니까 그다음이 편해졌어요',
  ],
  money: [
    '저는 돈이 들어오면 먼저 뭐든 사고 싶더라고요',
    '그 마음이 나쁜 건 아니지만 남는 것도 없었어요',
    '이번 달에 쓴 돈을 한 번 적어 보니까 이유가 보이더라고요',
  ],
  newyear: [
    '저도 1월마다 다집을 세우고 2월에 잊어버리곤 했어요',
    '올해는 달력을 두 번 펴 봤는데 그게 더 맞더라고요',
    '조급한 마음은 내가 만든 거였어요',
  ],
};

const BLOG_CLOSE: Record<string, string[]> = {
  love: ['오늘은 여기까지 해볼게요 ㅎㅎ', '다음엔 궁합 얘기로 또 올게요'],
  family: ['오늘은 여기까지예요', '다음엔 다른 자리 얘기로 올게요'],
  work: ['오늘은 여기까지 해볼게요', '다음엔 적성 얘기로 올게요'],
  money: ['오늘은 여기까지 살짝 해볼게요', '다음엔 모으는 얘기로 또 올게요'],
  newyear: ['오늘은 여기까지 해볼게요', '다음엔 달별 얘기로 올게요'],
};

const pick = <T,>(arr: T[], seed: number): T => arr[Math.abs(seed) % arr.length];

/** 나레이션 길이로 장면 길이를 정합니다 (한글 TTS 여유 있게) */
function durationOf(lines: string[], kind: Scene['kind']): number {
  const syll = lines.reduce((n, l) => n + len(l.replace(/[.]/g, '')), 0);
  const base = kind === 'hook' ? 2.6 : kind === 'cta' ? 2.2 : 1.8;
  const d = base + syll / 12;
  return Math.round(Math.min(6.4, Math.max(2.6, d)) * 10) / 10;
}

function buildScenes(topic: PackTopic, chart: ChartSummary | null): Scene[] {
  const r = topic.reels;
  const scenes: Scene[] = [
    { kind: 'hook', dur: 0, head: r.hook.join('\n'), lines: [] },
    { kind: 'body', dur: 0, head: r.cut1[0], lines: r.cut1.slice(1) },
    { kind: 'body', dur: 0, head: r.cut2[0], lines: r.cut2.slice(1) },
    { kind: 'body', dur: 0, head: r.cut3[0], lines: r.cut3.slice(1) },
    { kind: 'cta', dur: 0, head: r.cta[0], lines: r.cta.slice(1) },
  ];
  if (chart) {
    // 명식에서 나온 한 줄을 두 장면 자막에만 살짝 얹습니다 (팩 문구는 그대로).
    scenes[2].lines = [...scenes[2].lines, chart.lines[0]];
    scenes[3].lines = [...scenes[3].lines, chart.lines[1]];
  }
  for (const s of scenes) {
    s.dur = durationOf([s.head, ...s.lines], s.kind);
  }
  return scenes;
}

function buildSlides(topic: PackTopic, chart: ChartSummary | null): Slide[] {
  return topic.cards.map((c, i) => {
    const kind: Slide['kind'] = i === 0 ? 'cover' : i === topic.cards.length - 1 ? 'cta' : 'body';
    let body = c.body;
    if (chart && kind === 'body') {
      // 02·03·04 본문 끝에 명식 문장 한 줄씩
      body = `${body}\n${chart.lines[i - 1]}`;
    }
    const foot = i === 0 ? (chart ? `${c.body} · ${chart.badge}` : c.body) : undefined;
    return { kind, label: c.label, big: c.big, body, foot };
  });
}

function hashtagsFor(topic: PackTopic): string[] {
  const base = TAGS[topic.categoryId] ?? ['#사주'];
  const extra = topic.keywords.slice(0, 2).map((k) => `#${k.replace(/\s/g, '')}`);
  return Array.from(new Set([...base, ...extra]));
}

function buildThread(topic: PackTopic, chart: ChartSummary | null): string {
  const parts = [topic.thread.trim()];
  if (chart) parts.push(`내 여덟 글자로 보면 이래요.\n${chart.lines[0]}`);
  parts.push(topic.question);
  parts.push(`내 여덟 글자는 여기서 무료로 볼 수 있어요.\n${APP_URL}`);
  return parts.join('\n\n');
}

function buildInstagram(topic: PackTopic, chart: ChartSummary | null, tags: string[]): string {
  const c = topic.cards;
  const lines = [
    topic.reels.hook.join(' '),
    '',
    `${c[1].big.replace(/\n/g, ' ')} — ${c[1].body}`,
    '',
    `${c[2].big.replace(/\n/g, ' ')} — ${c[2].body}`,
    '',
    `${c[3].big.replace(/\n/g, ' ')} — ${c[3].body}`,
  ];
  if (chart) lines.push('', `내 명식으로 보면 ${chart.lines[2]}`);
  lines.push(
    '',
    `${c[4].big.replace(/\n/g, ' ')}`,
    c[4].body.split('\n')[0],
    `프로필 링크 · ${APP_URL}`,
    '',
    tags.join(' '),
  );
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function buildBlog(topic: PackTopic, chart: ChartSummary | null, seed: number, tags: string[]): string {
  const c = topic.cards;
  const cat = topic.categoryId;
  const blocks: string[] = [
    topic.title,
    '',
    `${pick(BLOG_OPEN[cat], seed)}.`,
    '',
    topic.reels.hook.join(' '),
    '',
    `${pick(BLOG_FILL[cat], seed + 1)}.`,
    `${pick(BLOG_FILL[cat], seed + 2)}.`,
    '',
    c[1].big.replace(/\n/g, ' '),
    '',
    c[1].body,
    '',
    pick(BLOG_MID[cat], seed + 1) + '.',
    '',
    c[2].big.replace(/\n/g, ' '),
    '',
    c[2].body,
    '',
    pick(BLOG_MID[cat], seed + 2) + '.',
    `${pick(BLOG_FILL[cat], seed + 3)}.`,
    '',
    c[3].big.replace(/\n/g, ' '),
    '',
    c[3].body,
    '',
    pick(BLOG_MID[cat], seed + 3) + '.',
  ];
  if (chart) {
    blocks.push('', '제 사주로 보면 이렇게 나왔어요.', '', chart.lines[0], '', chart.lines[2]);
  }
  blocks.push(
    '',
    '제 얘기를 조금 보태면요.',
    '',
    ...BLOG_STORY[cat],
    '',
    '한번 나한테 물어볼게요.',
    topic.question,
    '답을 안 적어도 괜찮아요. 머리에 한 번 스쳐 지나가면 돼요.',
    '',
    '정리하면 이래요.',
    '',
    c[4].big.replace(/\n/g, ' '),
    '',
    c[4].body.split('\n')[0],
    '',
    '사주는 정답보다 지도에 가까워요.',
    '내가 어디서 자주 걸리는지 알면, 같은 자리에서 덜 다치니까요.',
    '',
    '오늘 얘기가 다 맞지 않아도 괜찮아요. 한 번 떠올려 보는 것만으로도 충분하답니다.',
    '',
    '내 여덟 글자가 궁금하면 아래에서 무료로 볼 수 있어요.',
    '시각을 몰라도 세 글자로 봐 주니까 걱정 안 하셔도 돼요.',
    APP_URL,
    '',
    '입력한 정보는 기기에만 저장되고 광고는 없답니다.',
    '',
    pick(BLOG_CLOSE[cat], seed + 3),
    '',
    '오늘도 수고 많으셨어요.',
    '',
    '혹시 오늘 얘기 중에 마음에 걸리는 게 하나 있었다면, 그게 오늘의 힌트예요.',
    '',
    '읽어 주셔서 고맙습니다. 다음 글에서 또 뵈어요.',
    '',
    tags.join(' '),
  );
  return blocks.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function buildPack(topic: PackTopic, chart: ChartSummary | null = null): ContentPack {
  const cat = categoryOf(topic.categoryId);
  const seed = topic.id.split('').reduce((n, ch) => n + ch.charCodeAt(0), 0);
  const tags = hashtagsFor(topic);
  const scenes = buildScenes(topic, chart);
  const slides = buildSlides(topic, chart);
  const narration = scenes.map((s) => [s.head, ...s.lines].join('\n')).join('\n');
  return {
    id: topic.id,
    categoryId: topic.categoryId,
    title: topic.title,
    kicker: `${cat.emoji} ${cat.label}`,
    scenes,
    slides,
    thread: buildThread(topic, chart),
    instagram: buildInstagram(topic, chart, tags),
    blog: buildBlog(topic, chart, seed, tags),
    narration,
    hashtags: tags,
    chart,
  };
}

/** 카드 본문을 화면용 줄 배열로 (편집 후에도 같은 규칙) */
export const slideBodyLines = (slide: Slide): string[] => bodyLines(slide.body);

/** 영상 전체 길이 */
export const totalDuration = (scenes: Scene[]): number =>
  Math.round(scenes.reduce((n, s) => n + s.dur, 0) * 10) / 10;
