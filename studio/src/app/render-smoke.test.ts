/**
 * render-smoke.test.ts — 화면이 예외 없이 끝까지 그려지는지 보는 스모크 테스트.
 * (효과(effect)는 서버 렌더에서 돌지 않으므로 캔버스·오디오 없이도 검증됩니다)
 */
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import App from './App';
import { StoreProvider } from './store';

describe('앱 렌더', () => {
  it('상황 스튜디오 첫 화면이 끝까지 렌더된다', () => {
    const html = renderToString(createElement(StoreProvider, null, createElement(App)));
    expect(html).toContain('AI 상황 스튜디오');
    expect(html).toContain('지금 어떤 상황인가요');
    expect(html).toContain('자동 생성 결과');
    expect(html).toContain('이번 주 자동 편성');
    expect(html.length).toBeGreaterThan(4000);
  });

  it('상황 카드·후킹 제목·대본이 화면에 실린다', () => {
    const html = renderToString(createElement(StoreProvider, null, createElement(App)));
    expect(html).toContain('재회 연락 타이밍');
    expect(html).toContain('발행 전 자동 검수');
    expect(html).toContain('검수');
  });
});
