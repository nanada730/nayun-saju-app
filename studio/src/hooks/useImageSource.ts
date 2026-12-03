/**
 * useImageSource.ts — 인물의 아바타/업로드 이미지를 로드합니다.
 * 파일이 없거나(404) 읽지 못하면 null을 돌려주고, 화면은 Canvas 대체 그림으로 넘어갑니다.
 *
 * 대표 캐릭터처럼 표정별 전용 이미지가 있는 아바타는 expressions 맵에 담아 함께 돌려줍니다.
 * (미리보기·썸네일·녹화가 같은 이미지를 써서 화면과 파일이 어긋나지 않습니다.)
 *
 * 이미지는 화면 밖에 잠깐 붙여 로드합니다. 일부 브라우저가 DOM에 없는 Image 객체의
 * 로드를 미루는 경우가 있어, 미리보기가 빈 채로 남는 것을 막습니다.
 */
import { useEffect, useState } from 'react';
import { avatarById } from '../lib/styles';
import type { AvatarExpressionKey, Persona } from '../lib/types';

export type ImageStatus = 'empty' | 'loading' | 'ready' | 'missing';
export type ExpressionImages = Partial<Record<AvatarExpressionKey, HTMLImageElement>>;

const HIDDEN_STYLE = 'position:fixed;left:0;top:0;width:8px;height:8px;opacity:0.01;z-index:-1;pointer-events:none;';

/** 화면 밖에서 한 장 로드 — 실패하면 null */
function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.alt = '';
    img.style.cssText = HIDDEN_STYLE;
    const detach = () => {
      if (img.parentNode) img.parentNode.removeChild(img);
    };
    img.onload = () => {
      detach();
      resolve(img);
    };
    img.onerror = () => {
      detach();
      resolve(null);
    };
    img.src = src;
    if (document.body) document.body.appendChild(img);
  });
}

export function useImageSource(persona: Persona): {
  image: HTMLImageElement | null;
  status: ImageStatus;
  images: ExpressionImages;
} {
  const src = persona.uploadDataUrl ?? avatarById(persona.avatarId)?.src ?? '';
  const [state, setState] = useState<{ image: HTMLImageElement | null; status: ImageStatus; src: string }>({
    image: null,
    status: src ? 'loading' : 'empty',
    src,
  });

  useEffect(() => {
    if (!src) {
      setState({ image: null, status: 'empty', src });
      return;
    }
    let alive = true;
    setState((prev) => ({ ...prev, status: 'loading', src }));
    loadImage(src).then((img) => {
      if (!alive) return;
      setState({ image: img, status: img ? 'ready' : 'missing', src });
    });
    return () => {
      alive = false;
    };
  }, [src]);

  // 표정별 전용 이미지 — 올린 사진에는 적용하지 않고, 표정 세트가 있는 아바타만 씁니다.
  const avatar = persona.uploadDataUrl ? undefined : avatarById(persona.avatarId);
  const setKey = avatar?.expressions
    ? Object.entries(avatar.expressions)
        .map(([key, url]) => `${key}:${url}`)
        .sort()
        .join('|')
    : '';
  const [images, setImages] = useState<{ key: string; value: ExpressionImages }>({ key: '', value: {} });

  useEffect(() => {
    if (!setKey) {
      setImages({ key: '', value: {} });
      return;
    }
    let alive = true;
    const entries = Object.entries(avatar?.expressions ?? {}) as [AvatarExpressionKey, string][];
    Promise.all(entries.map(async ([key, url]) => [key, await loadImage(url)] as const)).then((loaded) => {
      if (!alive) return;
      const value: ExpressionImages = {};
      for (const [key, img] of loaded) {
        if (img) value[key] = img;
      }
      setImages({ key: setKey, value });
    });
    return () => {
      alive = false;
    };
    // setKey가 같은 표정 세트를 가리키므로 avatar 객체 대신 키로 비교합니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setKey]);

  const expressionImages = images.key === setKey ? images.value : {};

  if (state.src !== src) {
    return { image: null, status: src ? 'loading' : 'empty', images: expressionImages };
  }
  return { image: state.image, status: state.status, images: expressionImages };
}
