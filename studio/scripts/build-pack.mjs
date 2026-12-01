#!/usr/bin/env node
/**
 * 다나피클 템플릿 팩(docs/haemuri-5category-templates.md)을 파싱해
 * 스튜디오 프리셋 데이터(src/studio/lib/pack.generated.ts)를 만듭니다.
 * v2 화면(src/lib/catalog.ts)도 이 파일을 그대로 가져다 씁니다.
 *   node scripts/build-pack.mjs
 * 팩이 갱신되면 이 스크립트만 다시 돌리면 됩니다.
 */
import { readFile, writeFile } from 'node:fs/promises';

const SRC = new URL('../docs/haemuri-5category-templates.md', import.meta.url).pathname;
const OUT = new URL('../src/studio/lib/pack.generated.ts', import.meta.url).pathname;

const md = await readFile(SRC, 'utf8');
const lines = md.split('\n');

const CATEGORY_OF = [
  ['LOVE', 'love'],
  ['FAM', 'family'],
  ['WORK', 'work'],
  ['MONEY', 'money'],
  ['YEAR', 'newyear'],
];

const clean = (s) => s.replace(/<br\s*\/?>/gi, '\n').replace(/`/g, '').trim();

const topics = [];
let cur = null;
let section = null; // 'reels' | 'cards' | 'thread' | null
let reelKey = null;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];

  const head = line.match(/^### ([A-Z]+-\d+) · (.+)$/);
  if (head) {
    cur = {
      id: head[1],
      title: head[2].trim(),
      categoryId: (CATEGORY_OF.find(([p]) => head[1].startsWith(p)) || ['', 'love'])[1],
      purpose: '',
      basis: '',
      keywords: [],
      reels: { hook: [], cut1: [], cut2: [], cut3: [], cta: [] },
      cards: [],
      thread: '',
      question: '',
    };
    topics.push(cur);
    section = null;
    reelKey = null;
    continue;
  }
  if (!cur) continue;

  const row = line.match(/^\| (id|목적|근거|키워드) \| (.+) \|$/);
  if (row) {
    const [, key, val] = row;
    if (key === '목적') cur.purpose = clean(val);
    else if (key === '근거') cur.basis = clean(val);
    else if (key === '키워드') cur.keywords = val.split(',').map((s) => s.trim()).filter(Boolean);
    continue;
  }

  if (/^\*\*릴스/.test(line)) { section = 'reels'; reelKey = null; continue; }
  if (/^\*\*카드뉴스/.test(line)) { section = 'cards'; continue; }
  if (/^\*\*스레드\*\*/.test(line)) { section = 'thread'; continue; }
  if (/^\*\*댓글 유도 질문\*\*/.test(line)) {
    cur.question = clean(line.replace(/^\*\*댓글 유도 질문\*\*:\s*/, ''));
    section = null;
    continue;
  }
  if (/^## /.test(line)) { cur = null; section = null; continue; }

  if (section === 'reels') {
    const label = line.match(/^`(0~3초 훅|컷1|컷2|컷3|CTA)`$/);
    if (label) {
      reelKey = { '0~3초 훅': 'hook', 컷1: 'cut1', 컷2: 'cut2', 컷3: 'cut3', CTA: 'cta' }[label[1]];
      continue;
    }
    const bullet = line.match(/^- (.+)$/);
    if (bullet && reelKey) { cur.reels[reelKey].push(clean(bullet[1])); continue; }
    continue;
  }

  if (section === 'cards') {
    const cell = line.match(/^\| (0\d [^|]+) \| (.+) \| (.+) \|$/);
    if (cell) cur.cards.push({ label: cell[1].trim(), big: clean(cell[2]), body: clean(cell[3]) });
    continue;
  }

  if (section === 'thread' && line.startsWith('```')) {
    const buf = [];
    let j = i + 1;
    while (j < lines.length && !lines[j].startsWith('```')) { buf.push(lines[j]); j++; }
    cur.thread = buf.join('\n').trim();
    i = j;
    section = null;
    continue;
  }
}

const problems = [];
for (const t of topics) {
  if (t.cards.length !== 5) problems.push(`${t.id}: 카드 ${t.cards.length}장`);
  if (!t.reels.hook.length) problems.push(`${t.id}: 훅 없음`);
  if (!t.reels.cut1.length || !t.reels.cut2.length || !t.reels.cut3.length) problems.push(`${t.id}: 컷 누락`);
  if (!t.reels.cta.length) problems.push(`${t.id}: CTA 없음`);
  if (!t.thread) problems.push(`${t.id}: 스레드 없음`);
  if (!t.question) problems.push(`${t.id}: 질문 없음`);
  if (!t.keywords.length) problems.push(`${t.id}: 키워드 없음`);
}
if (problems.length) {
  console.error('팩 파싱 문제:\n' + problems.join('\n'));
  process.exit(1);
}
if (topics.length !== 20) {
  console.error(`주제 ${topics.length}개 — 20개여야 합니다`);
  process.exit(1);
}

const ts = `/**
 * 자동 생성 파일 — 직접 고치지 마세요.
 * 원본: docs/haemuri-5category-templates.md (다나피클 5대 카테고리 템플릿 팩 v1.0)
 * 재생성: node scripts/build-pack.mjs
 */
import type { CategoryId } from './types';

export interface PackTopic {
  id: string;
  title: string;
  categoryId: CategoryId;
  purpose: string;
  basis: string;
  keywords: string[];
  reels: { hook: string[]; cut1: string[]; cut2: string[]; cut3: string[]; cta: string[] };
  cards: Array<{ label: string; big: string; body: string }>;
  thread: string;
  question: string;
}

export const PACK_TOPICS: PackTopic[] = ${JSON.stringify(topics, null, 2)};
`;

await writeFile(OUT, ts, 'utf8');
console.log(`OK — ${topics.length}개 주제 → ${OUT}`);
for (const t of topics) {
  console.log(` ${t.id} ${t.title} | 카드 ${t.cards.length}장 | 훅 ${t.reels.hook.length}줄 | 스레드 ${t.thread.length}자`);
}
