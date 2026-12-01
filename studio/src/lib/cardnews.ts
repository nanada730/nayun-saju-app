/**
 * cardnews.ts — 패키지의 카드뉴스 5장(1080×1350)을 PNG로 그리고 ZIP으로 묶습니다.
 */
import { CARD_H, CARD_W, drawCard } from '../render/draw';
import type { Palette } from './types';
import type { StudioPackage } from './package';
import { packageSlug, packageCaptionText, packageThreadText, packageYoutubeText } from './package';
import { blobEntry, createZip, textEntry, type ZipEntry } from './zip';

export interface RenderedCard {
  index: number;
  name: string;
  blob: Blob;
  dataUrl: string;
}

const FOOTER = '해무리 · @haemuri.saju · 같은 사주엔 같은 답';

export async function renderCard(
  pkg: StudioPackage,
  palette: Palette,
  index: number,
  fontsReady: boolean,
): Promise<RenderedCard> {
  const card = pkg.cards[index] ?? pkg.cards[0];
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('카드 캔버스를 만들 수 없어요.');
  drawCard(ctx, {
    palette,
    label: card.label,
    big: card.big,
    body: card.body,
    footer: FOOTER,
    index,
    total: pkg.cards.length,
    fontsReady,
  });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('카드를 PNG로 만들지 못했어요.');
  return {
    index,
    name: `${packageSlug(pkg)}-${String(index + 1).padStart(2, '0')}.png`,
    blob,
    dataUrl: canvas.toDataURL('image/png'),
  };
}

export async function renderCards(
  pkg: StudioPackage,
  palette: Palette,
  fontsReady: boolean,
): Promise<RenderedCard[]> {
  const out: RenderedCard[] = [];
  for (let i = 0; i < pkg.cards.length; i += 1) {
    out.push(await renderCard(pkg, palette, i, fontsReady));
  }
  return out;
}

/** 카드 5장 + 글 3종 (+ 영상이 있으면 함께) ZIP */
export async function buildPackageZip(
  pkg: StudioPackage,
  palette: Palette,
  fontsReady: boolean,
  video?: { blob: Blob; name: string } | null,
): Promise<{ blob: Blob; cards: RenderedCard[] }> {
  const cards = await renderCards(pkg, palette, fontsReady);
  const entries: ZipEntry[] = [];
  for (const card of cards) {
    entries.push(await blobEntry(card.name, card.blob));
  }
  entries.push(textEntry('스레드-체인.txt', packageThreadText(pkg)));
  entries.push(textEntry('유튜브-제목-설명-태그.txt', packageYoutubeText(pkg)));
  entries.push(textEntry('인스타-캡션.txt', packageCaptionText(pkg)));
  entries.push(textEntry('릴스-대본.txt', pkg.lines.join('\n')));
  entries.push(
    textEntry(
      '읽어주세요.txt',
      [
        `${pkg.title}`,
        `만든 시각: ${new Date(pkg.createdAt).toLocaleString('ko-KR')}`,
        '',
        '· 카드뉴스 5장: 1080×1350 PNG (인스타 피드 4:5)',
        '· 스레드-체인.txt: 1/N 형식, 순서대로 붙여넣기',
        '· 유튜브-제목-설명-태그.txt: 제목·설명·태그를 각 칸에',
        '· 인스타-캡션.txt: 해시태그 포함 캡션',
        video ? `· 영상: ${video.name}` : '· 영상은 오른쪽 9:16 미리보기에서 [영상 렌더링]으로 저장',
        '',
        '해무리 · @haemuri.saju',
      ].join('\n'),
    ),
  );
  if (video) entries.push(await blobEntry(video.name, video.blob));
  return { blob: createZip(entries), cards };
}
