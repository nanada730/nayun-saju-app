/**
 * draw.ts — 9:16 릴스 프레임 렌더러 (1080×1920) + 4:5 카드뉴스(1080×1350).
 * 미리보기와 실제 녹화(recorder.ts)가 같은 함수를 씁니다.
 *
 * v3: 정지 이미지 나열이 아니라 '말하고 움직이는' 토킹 캐릭터.
 *  · 호흡·고개 끄덕임·몸 sway + 음절 리듬에 맞춘 입 모양(립싱크)
 *  · 컷마다 표정 5종 전환 (색감·빛·비네팅·흔들림)
 *  · 배경 시차(Parallax) + 켄번즈 카메라 무빙
 *  · 대문글·자막·CTA는 사용자가 드래그한 좌표 그대로 (textcard.ts)
 */
import type { AvatarExpressionKey, CropKey, ExpressionKey, Palette } from '../lib/types';
import type { ReelEdit } from '../lib/editor';
import { hookOf } from '../lib/editor';
import { AVATAR_EXPRESSION_KEY } from '../lib/styles';
import { serifStack, sansStack } from '../lib/fonts';
import { cameraFor, moodFor, speechEnvelope, type CameraState, type Mood } from './motion';
import { drawAtmosphere, drawScene } from './scene';
import { drawTextCard } from './textcard';

export const REEL_W = 1080;
export const REEL_H = 1920;
export const CARD_W = 1080;
export const CARD_H = 1350;

/** 표정별 캔버스 필터 — 업로드 사진·아바타 모두에 그대로 걸립니다. */
export const EXPRESSION_FILTERS: Record<ExpressionKey, string> = {
  neutral: 'saturate(1) brightness(1) contrast(1)',
  smile: 'saturate(1.1) brightness(1.05) contrast(1.01)',
  emphasis: 'saturate(1.05) brightness(1.0) contrast(1.14)',
  frown: 'saturate(0.82) brightness(0.93) contrast(1.08)',
  happy: 'saturate(1.18) brightness(1.09) contrast(0.97)',
};

const EXPRESSION_SCALE: Record<ExpressionKey, number> = {
  neutral: 1,
  smile: 1.02,
  emphasis: 1.045,
  frown: 1.03,
  happy: 1.055,
};

/** 인물 프레임 — 9:16 화면에서 얼굴이 읽히는 크기 */
export const PORTRAIT_BOX = { x: 90, y: 292, w: 900, h: 1010 };

