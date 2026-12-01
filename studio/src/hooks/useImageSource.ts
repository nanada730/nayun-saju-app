/**
 * useImageSource.ts — 인물의 아바타/업로드 이미지를 로드합니다.
 * 파일이 없거나(404) 읽지 못하면 null을 돌려주고, 화면은 Canvas 대체 그림으로 넘어갑니다.
 *
 * 이미지는 화면 밖에 잠깐 붙여 로드합니다. 일부 브라우저가 DOM에 없는 Image 객체의
 * 로드를 미루는 경우가 있어, 미리보기가 빈 채로 남는 것을 막습니다.
 */
import { useEffect, useState } from 'react';
import { avatarById } from '../lib/styles';
import type { Persona } from '../lib/types';

export type ImageStatus = 'empty' | 'loading' | 'ready' | 'missing';

const HIDDEN_STYLE = 'position:fixed;left:0;top:0;width:8px;height:8px;opacity:0.01;z-index:-1;pointer-events:none;';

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
    img.alt = '';
    img.style.cssText = HIDDEN_STYLE;
    const detach = () => {
      if (img.parentNode) img.parentNode.removeChild(img);
    };
    setState((prev) => ({ ...prev, status: 'loading', src }));
    img.onload = () => {
      if (!alive) {
        detach();
        return;
      }
      setState({ image: img, status: 'ready', src });
      detach();
    };
    img.onerror = () => {
      detach();
      if (!alive) return;
      setState({ image: null, status: 'missing', src });
    };
    img.src = src;
    if (document.body) document.body.appendChild(img);
    return () => {
      alive = false;
      detach();
    };
  }, [src]);

  if (state.src !== src) return { image: null, status: src ? 'loading' : 'empty' };
  return { image: state.image, status: state.status };
}
