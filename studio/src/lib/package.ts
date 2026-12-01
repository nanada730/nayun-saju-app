/**
 * package.ts — 「딸각! 전체 패키지」 조립기.
 * 바이럴 사례 하나 또는 빌더에서 만든 인물 하나로
 *   릴스 대본 · 카드뉴스 5장 · 스레드 체인 · 유튜브 제목/설명/태그
 * 를 한 번에 만듭니다. 키가 없어도 항상 같은 결과가 나오는 로컬 조합입니다.
 */
import { subject, toRo } from './josa';
import type { ConceptCard, Persona } from './types';
import type { ViralCase } from './viral';
import { youtubeClipboard } from './viral';

export interface PackageCard {
  label: string;
  big: string;
  body: string;
}

export interface PackageYoutube {
  title: string;
  description: string;
  tags: string[];
}

export interface StudioPackage {
  id: string;
  createdAt: number;
  /** viral = 검증 사례, persona = 빌더 인물 */
  source: 'viral' | 'persona';
  sourceId: string;
  title: string;
  hook: string;
  narrator: string;
  lines: string[];
  cards: PackageCard[];
  thread: string[];
  youtube: PackageYoutube;
  hashtags: string[];
  caption: string;
}

const FIXED_TAGS = ['사주', '해무리', '운세'];

function splitTitle(title: string): string {
  const clean = title.replace(/\s+/g, ' ').trim();
  if (clean.length <= 9) return clean;
  const words = clean.split(' ');
  if (words.length === 1) return `${clean.slice(0, Math.ceil(clean.length / 2))}\n${clean.slice(Math.ceil(clean.length / 2))}`;
  let first = '';
  let second = '';
  for (const w of words) {
    if (!second && (first + ' ' + w).trim().length <= Math.ceil(clean.length / 2) + 1) {
      first = (first + ' ' + w).trim();
    } else {
      second = (second + ' ' + w).trim();
    }
  }
  return second ? `${first}\n${second}` : first;
}

function hashTagsOf(tags: string[], extra: string[] = []): string[] {
  const own = tags.map((t) => `#${t.replace(/\s+/g, '')}`);
  return [...new Set([...own, ...extra])].slice(0, 8);
}

/** 검증 사례 → 패키지 (인물 이름만 살짝 얹습니다) */
export function packageFromViral(v: ViralCase, persona?: Persona): StudioPackage {
  const narrator = persona?.nickname?.trim() || '해무리';
  return {
    id: `pkg_${v.id}_${Date.now().toString(36)}`,
    createdAt: Date.now(),
    source: 'viral',
    sourceId: v.id,
    title: v.title,
    hook: v.hook,
    narrator,
    lines: v.cuts.map((c) => c.text),
    cards: v.cards.map((c) => ({ ...c })),
    thread: [...v.thread],
    youtube: { ...v.youtube, tags: [...v.youtube.tags] },
    hashtags: [...v.hashtags],
    caption: `${v.title}\n\n${v.thread[0] ?? ''}\n\n${v.hashtags.join(' ')}`,
  };
}

/** 빌더 인물 → 패키지 */
export function packageFromPersona(
  persona: Persona,
  concept: ConceptCard | undefined,
  lines: string[],
): StudioPackage {
  const narrator = persona.nickname.trim() || '해무리';
  const title = persona.conceptTitle || concept?.title || '해무리 사주 한 편';
  const hook = concept?.hook || title;
  const concern = concept?.concern || persona.nameDescription || '요즘 마음이 자주 흔들리는 사람';
  const clean = lines.map((l) => l.trim()).filter(Boolean);
  const safe = clean.length > 0 ? clean : [hook, concern, '사주에서는 이 자리를 먼저 봅니다', '사람을 바꾸기보다 내 자리를 아는 일', '오늘 한 가지만 정해 보세요'];
  const keywords = concept?.keywords ?? [];
  const tone = concept?.tone ?? '다정한 해석';
  const tags = [...keywords, ...FIXED_TAGS];

  const cards: PackageCard[] = [
    {
      label: '표지',
      big: splitTitle(title),
      body: `${narrator} · ${tone}`,
    },
    {
      label: '01 · 공감',
      big: '이런 적 있으세요?',
      body: concern,
    },
    {
      label: '02 · 근거',
      big: keywords[0] ? `${toRo(keywords[0])} 보는 자리` : '사주에서 보는 자리',
      body: safe[2] ?? safe[safe.length - 1],
    },
    {
      label: '03 · 해석',
      big: '사람을 바꾸기보다\n내 자리를 먼저',
      body: safe[3] ?? safe[safe.length - 1],
    },
    {
      label: '04 · 오늘',
      big: '오늘 한 가지만\n정해 보세요',
      body: safe[safe.length - 1],
    },
  ];

  const thread = [
    `${title} — ${subject(narrator)} 차분히 짚어 봤어요.`,
    concern,
    ...safe.slice(1, 5),
    '내 사주가 궁금하면 생년월일만 댓글로 남겨 주세요. 태어난 시간은 몰라도 괜찮아요.',
  ].filter(Boolean);

  return {
    id: `pkg_${persona.id}_${Date.now().toString(36)}`,
    createdAt: Date.now(),
    source: 'persona',
    sourceId: persona.id,
    title,
    hook,
    narrator,
    lines: safe,
    cards,
    thread,
    youtube: {
      title: `${title} | ${narrator}의 해무리 사주`,
      description: [
        `${title}`,
        '',
        ...safe.slice(0, 4).map((l) => `· ${l}`),
        '',
        `${subject(narrator)} 사주에서 짚은 오늘의 한 줄.`,
        '',
        tags.map((t) => `#${t.replace(/\s+/g, '')}`).join(' '),
      ].join('\n'),
      tags: [...new Set(tags)],
    },
    hashtags: hashTagsOf(tags, ['#사주', '#운세', '#해무리']),
    caption: `${title}\n\n${concern}\n\n${hashTagsOf(tags).join(' ')}`,
  };
}

/** 패키지의 유튜브 묶음 복사용 텍스트 */
export function packageYoutubeText(pkg: StudioPackage): string {
  return youtubeClipboard({
    id: pkg.id,
    category: 'empathy',
    hook: pkg.hook,
    title: pkg.title,
    audience: '',
    concern: '',
    formula: '',
    tone: '',
    paletteId: '',
    cuts: pkg.lines.map((text) => ({ time: '', text, role: '' })),
    cards: pkg.cards,
    thread: pkg.thread,
    youtube: pkg.youtube,
    hashtags: pkg.hashtags,
    cta: pkg.lines[pkg.lines.length - 1] ?? '',
  });
}

/** 스레드 체인 복사용 텍스트 */
export function packageThreadText(pkg: StudioPackage): string {
  return pkg.thread.map((text, i) => `${i + 1}/${pkg.thread.length} ${text}`).join('\n\n');
}

/** 인스타 캡션 복사용 텍스트 */
export function packageCaptionText(pkg: StudioPackage): string {
  return `${pkg.caption}\n\n${pkg.hashtags.join(' ')}`;
}

/** 파일 이름에 쓸 짧은 제목 */
export function packageSlug(pkg: StudioPackage): string {
  const base = pkg.title.replace(/[\\/:*?"<>|\s]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return (base || 'haemuri').slice(0, 40);
}
