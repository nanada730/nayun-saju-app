/**
 * bgm.ts — 저작권 걱정 없는 배경음 합성.
 * 오음계(도·레·미·솔·라)를 낮은 패드 위에 얹어, 영상 길이에 맞춰 그 자리에서 만듭니다.
 * 외부 음원 파일을 쓰지 않으므로 다운로드한 영상에 그대로 들어갑니다.
 */

export interface BgmHandle {
  stop: () => void;
}

const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];

/** destination으로 배경음을 흘려보냅니다. */
export function startBgm(
  ctx: AudioContext,
  destination: AudioNode,
  durationMs: number,
  volume = 0.16,
): BgmHandle {
  const master = ctx.createGain();
  master.gain.value = volume;
  master.connect(destination);

  // 낮은 패드 — 두 개의 사인파를 살짝 어긋나게 겹칩니다.
  const padGain = ctx.createGain();
  padGain.gain.value = 0.22;
  padGain.connect(master);
  const padA = ctx.createOscillator();
  const padB = ctx.createOscillator();
  padA.type = 'sine';
  padB.type = 'sine';
  padA.frequency.value = 130.81;
  padB.frequency.value = 196.0;
  padA.connect(padGain);
  padB.connect(padGain);
  padA.start();
  padB.start();

  const start = ctx.currentTime + 0.05;
  const end = start + durationMs / 1000;
  const plucks: OscillatorNode[] = [];
  let step = 0;
  for (let t = start; t < end; t += 0.62) {
    const note = SCALE[(step * 3 + Math.floor(step / 4)) % SCALE.length];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.value = note;
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.5, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + 0.6);
    plucks.push(osc);
    step += 1;
  }

  const stopAt = end + 0.1;
  padA.stop(stopAt);
  padB.stop(stopAt);

  return {
    stop: () => {
      try {
        padA.stop();
        padB.stop();
      } catch {
        /* 이미 멈춤 */
      }
      for (const osc of plucks) {
        try {
          osc.stop();
        } catch {
          /* 이미 멈춤 */
        }
      }
      master.disconnect();
    },
  };
}
