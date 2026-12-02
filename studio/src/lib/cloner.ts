/**
 * cloner.ts — 「🔥 터진 영상 복제기」의 규칙.
 * URL에서 뽑은 (또는 붙여 넣은) 대사를 후킹 대문글 → 본론 3~5컷 → 댓글 CTA로 나눕니다.
 * 인스타·틱톡은 스크래핑이 막히므로, 실패는 실패라고 말하고 붙여넣기·프리셋으로 이어 줍니다.
 */
import { CTA_TEMPLATES, type CtaConfig } from './editor';

export type ClonePlatform = 'youtube' | 'instagram' | 'tiktok' | 'unknown';

export interface HookPreset {
  id: string;
  label: string;
  /** 후킹 대문글 */
  hook: string;
  /** 본론 3~5컷 */
  body: string[];
  /** 마지막 CTA */
  cta: string;
  /** 어떤 터진 영상에서 온 문법인지 */
  from: string;
}

/** 실제로 터진 사주·운세 릴스에서 반복되는 5가지 문법 */
export const HOOK_PRESETS: HookPreset[] = [
  {
    id: 'warning',
    label: '경고형 · “지금 이거 하면”',
    hook: '이번 달에 이거 하면 진짜 큰일 나요',
    body: [
      '사주에 물이 두 개인 사람이 요즘 유독 울컥하는 이유가 있어요',
      '특히 12월 초에 돈 이야기가 나오면 그 자리에서 “생각해 볼게요”만 하세요',
      '대신 이걸 하면 오히려 돈이 들어와요 — 통장 하나만 정리해 두세요',
    ],
    cta: "댓글에 '복권' 남기면 내 사주에 언제 들어오는지 링크로 보내드려요",
    from: '경고 · 손실 회피 후킹',
  },
  {
    id: 'question',
    label: '질문형 · “혹시 나만?”',
    hook: '혹시 나만 이런 거 아니죠?',
    body: [
      '연애할 때 상대의 한마디에 하루 종일 마음이 흔들리는 사람',
      '그건 예민한 게 아니라 사주에 ‘정관’이 강해서 그래요',
      '그래서 이 사람들은 결혼을 서두를수록 더 흔들려요 — 순서를 바꿔야 해요',
    ],
    cta: "댓글에 '사주' 남겨 주시면 내 정관 세는 법 보내드릴게요",
    from: '공감 질문 · 댓글 유도',
  },
  {
    id: 'list',
    label: '숫자형 · “3가지만”',
    hook: '돈 모으는 사주는 딱 3가지만 달라요',
    body: [
      '하나. 돈이 들어오는 달과 나가는 달을 따로 봐요',
      '둘. 재물 자리가 비어 있으면 모아도 새요 — 채우는 달에만 크게 써요',
      '셋. 이 셋 중 하나만 해도 1년에 300은 남아요',
    ],
    cta: "댓글에 '재물' 남기면 내 재물 자리 채우는 달 표로 보내드려요",
    from: '리스트형 · 저장 유도',
  },
  {
    id: 'story',
    label: '사연형 · “그날 밤에”',
    hook: '그날 밤에 전화가 끊기고 나서 알았어요',
    body: [
      '10년 만에 연락 온 사람이 딱 한 달만 머물다 갔어요',
      '사주를 보니 그 달이 딱 ‘인연이 스쳐 가는 달’이었어요',
      '그때 이걸 알았더라면 붙잡았을까 — 지금도 생각해요',
    ],
    cta: "댓글에 '인연' 남기면 그 달이 언제인지 알려드려요",
    from: '스토리텔링 · 체류시간',
  },
  {
    id: 'secret',
    label: '비밀형 · “아무도 안 알려줌”',
    hook: '사주 보는 사람들만 아는 이거',
    body: [
      '같은 날 태어나도 태어난 시(時) 하나로 인생이 갈려요',
      '그래서 생시를 모르면 절반은 못 봐요',
      '지금이라도 부모님께 “몇 시에 낳았어요?” 딱 한 번만 물어보세요',
    ],
    cta: "댓글에 '태어난시간' 남기면 시 모를 때 보는 법 보내드려요",
    from: '정보 격차 · 저장',
  },
];

export function detectPlatform(url: string): ClonePlatform {
  const value = url.trim().toLowerCase();
  if (/youtu\.be|youtube\.com|youtube-nocookie\.com/.test(value)) return 'youtube';
  if (/instagram\.com|instagr\.am/.test(value)) return 'instagram';
  if (/tiktok\.com|vt\.tiktok|vm\.tiktok/.test(value)) return 'tiktok';
  return 'unknown';
}

export function youtubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?[^#]*?v=)([\w-]{6,})/,
    /youtu\.be\/([\w-]{6,})/,
    /youtube\.com\/shorts\/([\w-]{6,})/,
    /youtube\.com\/embed\/([\w-]{6,})/,
    /youtube\.com\/live\/([\w-]{6,})/,
  ];
  for (const pattern of patterns) {
    const found = url.match(pattern);
    if (found) return found[1];
  }
  return null;
}

export interface ExtractResult {
  ok: boolean;
  platform: ClonePlatform;
  title: string;
  author: string;
  description: string;
  transcript: string;
  /** transcript 출처 — 'captions' | 'description' | 'none' */
  transcriptSource: 'captions' | 'description' | 'none';
  note: string;
  thumbnail?: string;
}

export const EMPTY_EXTRACT: ExtractResult = {
  ok: false,
  platform: 'unknown',
  title: '',
  author: '',
  description: '',
  transcript: '',
  transcriptSource: 'none',
  note: '',
};

