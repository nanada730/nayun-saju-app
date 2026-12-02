/**
 * scene.ts — 9:16 배경 장면(전통 신당 · 한옥 · 밤하늘 · 스튜디오 · 한지)과 앞쪽 공기 레이어.
 * 레이어마다 카메라 이동을 다른 비율로 적용해(시차) 화면이 멈춰 보이지 않습니다.
 * 모든 좌표는 1080×1920 기준이고, 난수는 해시라서 프레임마다 튀지 않습니다.
 */
import type { Palette } from '../lib/types';
import type { ExpressionKey } from '../lib/types';
import type { SceneKey } from '../lib/editor';
import { hash01, type CameraState, type Mood } from './motion';

export interface SceneInput {
  scene: SceneKey;
  palette: Palette;
  time: number;
  w: number;
  h: number;
  camera: CameraState;
  mood: Mood;
  expression: ExpressionKey;
}

function withAlpha(hex: string, alpha: number): string {
  const v = hex.replace('#', '');
  const full = v.length === 3 ? v.split('').map((c) => c + c).join('') : v;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function mix(a: string, b: string, t: number): string {
  const pa = a.replace('#', '');
  const pb = b.replace('#', '');
  const ra = parseInt(pa.slice(0, 2), 16);
  const ga = parseInt(pa.slice(2, 4), 16);
  const ba = parseInt(pa.slice(4, 6), 16);
  const rb = parseInt(pb.slice(0, 2), 16);
  const gb = parseInt(pb.slice(2, 4), 16);
  const bb = parseInt(pb.slice(4, 6), 16);
  const r = Math.round(ra + (rb - ra) * t);
  const g = Math.round(ga + (gb - ga) * t);
  const bl = Math.round(ba + (bb - ba) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

/** 레이어 좌표계 — depth가 작을수록 멀리(천천히) 움직입니다. 반드시 save/restore와 함께 씁니다. */
function pushLayer(ctx: CanvasRenderingContext2D, w: number, h: number, cam: CameraState, depth: number): void {
  const z = 1 + (cam.zoom - 1) * depth;
  ctx.translate(w / 2 + cam.panX * depth + cam.shakeX * depth, h / 2 + cam.panY * depth + cam.shakeY * depth);
  ctx.scale(z, z);
  ctx.rotate(cam.rot * depth);
  ctx.translate(-w / 2, -h / 2);
}

function layer(ctx: CanvasRenderingContext2D, w: number, h: number, cam: CameraState, depth: number, draw: () => void): void {
  ctx.save();
  pushLayer(ctx, w, h, cam, depth);
  draw();
  ctx.restore();
}

function fillGradient(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stops: [number, string][],
): void {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  for (const [at, color] of stops) grad.addColorStop(Math.min(1, Math.max(0, at)), color);
  ctx.fillStyle = grad;
  ctx.fillRect(-w * 0.2, -h * 0.2, w * 1.4, h * 1.4);
}

/* ───────────────────────── 장면별 배경 ───────────────────────── */

function drawShrine(ctx: CanvasRenderingContext2D, input: SceneInput): void {
  const { w, h, time, mood } = input;
  const warm = mood.warmth;
  fillGradient(ctx, w, h, [
    [0, mix('#120A1C', '#1B1020', warm * 0.2 + 0.2)],
    [0.42, mix('#2A1424', '#3A1A22', warm * 0.15 + 0.2)],
    [0.72, mix('#4A231F', '#6B3220', warm * 0.2)],
    [1, mix('#20100F', '#2E150E', 0.3)],
  ]);

  // 먼 등불 줄 — 천장에 매달린 연등
  layer(ctx, w, h, input.camera, 0.25, () => {
    for (let i = 0; i < 7; i += 1) {
      const x = 70 + i * 155;
      const sway = Math.sin(time * 0.55 + i * 1.3) * 6;
      const y = 40 + (i % 3) * 26;
      ctx.strokeStyle = withAlpha('#0D0710', 0.7);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, -20);
      ctx.lineTo(x + sway * 0.4, y);
      ctx.stroke();
      const glow = ctx.createRadialGradient(x + sway, y + 46, 6, x + sway, y + 46, 92);
      glow.addColorStop(0, withAlpha('#FFB45E', 0.5));
      glow.addColorStop(1, withAlpha('#FFB45E', 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x + sway, y + 46, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = withAlpha('#E07B3C', 0.85);
      ctx.beginPath();
      ctx.ellipse(x + sway, y + 48, 22, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = withAlpha('#FFD9A0', 0.5);
      ctx.beginPath();
      ctx.ellipse(x + sway, y + 40, 9, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 제단 커튼 — 좌우로 늘어진 자락
  layer(ctx, w, h, input.camera, 0.45, () => {
    for (const side of [0, 1]) {
      const baseX = side === 0 ? 0 : w;
      const dir = side === 0 ? 1 : -1;
      const grad = ctx.createLinearGradient(baseX, 0, baseX + 210 * dir, 0);
      grad.addColorStop(0, withAlpha('#4A1626', 0.92));
      grad.addColorStop(1, withAlpha('#4A1626', 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(baseX, 0);
      ctx.lineTo(baseX + 190 * dir, 0);
      ctx.quadraticCurveTo(baseX + 150 * dir, h * 0.5, baseX + 205 * dir, h);
      ctx.lineTo(baseX, h);
      ctx.closePath();
      ctx.fill();
    }
  });

  // 촛불 — 아래쪽에서 흔들리는 빛
  layer(ctx, w, h, input.camera, 0.75, () => {
    const candles: [number, number][] = [
      [120, h - 120],
      [255, h - 74],
      [w - 150, h - 108],
      [w - 290, h - 70],
    ];
    candles.forEach(([x, y], i) => {
      const flicker = 0.72 + Math.sin(time * 9 + i * 2.1) * 0.16 + hash01(Math.floor(time * 12) + i) * 0.12;
      const glow = ctx.createRadialGradient(x, y - 26, 4, x, y - 26, 150);
      glow.addColorStop(0, withAlpha('#FFCE83', 0.5 * flicker));
      glow.addColorStop(1, withAlpha('#FFCE83', 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 26, 150, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = withAlpha('#F4E3C6', 0.85);
      ctx.fillRect(x - 11, y - 20, 22, 46);
      ctx.fillStyle = withAlpha('#FFB45E', 0.95);
      ctx.beginPath();
      ctx.ellipse(x, y - 30, 7, 15 * flicker, Math.sin(time * 6 + i) * 0.16, 0, Math.PI * 2);
      ctx.fill();
    });
  });
}

function drawHanok(ctx: CanvasRenderingContext2D, input: SceneInput): void {
  const { w, h, time, mood } = input;
  const warm = mood.warmth;
  fillGradient(ctx, w, h, [
    [0, mix('#F8EAD0', '#FFEFD3', 0.4 + warm * 0.2)],
    [0.45, mix('#EFD9B4', '#F7E4C0', 0.5)],
    [0.8, mix('#D9BC93', '#E6C9A0', 0.5)],
    [1, mix('#B58F63', '#C49A6A', 0.5)],
  ]);

  // 창호지 창 — 오른쪽 벽
  layer(ctx, w, h, input.camera, 0.32, () => {
    ctx.save();
    ctx.globalAlpha = 0.9;
    const winX = w * 0.52;
    const winY = 120;
    const winW = w * 0.46;
    const winH = 900;
    const light = ctx.createLinearGradient(winX, winY, winX + winW, winY + winH);
    light.addColorStop(0, withAlpha('#FFF8E4', 0.95));
    light.addColorStop(1, withAlpha('#FFE8BC', 0.65));
    ctx.fillStyle = light;
    ctx.fillRect(winX, winY, winW, winH);
    ctx.strokeStyle = withAlpha('#8B6239', 0.55);
    ctx.lineWidth = 9;
    for (let i = 1; i < 5; i += 1) {
      const x = winX + (winW / 5) * i;
      ctx.beginPath();
      ctx.moveTo(x, winY);
      ctx.lineTo(x, winY + winH);
      ctx.stroke();
    }
    for (let i = 1; i < 8; i += 1) {
      const y = winY + (winH / 8) * i;
      ctx.beginPath();
      ctx.moveTo(winX, y);
      ctx.lineTo(winX + winW, y);
      ctx.stroke();
    }
    ctx.restore();
  });

  // 툇마루 — 아래쪽 나무 바닥
  layer(ctx, w, h, input.camera, 0.62, () => {
    const floor = ctx.createLinearGradient(0, h * 0.72, 0, h);
    floor.addColorStop(0, withAlpha('#7A4E28', 0));
    floor.addColorStop(1, withAlpha('#5C3618', 0.55));
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.7, w, h * 0.32);
    for (let i = 0; i < 6; i += 1) {
      const y = h * 0.74 + i * 28;
      ctx.strokeStyle = withAlpha('#3F2410', 0.18);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + 6);
      ctx.stroke();
    }
  });

  // 스민 빛줄기
  layer(ctx, w, h, input.camera, 0.5, () => {
    const shaft = ctx.createLinearGradient(0, 0, w * 0.7, h * 0.9);
    shaft.addColorStop(0, withAlpha('#FFF6D8', 0.28 + Math.sin(time * 0.4) * 0.05));
    shaft.addColorStop(1, withAlpha('#FFF6D8', 0));
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(w * 0.1, -40);
    ctx.lineTo(w * 0.55, -40);
    ctx.lineTo(w * 0.95, h);
    ctx.lineTo(w * 0.35, h);
    ctx.closePath();
    ctx.fill();
  });
}

function mountainPath(ctx: CanvasRenderingContext2D, w: number, baseY: number, height: number, seed: number): void {
  ctx.beginPath();
  ctx.moveTo(-60, baseY + 200);
  const steps = 6;
  for (let i = 0; i <= steps; i += 1) {
    const x = -60 + ((w + 120) / steps) * i;
    const peak = baseY - height * (0.45 + hash01(seed + i) * 0.55);
    ctx.lineTo(x - (w + 120) / (steps * 2), baseY - height * (0.15 + hash01(seed + i + 9) * 0.3));
    ctx.lineTo(x, peak);
  }
  ctx.lineTo(w + 60, baseY + 200);
  ctx.closePath();
}

function drawMoonNight(ctx: CanvasRenderingContext2D, input: SceneInput): void {
  const { w, h, time, mood } = input;
  fillGradient(ctx, w, h, [
    [0, mix('#070C1E', '#0A1030', 0.3)],
    [0.45, mix('#101A3A', '#14214C', 0.3 - mood.warmth * 0.1)],
    [0.78, mix('#22315C', '#2B3A6B', 0.3 - mood.warmth * 0.1)],
    [1, mix('#0A1024', '#101836', 0.3)],
  ]);

  // 별
  layer(ctx, w, h, input.camera, 0.2, () => {
    for (let i = 0; i < 90; i += 1) {
      const x = hash01(i * 1.7) * w;
      const y = hash01(i * 2.9 + 4) * h * 0.7;
      const twinkle = 0.35 + Math.sin(time * (0.8 + hash01(i) * 1.6) + i) * 0.3 + 0.3;
      const r = 1.4 + hash01(i * 5.1) * 2.4;
      ctx.fillStyle = withAlpha('#EAE6FF', Math.max(0.08, twinkle) * 0.9);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 달 + 후광
  layer(ctx, w, h, input.camera, 0.3, () => {
    const moonX = w * 0.74;
    const moonY = h * 0.2;
    const halo = ctx.createRadialGradient(moonX, moonY, 40, moonX, moonY, 330);
    halo.addColorStop(0, withAlpha('#FFF4D6', 0.35));
    halo.addColorStop(1, withAlpha('#FFF4D6', 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 330, 0, Math.PI * 2);
    ctx.fill();
    const moonG = ctx.createRadialGradient(moonX - 26, moonY - 30, 8, moonX, moonY, 118);
    moonG.addColorStop(0, '#FFFDF2');
    moonG.addColorStop(1, '#F0DFB6');
    ctx.fillStyle = moonG;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 112, 0, Math.PI * 2);
    ctx.fill();
  });

  // 구름 — 천천히 흐름
  layer(ctx, w, h, input.camera, 0.36, () => {
    for (let i = 0; i < 4; i += 1) {
      const x = ((time * (5 + i * 2) + i * 320) % (w + 600)) - 300;
      const y = h * (0.24 + i * 0.05);
      const grad = ctx.createLinearGradient(x - 220, y, x + 220, y);
      grad.addColorStop(0, withAlpha('#D9DCF0', 0));
      grad.addColorStop(0.5, withAlpha('#D9DCF0', 0.13));
      grad.addColorStop(1, withAlpha('#D9DCF0', 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(x, y, 220, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 산 능선 3겹
  const ridges: [number, number, string, number][] = [
    [h * 0.78, 190, '#1B2A4A', 0.5],
    [h * 0.86, 130, '#13203B', 0.68],
    [h * 0.94, 90, '#0A1428', 0.86],
  ];
  ridges.forEach(([baseY, height, color, depth], i) => {
    layer(ctx, w, h, input.camera, depth, () => {
      ctx.fillStyle = withAlpha(color, 0.95);
      mountainPath(ctx, w, baseY, height, i * 11 + 3);
      ctx.fill();
    });
  });
}

function drawStudio(ctx: CanvasRenderingContext2D, input: SceneInput): void {
  const { w, h, time, mood } = input;
  fillGradient(ctx, w, h, [
    [0, mix('#2A2E42', '#3A3348', 0.4 + mood.warmth * 0.2)],
    [0.5, mix('#1E2233', '#2A2838', 0.4)],
    [1, mix('#14161F', '#1D1A24', 0.4)],
  ]);

  // 소프트박스 — 왼쪽 위
  layer(ctx, w, h, input.camera, 0.28, () => {
    const panel = ctx.createLinearGradient(-120, -60, 360, 420);
    panel.addColorStop(0, withAlpha('#FFF6E2', 0.5));
    panel.addColorStop(1, withAlpha('#FFF6E2', 0));
    ctx.fillStyle = panel;
    ctx.beginPath();
    ctx.moveTo(-120, -80);
    ctx.lineTo(420, -80);
    ctx.lineTo(80, 520);
    ctx.lineTo(-120, 520);
    ctx.closePath();
    ctx.fill();
  });

  // 큰 보케
  layer(ctx, w, h, input.camera, 0.42, () => {
    for (let i = 0; i < 9; i += 1) {
      const baseX = hash01(i * 3.7) * w;
      const baseY = h * (0.15 + hash01(i * 5.3) * 0.6);
      const drift = Math.sin(time * (0.22 + i * 0.03) + i) * 22;
      const r = 60 + hash01(i * 2.2) * 130;
      const grad = ctx.createRadialGradient(baseX + drift, baseY, r * 0.2, baseX + drift, baseY, r);
      grad.addColorStop(0, withAlpha(i % 3 === 0 ? '#FFD9A8' : '#A8C6FF', 0.16));
      grad.addColorStop(1, withAlpha('#A8C6FF', 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(baseX + drift, baseY, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 바닥 반사
  layer(ctx, w, h, input.camera, 0.7, () => {
    const floor = ctx.createLinearGradient(0, h * 0.78, 0, h);
    floor.addColorStop(0, withAlpha('#8FA6D8', 0.06));
    floor.addColorStop(1, withAlpha('#0B0D14', 0.5));
    ctx.fillStyle = floor;
    ctx.fillRect(0, h * 0.76, w, h * 0.26);
  });
}

function drawPaperScene(ctx: CanvasRenderingContext2D, input: SceneInput): void {
  const { w, h, palette, mood } = input;
  layer(ctx, w, h, input.camera, 0.3, () => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, mix(palette.bg, '#FFFDF7', 0.4));
    grad.addColorStop(0.55, '#FFFDF7');
    grad.addColorStop(1, mix(palette.bg, '#EADFCB', 0.3 + mood.warmth * 0.1));
    ctx.fillStyle = grad;
    ctx.fillRect(-w * 0.2, -h * 0.2, w * 1.4, h * 1.4);
    for (let i = 0; i < 220; i += 1) {
      const x = hash01(i * 1.3) * w;
      const y = hash01(i * 2.7) * h;
      const len = 8 + hash01(i * 3.3) * 46;
      ctx.strokeStyle = withAlpha('#8C6E4A', 0.02 + hash01(i * 5.9) * 0.035);
      ctx.lineWidth = 0.8 + hash01(i * 7.1) * 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + hash01(i * 9.7) * 3 - 1.5);
      ctx.stroke();
    }
    // 매화 가지
    ctx.save();
    ctx.translate(w - 26, -24);
    ctx.strokeStyle = withAlpha(palette.deco, 0.5);
    ctx.lineWidth = 3;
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
        if (i === 0) ctx.moveTo(-x, y);
        else ctx.quadraticCurveTo(-x + 12, y - 14, -x, y);
      });
      ctx.stroke();
    }
    for (let i = 0; i < 7; i += 1) {
      const x = -(16 + hash01(i) * 200);
      const y = 40 + hash01(i + 3) * 140;
      ctx.beginPath();
      ctx.arc(x, y, 6 + hash01(i + 7) * 8, 0, Math.PI * 2);
      ctx.fillStyle = withAlpha('#C0506B', 0.42);
      ctx.fill();
    }
    ctx.restore();
  });
}

export function drawScene(ctx: CanvasRenderingContext2D, input: SceneInput): void {
  switch (input.scene) {
    case 'shrine':
      drawShrine(ctx, input);
      break;
    case 'hanok':
      drawHanok(ctx, input);
      break;
    case 'moonnight':
      drawMoonNight(ctx, input);
      break;
    case 'studio':
      drawStudio(ctx, input);
      break;
    default:
      drawPaperScene(ctx, input);
      break;
  }
}

/* ───────────────────── 앞쪽 공기(입자) 레이어 ───────────────────── */

export interface AtmosphereInput extends SceneInput {
  /** 입자 밀도 (0~1.2) */
  intensity: number;
}

function petal(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, color: string, alpha: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fillStyle = withAlpha(color, alpha);
  ctx.fill();
  ctx.restore();
}

/** 인물 위로 흐르는 꽃잎·먼지·불티·별가루 — 표정에 따라 색과 방향이 달라집니다. */
export function drawAtmosphere(ctx: CanvasRenderingContext2D, input: AtmosphereInput): void {
  const { w, h, time, scene, mood, expression } = input;
  const count = Math.round(22 * input.intensity);
  const warm = mood.warmth;
  layer(ctx, w, h, input.camera, 1.02, () => {
    for (let i = 0; i < count; i += 1) {
      const speed = 14 + hash01(i * 1.9) * 30;
      const x = (hash01(i * 3.1) * w + Math.sin(time * 0.4 + i) * 40 + time * speed) % (w + 160);
      const y = (hash01(i * 5.7) * h + time * (6 + hash01(i * 2.3) * 16)) % (h + 120) - 60;
      const size = 2 + hash01(i * 7.7) * 5;
      const alpha = 0.12 + hash01(i * 11.3) * 0.3;
      let color = '#F5E6C8';
      if (scene === 'moonnight') color = '#DCE3FF';
      if (scene === 'studio') color = '#FFE0B8';
      if (scene === 'shrine') color = '#FFC27A';
      if (scene === 'paper') color = '#C0506B';
      if (expression === 'frown') color = mix(color, '#8A97B0', 0.7);
      if (warm > 0.4) color = mix(color, '#FFC89A', 0.35);
      petal(ctx, x - 80, y, size, time * 0.6 + i, color, alpha * (0.6 + hash01(i) * 0.6));
    }

    if (expression === 'happy' || expression === 'smile') {
      for (let i = 0; i < 14; i += 1) {
        const x = 120 + hash01(i * 2.7) * (w - 240) + Math.sin(time * 0.9 + i) * 18;
        const rise = (time * (22 + i * 3) + hash01(i) * h) % (h + 100);
        const y = h - rise;
        const alpha = Math.max(0, 0.45 * (1 - rise / (h * 0.9)));
        ctx.beginPath();
        ctx.arc(x, y, 1.8 + hash01(i * 4.3) * 3.2, 0, Math.PI * 2);
        ctx.fillStyle = withAlpha('#FFD39B', alpha);
        ctx.fill();
      }
    }
  });
}
