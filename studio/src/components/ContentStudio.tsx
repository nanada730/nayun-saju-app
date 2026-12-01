/**
 * ContentStudio.tsx — 「사주 콘텐츠 스튜디오」
 * 기존 5대 카테고리 20주제를 그대로 유지하고, 고른 주제를 오른쪽 미리보기 · 카드뉴스로 잇습니다.
 */
import { useMemo, useState } from 'react';
import {
  CONTENT_CATEGORIES,
  cardTextOf,
  categoryOf,
  hashtagsOf,
  packById,
  packsOfCategory,
  reelLinesOf,
  searchPacks,
} from '../lib/catalog';
import { CARD_H, CARD_W, drawCard } from '../render/draw';
import { downloadDataUrl, safeFilename } from '../lib/recorder';
import type { ContentCategoryId, Palette } from '../lib/types';
import { Chip, Field } from './ui';

export function ContentStudio({
  topicId,
  onSelect,
  onSendToPreview,
  palette,
  fontsReady,
  onNotice,
}: {
  topicId: string | null;
  onSelect: (packId: string) => void;
  onSendToPreview: (packId: string) => void;
  palette: Palette;
  fontsReady: boolean;
  onNotice: (message: string, tone?: 'ok' | 'warn') => void;
}) {
  const [category, setCategory] = useState<ContentCategoryId>(() => packById(topicId ?? '')?.categoryId ?? 'love');
  const [keyword, setKeyword] = useState('');
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => {
    const base = keyword.trim() ? searchPacks(keyword) : packsOfCategory(category);
    return base;
  }, [category, keyword]);

  const pack = packById(topicId ?? '') ?? null;
  const cat = pack ? categoryOf(pack.categoryId) : categoryOf(category);

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotice(`${label}을(를) 복사했어요.`, 'ok');
    } catch {
      onNotice('클립보드에 복사하지 못했어요. 브라우저 권한을 확인해 주세요.', 'warn');
    }
  };

  const exportCards = async () => {
    if (!pack) return;
    setBusy(true);
    try {
      for (let i = 0; i < pack.cards.length; i += 1) {
        const text = cardTextOf(pack, i);
        const canvas = document.createElement('canvas');
        canvas.width = CARD_W;
        canvas.height = CARD_H;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('캔버스를 만들 수 없어요.');
        drawCard(ctx, {
          palette,
          label: text.label,
          big: text.big,
          body: text.body,
          footer: text.footer,
          index: i,
          total: pack.cards.length,
          fontsReady,
        });
        downloadDataUrl(canvas.toDataURL('image/png'), `${safeFilename(pack.title, 'haemuri')}-${i + 1}.png`);
        await new Promise((resolve) => window.setTimeout(resolve, 220));
      }
      onNotice(`카드뉴스 ${pack.cards.length}장(1080×1350)을 저장했어요.`, 'ok');
    } catch (error) {
      onNotice(error instanceof Error ? error.message : '카드뉴스를 만들지 못했어요.', 'warn');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="studio">
      <div className="studio__head">
        <h2>사주 콘텐츠 스튜디오</h2>
        <p>5대 카테고리 · 20주제. 고른 주제의 릴스 대본이 오른쪽 미리보기로 바로 넘어갑니다.</p>
        <p className="studio__head-link">
          맞춤 사주(만세력) · 9:16 릴스 영상 저장 · 문구 자유 편집은{' '}
          <a href="./studio.html">기존 콘텐츠 스튜디오</a>에서 이어서 하세요.
        </p>
      </div>

      <div className="categoryRow">
        {CONTENT_CATEGORIES.map((c) => (
          <Chip
            key={c.id}
            active={category === c.id}
            onClick={() => {
              setCategory(c.id);
              setKeyword('');
            }}
            title={c.hint}
          >
            <span className="chip__emoji">{c.emoji}</span>
            {c.label}
            <em className="chip__count">{packsOfCategory(c.id).length}</em>
          </Chip>
        ))}
      </div>

      <div className="searchRow">
        <input
          className="input"
          value={keyword}
          placeholder="주제 검색 (예: 이직, 재회, 입춘, 통장)"
          onChange={(event) => setKeyword(event.target.value)}
          aria-label="주제 검색"
        />
        <span className="searchRow__count">{list.length}주제</span>
      </div>

      <div className="studio__grid">
        <ul className="topicList" aria-label="주제 목록">
          {list.map((p) => {
            const c = categoryOf(p.categoryId);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  className={`topic${topicId === p.id ? ' is-active' : ''}`}
                  onClick={() => onSelect(p.id)}
                >
                  <span className="topic__emoji" style={{ background: c.ink, color: c.accent[1] }}>
                    {c.emoji}
                  </span>
                  <span className="topic__text">
                    <strong>{p.title}</strong>
                    <span>{p.keywords.slice(0, 3).join(' · ')}</span>
                  </span>
                  <span className="topic__id">{p.id}</span>
                </button>
              </li>
            );
          })}
          {list.length === 0 ? <li className="empty">검색 결과가 없어요.</li> : null}
        </ul>

        <div className="topicDetail">
          {pack ? (
            <>
              <div className="topicDetail__head" style={{ borderColor: cat.accent[0] }}>
                <span className="tag" style={{ background: cat.ink, color: cat.accent[1] }}>
                  {cat.emoji} {cat.label}
                </span>
                <h3>{pack.title}</h3>
                <p>{pack.purpose}</p>
                <details>
                  <summary>사주 근거 보기</summary>
                  <p>{pack.basis}</p>
                </details>
              </div>

              <Field label="릴스 컷" hint={`${reelLinesOf(pack).length}컷`}>
                <ol className="cuts">
                  {reelLinesOf(pack).map((line, i) => (
                    <li key={i}>
                      <span>{String(i + 1).padStart(2, '0')}</span>
                      {line}
                    </li>
                  ))}
                </ol>
              </Field>

              <Field label="카드뉴스 5장" hint="1080×1350">
                <div className="cardList">
                  {pack.cards.map((card) => (
                    <div key={card.label} className="cardItem">
                      <span>{card.label}</span>
                      <strong>{card.big.replace(/\n/g, ' ')}</strong>
                    </div>
                  ))}
                </div>
              </Field>

              <Field label="스레드 본문" hint={`${pack.thread.length}자`}>
                <pre className="threadBox">{pack.thread}</pre>
              </Field>

              <Field label="독자에게 던지는 질문">
                <p className="question">{pack.question}</p>
              </Field>

              <div className="topicActions">
                <button type="button" className="btn btn--ink" onClick={() => onSendToPreview(pack.id)}>
                  미리보기로 보내기
                </button>
                <button type="button" className="btn btn--line" onClick={exportCards} disabled={busy}>
                  {busy ? '카드 만드는 중…' : '카드뉴스 5장 저장'}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => copy(pack.thread, '스레드 본문')}
                >
                  스레드 복사
                </button>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() =>
                    copy(
                      `${reelLinesOf(pack).join('\n')}\n\n${hashtagsOf(pack).join(' ')}`,
                      '릴스 대본',
                    )
                  }
                >
                  릴스 대본 복사
                </button>
              </div>
            </>
          ) : (
            <div className="topicDetail__empty">
              <p>왼쪽에서 주제를 고르면 릴스 컷 · 카드뉴스 · 스레드 본문이 여기 열립니다.</p>
              <p className="hint">
                카테고리 {CONTENT_CATEGORIES.length}개 · 주제 20개 · 모든 문구는 기존 스튜디오 팩 그대로입니다.
              </p>
            </div>
          )}
        </div>
      </div>
      <p className="studio__foot">발행은 @haemuri.saju 계정에서. 카드뉴스는 1장씩 순서대로 올려 주세요.</p>
    </div>
  );
}
