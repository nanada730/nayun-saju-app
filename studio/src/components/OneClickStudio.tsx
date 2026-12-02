/**
 * OneClickStudio.tsx — 「딸각! 원클릭 스튜디오」
 * 화면에 들어오자마자 한 번 누를 수 있는 큰 버튼과, 지금 만들 수 있는 결과 네 가지를 보여 줍니다.
 */
import { VIRAL_CASES } from '../lib/viral';
import type { ViralCase } from '../lib/viral';
import type { StudioPackage } from '../lib/package';
import type { Persona } from '../lib/types';
import type { PackageActions } from './steps/StepPackage';
import type { RenderedVideo } from './VideoStage';

const OUTPUTS = [
  { key: 'video', mark: '🎬', title: '9:16 릴스·쇼츠', note: 'MP4/WebM · 자막·배경음' },
  { key: 'cards', mark: '🖼', title: '카드뉴스 5장', note: '1080×1350 PNG · ZIP' },
  { key: 'thread', mark: '🧵', title: '스레드 체인', note: '1/N 원클릭 복사' },
  { key: 'youtube', mark: '▶', title: '유튜브 메타', note: '제목·설명·태그' },
] as const;

export function OneClickStudio({
  persona,
  pkg,
  video,
  actions,
  onUseViral,
  onOpenViral,
  onOpenConcept,
  onGoPublish,
  onCopyThread,
  onCopyYoutube,
  onOpenCloner,
  onOpenReel,
}: {
  persona: Persona;
  pkg: StudioPackage | null;
  video: RenderedVideo | null;
  actions: PackageActions;
  onUseViral: (v: ViralCase) => void;
  onOpenViral: () => void;
  onOpenConcept: () => void;
  onGoPublish: () => void;
  onCopyThread: () => void;
  onCopyYoutube: () => void;
  onOpenCloner: () => void;
  onOpenReel: () => void;
}) {
  const quick = VIRAL_CASES.slice(0, 4);

  return (
    <div className="oneclick">
      <section className="hero">
        <div className="hero__copy">
          <span className="hero__eyebrow">HAEMURI · ONE-CLICK SAJU STUDIO</span>
          <h2>
            딸각 한 번,
            <br />
            사주 콘텐츠 네 채널 끝.
          </h2>
          <p>
            인물과 고민만 정하면 <b>릴스 영상 · 카드뉴스 5장 · 스레드 체인 · 유튜브 메타</b>가 한 번에
            나옵니다. 검증된 후킹 17개 중 하나를 골라도 되고, 내 캐릭터로 처음부터 만들어도 됩니다.
          </p>
        </div>
        <div className="hero__sign">
          <span>解</span>
          <em>해무리</em>
        </div>
      </section>

      <section className="oneclick__hot">
        <div className="oneclick__hotCopy">
          <span className="tag tag--hot">NEW · 터진 영상 복제기</span>
          <strong>🔥 터진 영상의 대사만 가져와 내 캐릭터로 다시 찍기</strong>
          <p>릴스·쇼츠·틱톡 주소 하나면 후킹 → 본론 3~5컷 → 댓글 CTA로 쪼개 드립니다. 캐릭터는 숨 쉬고 말하고, 컷마다 표정이 바뀌는 9:16 토킹 영상으로 나옵니다.</p>
        </div>
        <div className="oneclick__hotActions">
          <button type="button" className="btn btn--ink" onClick={onOpenCloner}>
            영상 복제하기
          </button>
          <button type="button" className="btn btn--line" onClick={onOpenReel}>
            릴스 편집기 열기
          </button>
        </div>
      </section>

      <section className="oneclick__action">
        <div className="oneclick__who">
          <span className="tag">지금 만들 인물</span>
          <strong>{persona.nickname || '해무리'}</strong>
          <p>{persona.conceptTitle || '오늘의 사주 한 편'}</p>
          <span className="oneclick__whoMeta">
            {persona.script.split('\n').filter((l) => l.trim()).length > 0
              ? `${persona.script.split('\n').filter((l) => l.trim()).length}컷`
              : '대본 준비 전'}{' '}
            · {persona.palette.name} · {persona.crop === 'face' ? '가까운 얼굴' : '상반신'}
          </span>
          <button type="button" className="linkBtn" onClick={onOpenConcept}>
            인물 바꾸기 (6단계)
          </button>
        </div>
        <button type="button" className="oneclick__btn" onClick={actions.generate} disabled={Boolean(actions.busy)}>
          <span className="oneclick__spark">딸각!</span>
          <span className="oneclick__btnLabel">
            {actions.busy === 'package' ? '패키지 만드는 중…' : pkg ? '이 인물로 다시 만들기' : '전체 패키지 한 번에 만들기'}
          </span>
          <em>영상·카드·스레드·유튜브</em>
        </button>
      </section>

      <section className="deck">
        {OUTPUTS.map((out) => {
          const ready = out.key === 'video' ? Boolean(video) : Boolean(pkg);
          return (
            <article key={out.key} className={`deckCard${ready ? ' is-ready' : ''}`}>
              <span className="deckCard__mark">{out.mark}</span>
              <div>
                <strong>{out.title}</strong>
                <span>{out.note}</span>
              </div>
              <span className={`deckCard__state${ready ? ' is-on' : ''}`}>{ready ? '준비됨' : '대기'}</span>
            </article>
          );
        })}
      </section>

      {pkg ? (
        <section className="oneclick__result">
          <div className="oneclick__resultHead">
            <div>
              <span className="tag">{pkg.source === 'viral' ? `검증 사례 ${pkg.sourceId}` : '내 인물'}</span>
              <h3>{pkg.title}</h3>
              <p>
                릴스 {pkg.lines.length}컷 · 카드 {pkg.cards.length}장 · 스레드 {pkg.thread.length}개 · 유튜브 태그{' '}
                {pkg.youtube.tags.length}개
              </p>
            </div>
            <div className="oneclick__resultActions">
              <button type="button" className="btn btn--ink" onClick={actions.renderVideo} disabled={Boolean(actions.busy)}>
                {video ? '영상 다시 렌더링' : '영상 렌더링'}
              </button>
              <button type="button" className="btn btn--line" onClick={actions.downloadZip} disabled={Boolean(actions.busy)}>
                전체 ZIP
              </button>
            </div>
          </div>
          <div className="oneclick__resultGrid">
            <div className="resultTile">
              <h4>릴스 대본</h4>
              <ol>
                {pkg.lines.slice(0, 4).map((line, i) => (
                  <li key={`${line}-${i}`}>{line}</li>
                ))}
              </ol>
              <span className="resultTile__more">+{Math.max(0, pkg.lines.length - 4)}컷 더</span>
            </div>
            <div className="resultTile">
              <h4>카드뉴스 미리보기</h4>
              <div className="miniCards">
                {pkg.cards.map((card, i) => (
                  <span key={i} className={`miniCards__item miniCards__item--${i}`}>
                    {card.big.split('\n')[0]}
                  </span>
                ))}
              </div>
              <button type="button" className="linkBtn" onClick={actions.downloadCards}>
                PNG 5장 저장
              </button>
            </div>
            <div className="resultTile">
              <h4>스레드 · 유튜브</h4>
              <p className="resultTile__quote">“{pkg.thread[0] ?? pkg.title}”</p>
              <div className="inlineRow">
                <button type="button" className="btn btn--ghost" onClick={onCopyThread}>
                  체인 복사
                </button>
                <button type="button" className="btn btn--ghost" onClick={onCopyYoutube}>
                  유튜브 복사
                </button>
              </div>
            </div>
            <div className="resultTile">
              <h4>업로드</h4>
              <p className="resultTile__quote">
                {video ? '방금 렌더링한 영상이 준비돼 있어요.' : '영상을 렌더링하면 유튜브·릴스 업로드에 바로 씁니다.'}
              </p>
              <button type="button" className="btn btn--ghost" onClick={onGoPublish}>
                자동 업로드 열기
              </button>
            </div>
          </div>
        </section>
      ) : null}

      <section className="quickBlock">
        <div className="quick__head">
          <h3>검증된 사례로 바로 시작</h3>
          <button type="button" className="linkBtn" onClick={onOpenViral}>
            사례 17개 전체 보기 →
          </button>
        </div>
        <div className="quickBlock__grid">
          {quick.map((v) => (
            <button key={v.id} type="button" className="quickCard" onClick={() => onUseViral(v)}>
              <span className="quickCard__hook">“{v.hook}”</span>
              <strong>{v.title}</strong>
              <span className="quickCard__meta">
                {v.cuts.length}컷 · 카드 5장 · {v.tone}
              </span>
              <em>이 사례로 딸각 →</em>
            </button>
          ))}
        </div>
      </section>

      <section className="flow">
        <h3>딸각까지 4단계</h3>
        <ol>
          <li>
            <span>01</span>
            <strong>고민 고르기</strong>
            <p>연애·재물·이직·신년운세 등 40개 컨셉</p>
          </li>
          <li>
            <span>02</span>
            <strong>캐릭터 만들기</strong>
            <p>이름·화풍·얼굴·말투·목소리</p>
          </li>
          <li>
            <span>03</span>
            <strong>딸각!</strong>
            <p>영상·카드·스레드·유튜브 동시 생성</p>
          </li>
          <li>
            <span>04</span>
            <strong>올리기</strong>
            <p>선택 채널 동시 업로드 또는 ZIP</p>
          </li>
        </ol>
      </section>
    </div>
  );
}
