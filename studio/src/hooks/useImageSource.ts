/**
 * useImageSource.ts — 인물의 아바타/업로드 이미지를 로드합니다.
 * 파일이 없거나(404) 읽지 못하면 null을 돌려주고, 화면은 Canvas 대체 그림으로 넘어갑니다.
 */
import { useEffect, useState } from 'react';
import { avatarById } from '../lib/styles';
import type { Persona } from '../lib/types';

export type ImageStatus = 'empty' | 'loading' | 'ready' | 'missing';

export function useImageSource(persona: Persona): { image: HTMLImageElement | null; status: ImageStatus } {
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
    const img = new Image();
    img.decoding = 'async';
    img.crossOrigin = 'anonymous';
    setState((prev) => ({ ...prev, status: 'loading', src }));
    img.onload = () => {
      if (!alive) return;
      setState({ image: img, status: 'ready', src });
    };
    img.onerror = () => {
      if (!alive) return;
      setState({ image: null, status: 'missing', src });
    };
    img.src = src;
    return () => {
      alive = false;
    };
  }, [src]);

  if (state.src !== src) return { image: null, status: src ? 'loading' : 'empty' };
  return { image: state.image, status: state.status };
}
