/**
 * avatar.test.ts — 대표 캐릭터 5표정 세트가 1순위 프리셋으로 등록돼 있는지 검사합니다.
 * 이미지 파일이 실제로 public/avatars/에 있는지도 함께 확인해, 배포 후 404가 나지 않게 합니다.
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AVATAR_EXPRESSION_KEY,
  AVATARS,
  HAEMURI_AVATAR_ID,
  avatarById,
  avatarExpressionSrc,
  avatarExpressionSrcFor,
  HERO_AVATAR,
} from './styles';
import { pickPortraitImage } from '../render/draw';
import { frameInputOf } from './reel-video';
import type { ExpressionKey, Palette } from './types';
import type { ReelEdit } from './editor';

const PUBLIC = resolve(process.cwd(), 'public');
const EXPRESSION_KEYS: ExpressionKey[] = ['neutral', 'smile', 'emphasis', 'frown', 'happy'];

describe('해무리 대표 캐릭터', () => {
  it('1순위(첫 번째) 아바타이고 대표 표시가 있다', () => {
    expect(AVATARS[0].id).toBe(HAEMURI_AVATAR_ID);
    expect(HERO_AVATAR.featured).toBe(true);
    expect(avatarById(HAEMURI_AVATAR_ID)?.featured).toBe(true);
  });

  it('표정 5종 이미지가 모두 등록돼 있다', () => {
    const expressions = HERO_AVATAR.expressions ?? {};
    expect(Object.keys(expressions).sort()).toEqual(['neutral', 'sharp', 'smile', 'talking', 'warning']);
    for (const src of Object.values(expressions)) {
      expect(src, String(src)).toMatch(/^\/avatars\/haemuri-[a-z]+\.webp$/);
      expect(existsSync(resolve(PUBLIC, String(src).replace(/^\//, ''))), String(src)).toBe(true);
    }
  });

  it('1:1 프로필 이미지도 실제 파일로 있다', () => {
    const src = HERO_AVATAR.profileSrc;
    expect(src).toBe('/avatars/haemuri-profile.webp');
    expect(existsSync(resolve(PUBLIC, String(src).replace(/^\//, '')))).toBe(true);
  });

  it('엔진 표정 5종이 모두 표정 이미지로 매핑된다', () => {
    for (const key of EXPRESSION_KEYS) {
      expect(avatarExpressionSrcFor(HERO_AVATAR, key), key).toBeTruthy();
    }
    expect(avatarExpressionSrcFor(HERO_AVATAR, 'emphasis')).toBe('/avatars/haemuri-sharp.webp');
    expect(avatarExpressionSrcFor(HERO_AVATAR, 'frown')).toBe('/avatars/haemuri-warning.webp');
    expect(avatarExpressionSrcFor(HERO_AVATAR, 'smile')).toBe('/avatars/haemuri-smile.webp');
    expect(AVATAR_EXPRESSION_KEY.happy).toBe('smile');
    expect(avatarExpressionSrc(HERO_AVATAR, 'talking')).toBe('/avatars/haemuri-talking.webp');
  });

  it('표정 세트가 없는 아바타는 null (기존 필터 방식 유지)', () => {
    const plain = AVATARS.find((a) => !a.expressions);
    expect(plain).toBeTruthy();
    expect(avatarExpressionSrc(plain, 'smile')).toBeNull();
  });
});

describe('pickPortraitImage', () => {
  const base = { width: 1, height: 1 } as unknown as CanvasImageSource;
  const images = {
    neutral: { width: 2, height: 2 } as unknown as CanvasImageSource,
    talking: { width: 3, height: 3 } as unknown as CanvasImageSource,
    sharp: { width: 4, height: 4 } as unknown as CanvasImageSource,
    smile: { width: 5, height: 5 } as unknown as CanvasImageSource,
  };

  it('표정 전용 이미지가 있으면 그 이미지를 쓴다', () => {
    const pick = pickPortraitImage({ image: base, images, expression: 'emphasis', speaking: 0 });
    expect(pick.image).toBe(images.sharp);
    expect(pick.dedicated).toBe(true);
    expect(pick.talking).toBe(false);
  });

  it('말하는 중에는 입이 벌어진 talking 이미지로 바뀐다', () => {
    const pick = pickPortraitImage({ image: base, images, expression: 'neutral', speaking: 0.6 });
    expect(pick.image).toBe(images.talking);
    expect(pick.talking).toBe(true);
  });

  it('행복은 웃음 이미지에 매핑된다', () => {
    expect(pickPortraitImage({ image: base, images, expression: 'happy', speaking: 0 }).image).toBe(images.smile);
  });

  it('표정 이미지가 없으면 원본 한 장 + 필터로 돌아간다', () => {
    const pick = pickPortraitImage({ image: base, expression: 'smile', speaking: 0.7 });
    expect(pick.image).toBe(base);
    expect(pick.dedicated).toBe(false);
  });

  it('녹화(MP4/WebM) 프레임 입력에도 표정 이미지가 그대로 전달된다', () => {
    const options = {
      image: base,
      images,
      palette: {} as Palette,
      nickname: '해무리',
      conceptTitle: '',
      talkLabel: '',
      lines: ['한 줄'],
      crop: 'face' as const,
      expression: 'smile' as const,
      edit: {} as ReelEdit,
      hookText: '',
      fontsReady: true,
    };
    const frame = frameInputOf(options, { time: 0, lineIndex: 0, lineProgress: 0, videoProgress: 0 });
    expect(frame.images).toBe(images);
    expect(pickPortraitImage({ image: frame.image, images: frame.images, expression: 'smile', speaking: 0 }).dedicated).toBe(true);
  });
});
