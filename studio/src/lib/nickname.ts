/**
 * nickname.ts — 「02 · 이름」의 닉네임 추천.
 * API 키가 없어도 설명 문장의 낱말을 읽어 6개를 골라 주는 로컬 추천기입니다.
 * (키가 있으면 ai.ts가 같은 자리에 AI 추천을 끼워 넣습니다.)
 */
import type { Gender, NicknameCandidate } from './types';

/** 낱말 → 닉네임 재료. 사주 상담 인물에 어울리는 결로만 골랐습니다. */
const LEXICON: { tags: string[]; names: string[] }[] = [
  { tags: ['한옥', '한복', '전통', '사극', '기와', '궁'], names: ['한결', '담호', '기와', '온재', '선우'] },
  { tags: ['달', '달빛', '밤', '새벽', '별'], names: ['달빛', '윤슬', '별하', '새벽', '월담'] },
  { tags: ['매화', '꽃', '봄', '홍조', '붉'], names: ['매화', '홍조', '설화', '봄이', '연홍'] },
  { tags: ['차', '찻집', '다도', '녹차'], names: ['차담', '다온', '한차', '찻잔', '온다'] },
  { tags: ['숲', '나무', '자연', '녹음'], names: ['숲결', '이슬', '나무', '초록', '산들'] },
  { tags: ['비', '빗소리', '안개', '물'], names: ['여울', '빗물', '안개', '물결', '소울'] },
  { tags: ['바람', '능선', '산'], names: ['바람', '능선', '산들', '하람', '고개'] },
  { tags: ['다정', '부드', '따뜻', '온화', '웃음'], names: ['다정', '소담', '온기', '해밀', '보람'] },
  { tags: ['시크', '차분', '조용', '낮은'], names: ['시월', '고요', '조용', '담연', '묵연'] },
  { tags: ['도시', '오피스', '현대', '정장'], names: ['도시', '서진', '하윤', '지안', '한도'] },
  { tags: ['지적', '안경', '서재', '책'], names: ['서재', '글담', '책이', '한글', '지혜'] },
  { tags: ['카리스마', '단호', '강인', '무예'], names: ['단호', '태산', '강산', '결연', '정검'] },
  { tags: ['옥', '청량', '맑음'], names: ['옥빛', '맑음', '청수', '유하', '결'] },
  { tags: ['금', '황금', '금빛', '빛'], names: ['금빛', '노을', '찬란', '황금', '햇살'] },
  { tags: ['20대', '젊', '발랄', 'MZ'], names: ['하람', '온유', '새솔', '보늬', '여름'] },
  { tags: ['30대', '중반'], names: ['서른', '한결', '다움', '가온', '미르'] },
  { tags: ['40대', '중년', '어른'], names: ['가온', '한길', '든든', '무게', '연륜'] },
  { tags: ['웹툰', '2D', '일러스트'], names: ['그림', '선화', '채색', '연필', '만화'] },
  { tags: ['3D', '애니'], names: ['동글', '몽글', '폴리', '라운', '버블'] },
  { tags: ['돈', '재물', '사업', '장사'], names: ['장부', '재성', '벌이', '몫', '통장'] },
  { tags: ['연애', '사랑', '궁합'], names: ['연우', '사랑', '인연', '마음', '두근'] },
  { tags: ['재회', '이별', '미련'], names: ['여운', '미련', '그리움', '남은', '재운'] },
  { tags: ['결혼', '부부', '배우자'], names: ['배필', '한쌍', '동행', '부부', '혼'] },
  { tags: ['직장', '이직', '커리어'], names: ['사직', '이직', '자리', '출근', '커리'] },
  { tags: ['가족', '부모', '자녀', '형제'], names: ['월주', '가족', '집안', '부모', '형제'] },
  { tags: ['해외', '이주', '여행', '역마'], names: ['역마', '나그네', '먼길', '이주', '항구'] },
  { tags: ['쉼', '회복', '번아웃', '지침'], names: ['쉼표', '숨', '회복', '느림', '한숨'] },
];