/** Worker(/api/extract-reel)로 메타데이터·자막을 가져옵니다. */
export async function extractReel(url: string): Promise<ExtractResult> {
  const platform = detectPlatform(url);
  if (platform === 'unknown') {
    return {
      ...EMPTY_EXTRACT,
      platform,
      note: '유튜브·인스타·틱톡 주소만 넣을 수 있어요. 아래에 대사를 직접 붙여넣어도 됩니다.',
    };
  }
  let response: Response;
  try {
    response = await fetch('/api/extract-reel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
  } catch {
    return {
      ...EMPTY_EXTRACT,
      platform,
      note: '네트워크에 연결하지 못했어요. 대사를 붙여넣으면 그대로 이어서 만들 수 있어요.',
    };
  }
  let data: Partial<ExtractResult> & { error?: string; hint?: string } = {};
  try {
    data = (await response.json()) as typeof data;
  } catch {
    data = {};
  }
  if (!response.ok && !data.error) {
    return { ...EMPTY_EXTRACT, platform, note: `영상 정보를 가져오지 못했어요 (${response.status}).` };
  }
  const merged: ExtractResult = {
    ...EMPTY_EXTRACT,
    ...data,
    ok: Boolean(data.ok),
    platform: (data.platform as ClonePlatform) ?? platform,
    title: data.title ?? '',
    author: data.author ?? '',
    description: data.description ?? '',
    transcript: data.transcript ?? '',
    transcriptSource: data.transcriptSource ?? 'none',
    note: data.note ?? data.error ?? data.hint ?? '',
  };
  return merged;
}

const CTA_WORDS = /댓글|디엠|DM|dm|링크|프로필|팔로우|저장|공유|신청|받아|보내/;

/** 문장으로 자르기 — 마침표·물음표·줄바꿈·말줄임 */
export function splitSentences(text: string): string[] {
  return text
    .replace(/\r/g, '')
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((line) => line.replace(/^[\s\-•·>#]+/, '').replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 1);
}

export interface Decomposed {
  hook: string;
  body: string[];
  cta: string;
  hasCta: boolean;
}

/** 대사 → 후킹 → 본론 3~5컷 → CTA */
export function decomposeScript(text: string, options?: { maxBody?: number }): Decomposed {
  const maxBody = options?.maxBody ?? 5;
  const sentences = splitSentences(text)
    .map((s) => s.replace(/[#]{1,}\S+/g, '').trim())
    .filter((s) => s.replace(/[\s.,!?…]/g, '').length >= 4);
  const unique = sentences.filter((s, i) => sentences.indexOf(s) === i);

  if (unique.length === 0) return { hook: '', body: [], cta: '', hasCta: false };

  const ctaIndex = unique.findIndex((s, i) => i > 0 && CTA_WORDS.test(s) && s.length < 80);
  const bodyPool = ctaIndex > 0 ? unique.slice(0, ctaIndex) : unique;
  const cta = ctaIndex > 0 ? unique[ctaIndex] : '';

  let hook = bodyPool[0] ?? '';
  let rest = bodyPool.slice(1);

  // 첫 문장이 짧으면 두 문장을 붙여 후킹을 만듭니다.
  if (hook.length < 12 && rest.length > 0) {
    hook = `${hook} ${rest[0]}`.trim();
    rest = rest.slice(1);
  }
  // 너무 긴 후킹은 쉼표/조사 앞에서 자릅니다.
  if (hook.length > 46) {
    const cut = hook.slice(0, 46);
    const comma = Math.max(cut.lastIndexOf(','), cut.lastIndexOf(' —'), cut.lastIndexOf(' '));
    hook = comma > 18 ? cut.slice(0, comma).trim() : cut.trim();
  }

  // 본론은 3~5컷. 짧은 문장은 옆 문장과 합쳐 읽기 좋게 만듭니다.
  const merged: string[] = [];
  for (const sentence of rest) {
    const previous = merged[merged.length - 1];
    if (previous && (previous.length < 14 || sentence.length < 10) && previous.length + sentence.length < 46) {
      merged[merged.length - 1] = `${previous} ${sentence}`;
    } else {
      merged.push(sentence);
    }
  }
  let body = merged.slice(0, maxBody);
  if (body.length === 0 && hook) body = [`${hook} — 이 말 하나로 정리됩니다`];

  return { hook, body, cta, hasCta: Boolean(cta) };
}

/** 분해 결과를 릴스 대사 목록으로 */
export function linesFromDecomposed(parts: Decomposed, extraCta?: string): string[] {
  const cta = parts.cta || extraCta || '';
  return [parts.hook, ...parts.body, cta].map((l) => l.trim()).filter(Boolean);
}

export function linesFromPreset(preset: HookPreset): string[] {
  return [preset.hook, ...preset.body, preset.cta].filter(Boolean);
}

export function ctaFromLine(line: string): Partial<CtaConfig> {
  const keyword = line.match(/['"“”‘’]([^'"“”‘’]{1,12})['"“”‘’]/)?.[1];
  return keyword ? { keyword } : {};
}

/** CTA 문장에서 키워드만 뽑아 냅니다 (없으면 기본값) */
export function keywordOf(line: string, fallback = '복권'): string {
  const quoted = line.match(/['"“”‘’]([^'"“”‘’]{1,12})['"“”‘’]/)?.[1];
  if (quoted) return quoted;
  const words = line.replace(/[^\w가-힣\s]/g, ' ').split(/\s+/).filter(Boolean);
  const stop = /주세요|주시면|해요|하세요|보내|드려|남기|남겨|쓰면|쓰고|해 주|부탁|감사|여러분|진짜|정말/;
  const candidate = words.find((w) => w.length >= 2 && w.length <= 8 && !CTA_WORDS.test(w) && !stop.test(w));
  return candidate ?? fallback;
}

export const CTA_TEMPLATE_IDS = CTA_TEMPLATES.map((t) => t.id);
