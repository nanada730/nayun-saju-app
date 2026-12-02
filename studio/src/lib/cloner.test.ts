/**
 * cloner.test.ts — 터진 영상 복제기의 규칙 (URL 판별 · 대사 분해 · 프리셋 · 키워드).
 */
import { describe, expect, it } from 'vitest';
import {
  HOOK_PRESETS,
  decomposeScript,
  detectPlatform,
  keywordOf,
  linesFromDecomposed,
  linesFromPreset,
  splitSentences,
  youtubeId,
} from './cloner';

describe('detectPlatform', () => {
  it('주소로 플랫폼을 알아본다', () => {
    expect(detectPlatform('https://www.youtube.com/shorts/abc123')).toBe('youtube');
    expect(detectPlatform('https://youtu.be/abc123')).toBe('youtube');
    expect(detectPlatform('https://www.instagram.com/reel/xyz/')).toBe('instagram');
    expect(detectPlatform('https://www.tiktok.com/@a/video/123')).toBe('tiktok');
    expect(detectPlatform('https://example.com/video')).toBe('unknown');
  });
});

describe('youtubeId', () => {
  it('여러 주소 형태에서 영상 ID를 뽑는다', () => {
    expect(youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3')).toBe('dQw4w9WgXcQ');
    expect(youtubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(youtubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(youtubeId('https://example.com')).toBeNull();
  });
});

describe('splitSentences', () => {
  it('문장부호와 줄바꿈으로 자른다', () => {
    const parts = splitSentences('첫 문장이에요. 둘째 문장!\n셋째 문장인데요');
    expect(parts).toEqual(['첫 문장이에요.', '둘째 문장!', '셋째 문장인데요']);
  });
});

describe('decomposeScript', () => {
  it('후킹 → 본론 → 댓글 CTA로 나눈다', () => {
    const text = [
      '이번 달에 이거 하면 진짜 큰일 나요',
      '사주에 물이 두 개인 사람이 요즘 유독 울컥하는 이유가 있어요',
      '특히 12월 초에 돈 이야기가 나오면 그 자리에서 생각해 볼게요만 하세요',
      '대신 통장 하나만 정리해 두세요',
      "댓글에 '복권' 남기면 링크 보내드려요",
    ].join('. ');
    const parts = decomposeScript(text);
    expect(parts.hook).toContain('큰일');
    expect(parts.body.length).toBeGreaterThanOrEqual(2);
    expect(parts.hasCta).toBe(true);
    expect(parts.cta).toContain('복권');
  });

  it('본론은 최대 5컷으로 자른다', () => {
    const text = Array.from({ length: 9 }, (_, i) => `${i + 2}번째 문장은 꽤 길게 이어지는 설명이에요`).join('. ');
    const parts = decomposeScript(`${'후킹 문장입니다 정말 중요해요'}. ${text}`);
    expect(parts.body.length).toBeLessThanOrEqual(5);
  });

  it('짧은 대사는 후킹 한 줄로 둔다', () => {
    const parts = decomposeScript('돈이 들어오는 달이 따로 있어요');
    expect(parts.hook).toBe('돈이 들어오는 달이 따로 있어요');
  });

  it('빈 입력은 빈 결과', () => {
    expect(decomposeScript('   ')).toEqual({ hook: '', body: [], cta: '', hasCta: false });
  });

  it('해시태그는 대사에서 뺀다', () => {
    const parts = decomposeScript('사주 보는 사람만 아는 이야기예요. #사주 #운세');
    expect(parts.hook).not.toContain('#');
  });
});

describe('프리셋', () => {
  it('5종이고 각각 후킹·본론·CTA가 있다', () => {
    expect(HOOK_PRESETS).toHaveLength(5);
    for (const preset of HOOK_PRESETS) {
      expect(preset.hook.length).toBeGreaterThan(5);
      expect(preset.body.length).toBeGreaterThanOrEqual(3);
      expect(preset.body.length).toBeLessThanOrEqual(5);
      expect(preset.cta.length).toBeGreaterThan(5);
      expect(linesFromPreset(preset)[0]).toBe(preset.hook);
    }
  });

  it('프리셋 대사는 후킹·CTA가 분해 결과와 맞는다', () => {
    const preset = HOOK_PRESETS[0];
    const parts = decomposeScript(linesFromPreset(preset).join('. '));
    expect(parts.hasCta).toBe(true);
    expect(linesFromDecomposed(parts).length).toBeGreaterThan(2);
  });
});

describe('keywordOf', () => {
  it('따옴표 안 키워드를 먼저 찾는다', () => {
    expect(keywordOf("댓글에 '복권' 남기면 링크 보내드려요")).toBe('복권');
    expect(keywordOf('댓글에 사주 남기면 보내드려요')).toBe('사주');
    expect(keywordOf('팔로우만 해 주세요', '운세')).toBe('운세');
  });
});