/** 이름 뒤에 붙는 결 (성별에 따라 다르게) */
const SUFFIX: Record<Gender, string[]> = {
  female: ['연', '담', '하', '이', '윤', '솔'],
  male: ['호', '준', '한', '안', '우', '결'],
};

const STOPWORDS = ['여성', '남성', '인물', '사진', '이미지', '상담', '스튜디오', '컨셉'];

export function extractKeywords(description: string, limit = 5): string[] {
  const tokens = description
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 1 && !STOPWORDS.includes(t));
  const hits: string[] = [];
  for (const entry of LEXICON) {
    for (const tag of entry.tags) {
      // 한 글자 낱말(달·차·눈…)은 토큰과 정확히 같을 때만 인정합니다.
      if (tag.length < 2 && !tokens.includes(tag)) continue;
      if (!tokens.some((t) => t.includes(tag) || tag.includes(t))) continue;
      if (!hits.includes(tag)) hits.push(tag);
    }
  }
  if (hits.length === 0) return tokens.slice(0, limit);
  return hits.slice(0, limit);
}

/** 설명 + 성별 + 클릭 횟수 → 6개 후보. 같은 설명이면 같은 6개가 나오도록 결정적으로 정렬합니다. */
export function suggestNicknames(
  description: string,
  gender: Gender,
  seed = 0,
): NicknameCandidate[] {
  const desc = description.trim();
  const hits = extractKeywords(desc);
  const pool: NicknameCandidate[] = [];

  // 1) 설명에서 뽑은 낱말로 바로 만드는 조합 — 가장 설명에 붙은 후보
  for (const hit of hits.slice(0, 3)) {
    const entry = LEXICON.find((e) => e.tags.includes(hit));
    if (!entry) continue;
    const base = entry.names[0];
    pool.push({ value: base, reason: `설명의 ‘${hit}’에서 그대로 가져왔어요` });
    const head = base.slice(0, 1);
    const tails = SUFFIX[gender].filter((s) => s !== head && s !== base.slice(-1));
    const suf = tails[Math.abs(hash(hit)) % tails.length];
    pool.push({ value: `${head}${suf}`, reason: `‘${hit}’에 ${gender === 'female' ? '부드러운' : '단단한'} 끝소리를 붙였어요` });
  }

  // 2) 설명 낱말에 걸린 사전 낱말들 — 결이 가까운 이름
  for (const entry of LEXICON) {
    const matched = entry.tags.find((tag) => hits.some((h) => h.includes(tag) || tag.includes(h)));
    if (!matched) continue;
    for (const name of entry.names) {
      pool.push({ value: name, reason: `‘${matched}’ 결에 어울리는 이름이에요` });
    }
  }

  // 3) 아무것도 못 읽었을 때 — 기본 결
  if (pool.length === 0) {
    const fallback = ['소담', '여울', '한결', '담연', '온재', '윤슬'];
    fallback.forEach((name, i) =>
      pool.push({ value: name, reason: i === 0 ? '설명이 짧을 때 기본으로 권하는 이름이에요' : '무난하게 쓰기 좋은 결이에요' }),
    );
  }

  const seen = new Set<string>();
  const unique = pool.filter((c) => {
    if (seen.has(c.value)) return false;
    seen.add(c.value);
    return true;
  });

  // 설명에 가장 붙은 후보가 앞에 오고, 다시 누르면 다음 묶음이 나옵니다.
  const shift = (seed * 6) % Math.max(1, unique.length);
  const rotated = [...unique.slice(shift), ...unique.slice(0, shift)];
  return rotated.slice(0, 6);
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 설명 한 줄에서 인물 이미지 문장을 만듭니다 (비어 있으면 컨셉에서 채움). */
export function imageLineFrom(description: string, fallback: string): string {
  const first = description
    .split(/[.\n]/)
    .map((s) => s.trim())
    .find((s) => s.length > 0);
  return first ?? fallback;
}
