/**
 * StepPackage.tsx — 「06 · 딸각! 전체 패키지 생성 & 9:16 미리보기」
 * 한 번 누르면 릴스 대본 · 카드뉴스 5장 · 스레드 체인 · 유튜브 제목/설명/태그가 함께 나옵니다.
 */
import { useEffect, useState } from 'react';
import { renderCards, type RenderedCard } from '../../lib/cardnews';
import { packageThreadText, packageYoutubeText } from '../../lib/package';
import type { StudioPackage } from '../../lib/package';
import type { Palette } from '../../lib/types';

export interface PackageActions {
  generate: () => void;
  downloadZip: () => void;
  downloadCards: () => void;
  renderVideo: () => void;
  copyThread: () => void;
  copyYoutube: () => void;
  copyCaption: () => void;
  busy: string | null;
  hasVideo: boolean;
}

export function StepPackage({
  pkg,
  actions,
  palette,
  fontsReady,
  onGoViral,
  onGoPublish,
}: {
  pkg: StudioPackage | null;
  actions: PackageActions;
  palette: Palette;
  fontsReady: boolean;
  onGoViral: () => void;
  onGoPublish: () => void;
}) {
  const [cards, setCards] = useState<RenderedCard[]>([]);
  const [tab, setTab] = useState<'cards' | 'thread' | 'youtube'>('cards');

  useEffect(() => {
    let alive = true;
    if (!pkg) {
      setCards([]);
      return;
    }
    renderCards(pkg, palette, fontsReady)
      .then((next) => {
        if (alive) setCards(next);
      })
      .catch(() => {
        if (alive) setCards([]);
      });
    return () => {
      alive = false;
    };
  }, [pkg, palette, fontsReady]);

  return (
    <div className="stack">
      <div className="dalggak">
        <div className="dalggak__copy">
          <span className="dalggak__eyebrow">ONE-CLICK PACKAGE</span>
          <strong>딸각 한 번이면 네 가지가 같이 나와요</strong>
          <p>
            지금 고른 인물·컨셉·대본으로 <b>릴스 6컷 · 카드뉴스 5장 · 스레드 체인 · 유튜브 메타</b>를
            한 번에 만듭니다. 만든 뒤에는 각각 복사하거나 ZIP으로 받으세요.
          </p>
        </div>
        <button type="button" className="dalggak__btn" onClick={actions.generate} disabled={Boolean(actions.busy)}>
          <span className="dalggak__spark">딸각!</span>
          <span>{actions.busy === 'package' ? '패키지 만드는 중…' : pkg ? '다시 생성' : '전체 패키지 생성'}</span>
        </button>
      </div>

      {pkg ? (
        <>
          <div className="pkgMeta">
            <span className="tag">{pkg.source === 'viral' ? '검증 사례' : '내 인물'}</span>
            <strong>{pkg.title}</strong>
            <span>{pkg.narrator} · {pkg.lines.length}컷 · 카드 {pkg.cards.length}장</span>
          </div>

          <div className="pkgOut">
            <div className="pkgOut__head">
              <div className="segTabs" role="tablist" aria-label="패키지 산출물">
                {(
                  [
                    ['cards', '카드뉴스 5장'],
                    ['thread', '스레드 체인'],
                    ['youtube', '유튜브 메타'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={tab === key}
                    className={`segTabs__btn${tab === key ? ' is-active' : ''}`}
                    onClick={() => setTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button type="button" className="btn btn--line" onClick={actions.downloadZip} disabled={Boolean(actions.busy)}>
                {actions.busy === 'zip' ? 'ZIP 만드는 중…' : '전체 ZIP 받기'}
              </button>
            </div>

            {tab === 'cards' ? (
              <>
                <div className="cardStrip">
                  {cards.length > 0
                    ? cards.map((card) => (
                        <figure key={card.index} className="cardThumb">
                          <img src={card.dataUrl} alt={`카드 ${card.index + 1}`} />
                          <figcaption>{card.index + 1}장 · 1080×1350</figcaption>
                        </figure>
                      ))
                    : pkg.cards.map((card, i) => (
                        <div key={i} className="cardThumb cardThumb--text">
                          <strong>{card.big}</strong>
                          <span>{card.label}</span>
                        </div>
                      ))}
                </div>
                <div className="inlineRow">
                  <button type="button" className="btn btn--ghost" onClick={actions.downloadCards} disabled={Boolean(actions.busy)}>
                    PNG 5장 개별 저장
                  </button>
                  <span className="inlineRow__hint">인스타 피드 4:5 · 표지→본문→CTA 순서</span>
                </div>
              </>
            ) : null}

            {tab === 'thread' ? (
              <div className="copyBox">
                <pre>{packageThreadText(pkg)}</pre>
                <button type="button" className="btn btn--ink" onClick={actions.copyThread}>
                  스레드 체인 복사
                </button>
              </div>
            ) : null}

            {tab === 'youtube' ? (
              <div className="copyBox">
                <pre>{packageYoutubeText(pkg)}</pre>
                <button type="button" className="btn btn--ink" onClick={actions.copyYoutube}>
                  유튜브 제목·설명·태그 복사
                </button>
              </div>
            ) : null}
          </div>

          <div className="pkgVideoRow">
            <div>
              <strong>9:16 영상</strong>
              <p>
                오른쪽 미리보기가 이 패키지 대본으로 바뀌었어요. [영상 렌더링]을 누르면 MP4(가능한 브라우저) 또는
                WebM 파일로 저장되고, 유튜브·릴스 업로드에 그대로 쓰입니다.
              </p>
              {actions.hasVideo ? <span className="pill pill--gold">방금 렌더링한 영상이 준비돼 있어요</span> : null}
            </div>
            <button type="button" className="btn btn--ink" onClick={actions.renderVideo} disabled={Boolean(actions.busy)}>
              영상 렌더링
            </button>
          </div>

          <div className="pkgNext">
            <button type="button" className="btn btn--ghost" onClick={onGoViral}>
              바이럴 사례에서 고르기
            </button>
            <button type="button" className="btn btn--ghost" onClick={onGoPublish}>
              자동 업로드 연동으로 보내기
            </button>
            <button type="button" className="btn btn--ghost" onClick={actions.copyCaption}>
              인스타 캡션 복사
            </button>
          </div>
        </>
      ) : (
        <div className="pkgEmpty">
          <p>
            아직 패키지가 없어요. 위 <b>딸각!</b> 버튼을 누르면 이 인물의 대본으로 카드·스레드·유튜브 메타를
            한 번에 만듭니다.
          </p>
          <p className="hint">
            더 검증된 문구로 시작하고 싶다면 <button type="button" className="linkBtn" onClick={onGoViral}>바이럴 사례 뱅크</button>에서
            하나를 골라 보세요.
          </p>
        </div>
      )}
    </div>
  );
}