export interface ReelFrameInput {
  image: CanvasImageSource | null;
  /** 표정별 전용 이미지 (대표 캐릭터 5표정) — 있으면 필터 대신 이 이미지를 씁니다 */
  images?: Partial<Record<AvatarExpressionKey, CanvasImageSource>>;
  palette: Palette;
  nickname: string;
  conceptTitle: string;
  talkLabel: string;
  lines: string[];
  lineIndex: number;
  /** 현재 컷 안에서의 진행 0~1 */
  lineProgress: number;
  /** 현재 컷의 표정 (cutExpressions가 없을 때) */
  expression: ExpressionKey;
  /** 컷별 표정 — 있으면 lineIndex 값을 우선 */
  cutExpressions?: ExpressionKey[];
  crop: CropKey;
  time: number;
  fontsReady: boolean;
  tags?: string[];
  /** 대문글 문구 (훅) */
  hookText?: string;
  /** 편집 상태 (위치·크기·폰트·장면·움직임·CTA) */
  edit?: ReelEdit;
  /** 말하는 입 모양 0~1 — 직접 주면 이 값을 씁니다 */
  speaking?: number;
  /** 컷 시작からの 진행 (펀치 연출용) */
  cutProgress?: number;
  /** 영상 전체 진행 0~1 (켄번즈) */
  videoProgress?: number;
  showBadge?: boolean;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function withAlpha(hex: string, alpha: number): string {
  const v = hex.replace('#', '');
  const full = v.length === 3 ? v.split('').map((c) => c + c).join('') : v;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * 인물 사진이 프레임 안에서 어디에 놓이는지 — 입 위치를 찾는 데도 같은 식을 씁니다.
 * (얼굴은 인물 사진의 가운데 위쪽, 입은 세로 34% 지점이라고 봅니다.)
 */
export function portraitMapping(
  iw: number,
  ih: number,
  crop: CropKey,
  expression: ExpressionKey,
  box: { x: number; y: number; w: number; h: number } = PORTRAIT_BOX,
  /** 표정 전용 이미지 — 프레임이 같은 5장을 돌려쓰므로 표정별 확대를 끕니다 */
  dedicated = false,
): { dx: number; dy: number; dw: number; dh: number; mouthX: number; mouthY: number } {
  const cover = Math.max(box.w / iw, box.h / ih);
  // 표정 전용 이미지(대표 캐릭터)는 머리 위 여백이 적게 그려져 있어 조금 덜 당기고 위쪽을 살립니다.
  const zoom = dedicated ? (crop === 'face' ? 1.26 : 1.0) : (crop === 'face' ? 1.42 : 1.02) * EXPRESSION_SCALE[expression];
  const scale = cover * zoom;
  const dw = iw * scale;
  const dh = ih * scale;
  const anchorY = dedicated ? (crop === 'face' ? 0.1 : 0.26) : crop === 'face' ? 0.2 : 0.34;
  const dx = box.x + (box.w - dw) / 2;
  const dy = box.y + (box.h - dh) * anchorY;
  return {
    dx,
    dy,
    dw,
    dh,
    mouthX: dx + dw * 0.5,
    mouthY: dy + dh * 0.348,
  };
}

/**
 * 이번 프레임에 그릴 인물 이미지를 고릅니다.
 * 표정 전용 이미지가 있으면 그 이미지를, 말하는 중이면 입이 벌어진 talking 이미지를 씁니다.
 * 둘 다 없으면 원본 한 장에 캔버스 필터를 걸어 표정을 흉내 냅니다.
 */
export function pickPortraitImage(input: {
  image: CanvasImageSource | null;
  images?: Partial<Record<AvatarExpressionKey, CanvasImageSource>>;
  expression: ExpressionKey;
  speaking: number;
}): { image: CanvasImageSource | null; dedicated: boolean; talking: boolean } {
  const set = input.images;
  if (set) {
    if (set.talking && input.speaking > 0.18) return { image: set.talking, dedicated: true, talking: true };
    const still = set[AVATAR_EXPRESSION_KEY[input.expression]];
    if (still) return { image: still, dedicated: true, talking: false };
  }
  return { image: input.image, dedicated: false, talking: false };
}

/** 입 벌림 + 턱 그림자 — 사진 위에 얹는 말하는 모션 레이어 (곱하기 합성이라 피부색을 죽이지 않습니다) */
function drawTalkingMouth(
  ctx: CanvasRenderingContext2D,
  mouth: { x: number; y: number },
  open: number,
  width: number,
  palette: Palette,
): void {
  if (open <= 0.012) return;
  const rx = width * 0.045 * (0.88 + open * 0.12);
  const ry = width * 0.003 + open * width * 0.017;

  ctx.save();
  // 입 안쪽 그늘 — 곱하기 합성이라 피부색을 죽이지 않고 경계도 남지 않습니다.
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = Math.min(0.6, 0.12 + open * 0.48);
  ctx.translate(mouth.x, mouth.y);
  ctx.scale(1, Math.max(0.18, ry / rx));
  const cavity = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
  cavity.addColorStop(0, 'rgb(92, 44, 50)');
  cavity.addColorStop(0.55, 'rgb(158, 104, 104)');
  cavity.addColorStop(0.84, 'rgb(238, 214, 206)');
  cavity.addColorStop(1, 'rgb(255, 255, 255)');
  ctx.fillStyle = cavity;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 입술이 갈라지는 얇은 선 — 벌어질수록 조금 두꺼워집니다.
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = Math.min(0.5, 0.12 + open * 0.35);
  ctx.fillStyle = 'rgb(120, 68, 72)';
  ctx.beginPath();
  ctx.ellipse(mouth.x, mouth.y, rx * 1.05, Math.max(0.7, ry * 0.34), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 아랫입술 하이라이트 — 아주 옅게
  ctx.save();
  ctx.globalAlpha = Math.min(0.16, open * 0.16);
  ctx.fillStyle = 'rgba(255, 246, 232, 0.9)';
  ctx.beginPath();
  ctx.ellipse(mouth.x, mouth.y + ry * 0.95, rx * 0.68, Math.max(0.4, ry * 0.12), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  void palette;
}

/** 릴스 한 프레임 — 미리보기와 녹화가 이 함수 하나를 씁니다. */
export function drawReel(ctx: CanvasRenderingContext2D, input: ReelFrameInput): void {
  const w = REEL_W;
  const h = REEL_H;
  const { palette, fontsReady } = input;
  const serif = serifStack(fontsReady);
  const sans = sansStack(fontsReady);

  const edit = input.edit;
  const cutProgress = input.cutProgress ?? Math.min(1, Math.max(0, input.lineProgress));
  const videoProgress = input.videoProgress ?? 0;
  const expression: ExpressionKey = input.cutExpressions?.[input.lineIndex] ?? input.expression;
  const mood: Mood = moodFor(expression);
  const camera: CameraState = cameraFor({
    time: input.time,
    progress: videoProgress,
    cutProgress,
    cutIndex: input.lineIndex,
    motion: edit?.motion ?? 'lively',
    expression,
  });
  const line = input.lines[input.lineIndex] ?? '';
  const speaking = input.speaking ?? speechEnvelope(line, cutProgress, input.lineIndex + 1);
  const isCta = Boolean(edit?.cta.enabled) && input.lineIndex === input.lines.length - 1 && input.lines.length > 1;

  // 1) 배경 장면 + 시차
  ctx.save();
  ctx.translate(0, 0);
  drawScene(ctx, {
    scene: edit?.scene ?? 'shrine',
    palette,
    time: input.time,
    w,
    h,
    camera,
    mood,
    expression,
  });
  ctx.restore();

  // 2) 인물 — 호흡·고개·입
  const box = PORTRAIT_BOX;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const breathe = Math.sin(input.time * 1.15) * 0.5 + 0.5;
  const bob = Math.sin(input.time * 1.7) * 4.2 + Math.sin(input.time * 0.77 + 1.3) * 3.1 + speaking * 4.2;
  const tilt = Math.sin(input.time * 0.62) * 0.0075 + speaking * 0.005;
  const punch = Math.max(0, 1 - cutProgress * 6) * (edit?.motion === 'dramatic' ? 0.035 : 0.018);
  const presence = 1 + breathe * 0.007 + speaking * 0.006 + punch;

  ctx.save();
  ctx.translate(cx + camera.panX * 1.15 + camera.shakeX * 1.6, cy + camera.panY * 1.15 + camera.shakeY * 1.6 + bob);
  ctx.scale(presence * (1 + (camera.zoom - 1) * 0.9), presence * (1 + (camera.zoom - 1) * 0.9));
  ctx.rotate(tilt + camera.rot * 0.6);
  ctx.translate(-cx, -cy);

  // 프레임 그림자
  ctx.save();
  ctx.shadowColor = 'rgba(6, 8, 18, 0.5)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 24;
  roundRect(ctx, box.x, box.y, box.w, box.h, 56);
  ctx.fillStyle = withAlpha(palette.bg, 0.9);
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, box.x, box.y, box.w, box.h, 56);
  ctx.clip();

  let mouth = { x: cx, y: box.y + box.h * 0.4 };
  const portrait = pickPortraitImage({ image: input.image, images: input.images, expression, speaking });
  if (portrait.image) {
    const iw = 'width' in portrait.image ? Number(portrait.image.width) : box.w;
    const ih = 'height' in portrait.image ? Number(portrait.image.height) : box.h;
    if (iw > 0 && ih > 0) {
      const map = portraitMapping(iw, ih, input.crop, expression, box, portrait.dedicated);
      mouth = {
        x: map.mouthX,
        y: map.mouthY + (edit?.mouthOffset ?? 0) * box.h,
      };
      ctx.filter = portrait.dedicated ? 'none' : EXPRESSION_FILTERS[expression];
      ctx.drawImage(portrait.image, map.dx, map.dy, map.dw, map.dh);
      ctx.filter = 'none';
    }
  } else {
    const g = ctx.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
    g.addColorStop(0, palette.sub);
    g.addColorStop(1, palette.main);
    ctx.fillStyle = g;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.font = `700 58px ${serif}`;
    ctx.textAlign = 'center';
    ctx.fillText('인물 사진을', cx, cy - 26);
    ctx.fillText('먼저 골라 주세요', cx, cy + 56);
  }

  // 표정 전용 이미지가 있으면 그 이미지의 입이 진짜 표정입니다 — 합성 입은 얹지 않습니다.
  if (!portrait.dedicated) drawTalkingMouth(ctx, mouth, speaking, box.w, palette);

  // 표정 색감 — 따뜻함/차가움을 옅게 덧입힘
  if (Math.abs(mood.warmth) > 0.05) {
    const wash = ctx.createLinearGradient(box.x, box.y, box.x, box.y + box.h);
    const tint = mood.warmth > 0 ? '#FFB480' : '#5A6D8C';
    wash.addColorStop(0, withAlpha(tint, Math.abs(mood.warmth) * 0.16));
    wash.addColorStop(0.55, withAlpha(tint, Math.abs(mood.warmth) * 0.07));
    wash.addColorStop(1, withAlpha(tint, 0));
    ctx.fillStyle = wash;
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }

  // 컷 시작 빛 스윕 — 정지 화면이 아니라 '편집된 영상'처럼
  if (cutProgress < 0.22) {
    const sweep = cutProgress / 0.22;
    const sx = box.x - box.w * 0.4 + box.w * 1.9 * sweep;
    const grad = ctx.createLinearGradient(sx - 180, box.y, sx + 180, box.y + box.h);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, `rgba(255, 246, 220, ${0.16 * (1 - sweep)})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }

  // 아래쪽 그늘 — 자막이 얹혀도 표정이 살아 있게
  const bottomShade = ctx.createLinearGradient(0, box.y + box.h * 0.6, 0, box.y + box.h);
  bottomShade.addColorStop(0, 'rgba(4, 7, 16, 0)');
  bottomShade.addColorStop(1, 'rgba(4, 7, 16, 0.34)');
  ctx.fillStyle = bottomShade;
  ctx.fillRect(box.x, box.y + box.h * 0.6, box.w, box.h * 0.4);

  // 경고 표정일 때 붉은 경계 펄스
  if (expression === 'frown') {
    const pulse = 0.1 + Math.sin(input.time * 4.2) * 0.05;
    const edge = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
    edge.addColorStop(0, withAlpha('#5A0E1E', pulse * 1.4));
    edge.addColorStop(0.35, withAlpha('#5A0E1E', pulse * 0.4));
    edge.addColorStop(1, withAlpha('#5A0E1E', pulse));
    ctx.fillStyle = edge;
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
  ctx.restore();

  // 프레임 테두리 + 말할 때 금빛 숨결
  roundRect(ctx, box.x, box.y, box.w, box.h, 56);
  ctx.strokeStyle = withAlpha(expression === 'emphasis' ? palette.point : '#FFFFFF', expression === 'emphasis' ? 0.55 : 0.18);
  ctx.lineWidth = 3;
  ctx.stroke();

  if (speaking > 0.06) {
    ctx.save();
    roundRect(ctx, box.x - 5, box.y - 5, box.w + 10, box.h + 10, 62);
    ctx.strokeStyle = withAlpha(expression === 'frown' ? '#E48098' : palette.point, 0.08 + speaking * 0.26);
    ctx.lineWidth = 4 + speaking * 10;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 3) 앞쪽 공기 입자
  drawAtmosphere(ctx, {
    scene: edit?.scene ?? 'shrine',
    palette,
    time: input.time,
    w,
    h,
    camera,
    mood,
    expression,
    intensity: expression === 'happy' || expression === 'smile' ? 1.25 : 0.85,
  });

  // 4) 상단 스크림 + 표정 배지
  const scrim = ctx.createLinearGradient(0, 0, 0, 330);
  scrim.addColorStop(0, 'rgba(5, 8, 16, 0.6)');
  scrim.addColorStop(0.6, 'rgba(5, 8, 16, 0.22)');
  scrim.addColorStop(1, 'rgba(5, 8, 16, 0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, w, 330);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  if (input.showBadge !== false) {
    const badge = EXPRESSION_BADGE_TEXT[expression];
    ctx.font = `700 21px ${sans}`;
    const label = `${badge.emoji} ${badge.label}`;
    const tw = ctx.measureText(label).width + 34;
    roundRect(ctx, w - 66 - tw, 58, tw, 46, 23);
    ctx.fillStyle = 'rgba(9, 12, 22, 0.55)';
    ctx.fill();
    ctx.strokeStyle = withAlpha(badge.color, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = badge.color;
    ctx.textAlign = 'center';
    ctx.fillText(label, w - 66 - tw / 2, 88);
  }

  // 5) 대문글 (훅) — 드래그한 위치
  if (edit) {
    const hookText = input.hookText?.trim() || hookOf(edit, input.conceptTitle);
    if (hookText) {
      drawTextCard(ctx, {
        text: hookText,
        card: edit.hook,
        fontsReady,
        progress: 1,
        scrim: true,
        punch: expression === 'emphasis' ? 0.6 + Math.sin(input.time * 2.4) * 0.4 : 0,
      });
    }
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFDF7';
    ctx.font = `800 78px ${sans}`;
    ctx.fillText(input.conceptTitle, w / 2, 210);
  }

  // 6) 이름표 — 인물 아래
  const badgeW = Math.min(box.w - 60, 640);
  const badgeH = 74;
  const badgeX = box.x + (box.w - badgeW) / 2;
  const badgeY = box.y + box.h - 8;
  ctx.save();
  roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 37);
  ctx.fillStyle = 'rgba(10, 13, 24, 0.62)';
  ctx.fill();
  ctx.strokeStyle = withAlpha(palette.point, 0.42);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFDF7';
  ctx.font = `700 32px ${serif}`;
  ctx.fillText(input.nickname || '해무리', badgeX + badgeW / 2, badgeY + 36);
  ctx.font = `500 20px ${sans}`;
  ctx.fillStyle = withAlpha(palette.point, 0.9);
  const sub = `${input.conceptTitle || '컨셉'} · ${input.talkLabel}`;
  ctx.fillText(sub.length > 30 ? `${sub.slice(0, 29)}…` : sub, badgeX + badgeW / 2, badgeY + 60);
  ctx.restore();

  // 7) 자막 — 컷마다 다른 표정·다른 문장
  if (edit) {
    const fadeIn = cutProgress < 0.12 ? cutProgress / 0.12 : 1;
    drawTextCard(ctx, {
      text: line,
      card: edit.sub,
      fontsReady,
      progress: fadeIn,
      pill: isCta,
      scrim: !isCta && edit.sub.skin !== 'plate',
      punch: expression === 'emphasis' ? 0.5 : 0,
    });
    if (isCta) {
      ctx.textAlign = 'center';
      ctx.fillStyle = withAlpha(edit.sub.accent, 0.9);
      ctx.font = `700 22px ${sans}`;
      ctx.fillText('💬 댓글 이벤트 · 지금 남겨 주세요', w / 2, edit.sub.y * h - 96);
    }

    if (edit.showWave && !isCta) {
      drawSpeechWave(ctx, w, h, input.time, speaking, palette, expression);
    }
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#141B30';
    ctx.font = `700 60px ${serif}`;
    ctx.fillText(line, w / 2, 1520);
  }

  // 8) 해시태그·진행 점·푸터
  const tags = (input.tags ?? []).filter(Boolean).slice(0, 3);
  if (tags.length > 0) {
    ctx.font = `600 21px ${sans}`;
    const pad = 18;
    const gap = 10;
    const widths = tags.map((t) => ctx.measureText(`#${t}`).width + pad * 2);
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (tags.length - 1);
    let x = (w - totalW) / 2;
    const tagY = 1736;
    tags.forEach((tag, i) => {
      roundRect(ctx, x, tagY, widths[i], 40, 20);
      ctx.fillStyle = 'rgba(9, 12, 22, 0.42)';
      ctx.fill();
      ctx.strokeStyle = withAlpha(palette.point, 0.35);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 251, 238, 0.9)';
      ctx.textAlign = 'center';
      ctx.fillText(`#${tag}`, x + widths[i] / 2, tagY + 27);
      x += widths[i] + gap;
    });
  }

  const dots = Math.max(1, Math.min(9, input.lines.length));
  const dotGap = 26;
  const dotsWidth = (dots - 1) * dotGap;
  const dotsY = 1802;
  for (let i = 0; i < dots; i += 1) {
    const active = i === input.lineIndex;
    ctx.beginPath();
    ctx.arc(w / 2 - dotsWidth / 2 + i * dotGap, dotsY, active ? 7 : 4, 0, Math.PI * 2);
    ctx.fillStyle = active ? palette.point : 'rgba(255, 251, 238, 0.28)';
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.font = `600 22px ${sans}`;
  ctx.fillStyle = 'rgba(255, 251, 238, 0.62)';
  ctx.fillText('해무리 · @haemuri.saju · 같은 사주엔 같은 답', w / 2, 1868);
}

const EXPRESSION_BADGE_TEXT: Record<ExpressionKey, { label: string; emoji: string; color: string }> = {
  neutral: { label: '기본', emoji: '🌿', color: '#B7C7BE' },
  smile: { label: '웃음', emoji: '🙂', color: '#F0B58C' },
  emphasis: { label: '강조', emoji: '⚡', color: '#E2BE79' },
  frown: { label: '경고', emoji: '⚠️', color: '#E48098' },
  happy: { label: '행복', emoji: '✨', color: '#F5C98A' },
};

/** 말하는 동안 움직이는 음성 파형 — 입 모양과 같은 값으로 움직입니다. */
function drawSpeechWave(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  speaking: number,
  palette: Palette,
  expression: ExpressionKey,
): void {
  const bars = 13;
  const gap = 14;
  const barW = 7;
  const totalW = bars * barW + (bars - 1) * gap;
  const startX = w / 2 - totalW / 2;
  const baseY = h * 0.858;
  const accent = expression === 'frown' ? '#E48098' : palette.point;
  for (let i = 0; i < bars; i += 1) {
    const center = Math.abs(i - (bars - 1) / 2) / ((bars - 1) / 2);
    const wave = Math.sin(time * 6.2 + i * 0.7) * 0.5 + 0.5;
    const energy = 0.25 + speaking * 0.75;
    const height = (14 + wave * 46 * (1 - center * 0.55)) * energy;
    const x = startX + i * (barW + gap);
    roundRect(ctx, x, baseY - height / 2, barW, Math.max(4, height), barW / 2);
    ctx.fillStyle = withAlpha(accent, 0.35 + energy * 0.5);
    ctx.fill();
  }
}

export interface CardFrameInput {
  palette: Palette;
  label: string;
  big: string;
  body: string;
  footer: string;
  index: number;
  total: number;
  fontsReady: boolean;
}

function drawPaper(ctx: CanvasRenderingContext2D, w: number, h: number, base: string): void {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, base);
  grad.addColorStop(0.55, '#FFFDF7');
  grad.addColorStop(1, base);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  let seed = 20270101;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.save();
  for (let i = 0; i < 260; i += 1) {
    const x = rnd() * w;
    const y = rnd() * h;
    const len = 8 + rnd() * 46;
    ctx.strokeStyle = withAlpha('#8C6E4A', 0.02 + rnd() * 0.035);
    ctx.lineWidth = 0.8 + rnd() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + rnd() * 3 - 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlum(ctx: CanvasRenderingContext2D, w: number, palette: Palette, scale = 1): void {
  ctx.save();
  ctx.translate(w - 26 * scale, -24 * scale);
  ctx.strokeStyle = withAlpha(palette.deco, 0.55);
  ctx.lineWidth = 3 * scale;
  ctx.lineCap = 'round';
  const branches: [number, number][][] = [
    [
      [0, 0],
      [40, 60],
      [110, 96],
      [150, 170],
    ],
    [
      [40, 60],
      [8, 120],
      [12, 178],
    ],
    [
      [110, 96],
      [186, 120],
      [214, 176],
    ],
  ];
  for (const path of branches) {
    ctx.beginPath();
    path.forEach(([x, y], i) => {
      const px = -x * scale;
      const py = y * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.quadraticCurveTo(px + 12, py - 14, px, py);
    });
    ctx.stroke();
  }

  const blossoms: [number, number, number][] = [
    [-16, 176, 15],
    [-52, 124, 11],
    [-108, 96, 13],
    [-150, 168, 9],
    [-186, 118, 10],
    [-214, 172, 8],
    [-74, 46, 9],
  ];
  for (const [x, y, r] of blossoms) {
    const cx = x * scale;
    const cy = y * scale;
    const radius = r * scale;
    for (let petal = 0; petal < 5; petal += 1) {
      const angle = (Math.PI * 2 * petal) / 5 - Math.PI / 2;
      ctx.beginPath();
      ctx.ellipse(
        cx + Math.cos(angle) * radius * 0.62,
        cy + Math.sin(angle) * radius * 0.62,
        radius * 0.62,
        radius * 0.5,
        angle,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = withAlpha('#C0506B', 0.5);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(palette.point, 0.9);
    ctx.fill();
  }
  ctx.restore();
}

function wrapCanvasLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** 카드뉴스 한 장 (1080×1350, 4:5) */
export function drawCard(ctx: CanvasRenderingContext2D, input: CardFrameInput): void {
  const { palette, fontsReady, index, total } = input;
  const w = CARD_W;
  const h = CARD_H;
  const serif = serifStack(fontsReady);
  const sans = sansStack(fontsReady);
  const isCover = index === 0;
  const isEnd = index === total - 1;

  if (isCover || isEnd) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, palette.main);
    g.addColorStop(1, palette.deco);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else {
    drawPaper(ctx, w, h, palette.bg);
  }
  drawPlum(ctx, w, palette, 1.5);

  const angle = ((index * 45 + 45) * Math.PI) / 180;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(angle);
  ctx.strokeStyle = withAlpha(palette.point, isCover || isEnd ? 0.85 : 0.7);
  ctx.lineWidth = 3;
  const side = Math.min(w, h) - 120;
  ctx.strokeRect(-side / 2, -side / 2, side, side);
  ctx.restore();

  ctx.save();
  ctx.translate(w / 2, h / 2 - 26);
  ctx.rotate(-0.22);
  ctx.strokeStyle = withAlpha(palette.point, isCover || isEnd ? 0.32 : 0.26);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 296, Math.PI * 0.16, Math.PI * 1.94);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 214, Math.PI * 0.62, Math.PI * 1.52);
  ctx.strokeStyle = withAlpha(palette.deco, isCover || isEnd ? 0.18 : 0.12);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  const ink = isCover || isEnd ? '#FFFDF7' : palette.main;
  const subInk = isCover || isEnd ? withAlpha('#FFFDF7', 0.72) : withAlpha(palette.deco, 0.85);

  ctx.textAlign = 'left';
  ctx.font = `600 26px ${sans}`;
  ctx.fillStyle = subInk;
  ctx.fillText(input.label, 92, 148);

  const bigSize = isCover ? 84 : isEnd ? 72 : 68;
  const bigLead = isCover ? 106 : 90;
  ctx.font = `700 ${bigSize}px ${serif}`;

  const bigParts: string[] = [];
  for (const piece of input.big.split('\n')) {
    bigParts.push(...wrapCanvasLines(ctx, piece, w - 200));
  }

  ctx.font = `400 ${isCover ? 33 : 32}px ${sans}`;
  const bodyParts = input.body
    ? wrapCanvasLines(ctx, input.body.replace(/\n/g, ' '), w - 200).slice(0, isCover || isEnd ? 4 : 7)
    : [];
  const bodyLead = 52;
  const blockH = bigParts.length * bigLead + (bodyParts.length ? 34 + bodyParts.length * bodyLead : 0);

  const startY = isCover || isEnd ? Math.max(360, (h - blockH) / 2 - 70) : 350;

  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  ctx.font = `700 ${bigSize}px ${serif}`;
  let y = startY;
  for (const part of bigParts) {
    ctx.fillText(part, 92, y);
    y += bigLead;
  }

  if (bodyParts.length > 0) {
    y += 34 - bodyLead;
    ctx.font = `400 ${isCover ? 33 : 32}px ${sans}`;
    ctx.fillStyle = isCover || isEnd ? withAlpha('#FFFDF7', 0.84) : withAlpha(palette.main, 0.8);
    for (const part of bodyParts) {
      ctx.fillText(part, 92, y);
      y += bodyLead;
    }
  }

  ctx.strokeStyle = withAlpha(palette.point, isCover || isEnd ? 0.7 : 0.6);
  ctx.lineWidth = 2;
  const markY = isCover || isEnd ? 1082 : 1042;
  ctx.beginPath();
  ctx.moveTo(92, markY);
  ctx.lineTo(262, markY);
  ctx.stroke();

  ctx.font = `600 24px ${serif}`;
  ctx.fillStyle = isCover || isEnd ? withAlpha('#FFFDF7', 0.78) : withAlpha(palette.main, 0.62);
  ctx.fillText('해무리', 92, markY + 46);
  ctx.font = `500 17px ${sans}`;
  ctx.fillStyle = subInk;
  ctx.fillText('HAEMURI · 같은 사주엔 같은 답', 174, markY + 45);

  ctx.textAlign = 'left';
  ctx.font = `500 24px ${sans}`;
  ctx.fillStyle = subInk;
  ctx.fillText(input.footer, 92, h - 78);

  ctx.textAlign = 'right';
  ctx.font = `600 26px ${sans}`;
  ctx.fillText(`${index + 1} / ${total}`, w - 92, h - 78);
}

/** 미리보기용 캔버스 준비 — CSS 크기와 상관없이 1080×1920(또는 카드 1080×1350) 좌표로 그립니다. */
export function prepareCanvas(
  canvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
  virtualW: number = REEL_W,
  virtualH: number = REEL_H,
): CanvasRenderingContext2D | null {
  const dpr = Math.min(2, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1);
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform((dpr * cssWidth) / virtualW, 0, 0, (dpr * cssHeight) / virtualH, 0, 0);
  return ctx;
}
