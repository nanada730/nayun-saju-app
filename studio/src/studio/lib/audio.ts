/**
 * 배경음(Web Audio로 직접 만든 앰비언트)과 나레이션(Web Speech API).
 * - 배경음은 저작권 걱정 없이 그 자리에서 합성합니다.
 * - 녹화(WebM)에는 배경음까지 들어가고, 나레이션은 브라우저가 소리를 밖으로만 내보내서
 *   미리보기에서만 들립니다(그래서 대본 복사 버튼을 함께 둡니다).
 */
import type { CategoryId } from '../lib/types';

type Ctx = AudioContext;

const SCALE: Record<CategoryId, number[]> = {
  // A minor pentatonic 계열 (Hz)
  love: [220, 261.63, 293.66, 329.63, 392],
  family: [196, 246.94, 293.66, 329.63, 392],
  work: [174.61, 220, 261.63, 329.63, 349.23],
  money: [196, 233.08, 261.63, 311.13, 392],
  newyear: [261.63, 293.66, 349.23, 392, 523.25],
};

export class Ambient {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private nodes: Array<OscillatorNode | GainNode | BiquadFilterNode> = [];
  private step = 0;
  private category: CategoryId = 'love';
  private volume = 0.5;

  get stream(): MediaStream | null {
    return this.dest ? this.dest.stream : null;
  }
  private dest: MediaStreamAudioDestinationNode | null = null;

  get running(): boolean {
    return this.ctx !== null;
  }

  /** 녹화용 오디오 트랙을 만들기 위해 미리 연결해 둡니다 */
  ensure(category: CategoryId, volume = 0.5) {
    this.category = category;
    this.volume = volume;
    if (this.ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = volume * 0.4;
    this.master.connect(this.ctx.destination);
    if (this.ctx.createMediaStreamDestination) {
      this.dest = this.ctx.createMediaStreamDestination();
      this.master.connect(this.dest);
    }
  }

  start(category: CategoryId, volume = 0.5) {
    this.ensure(category, volume);
    if (!this.ctx || !this.master) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    if (this.master.gain.value === 0) this.master.gain.value = volume * 0.4;
    if (this.timer !== null) return;
    this.spawnPad();
    this.timer = window.setInterval(() => this.pluck(), 1150);
    this.pluck();
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master) this.master.gain.value = v * 0.4;
  }

  stop() {
    if (this.timer !== null) { window.clearInterval(this.timer); this.timer = null; }
    for (const n of this.nodes) {
      try {
        if ('stop' in n) (n as OscillatorNode).stop();
        n.disconnect();
      } catch { /* already stopped */ }
    }
    this.nodes = [];
  }

  private spawnPad() {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const base = SCALE[this.category];
    const freqs = [base[0] / 2, base[0], base[2]];
    freqs.forEach((hz, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = hz;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.16 : 0.07;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900 + i * 260;
      osc.connect(filter).connect(g).connect(this.master!);
      osc.start();
      // 아주 느린 떨림
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07 + i * 0.03;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = i === 0 ? 0.06 : 0.03;
      lfo.connect(lfoGain).connect(g.gain);
      lfo.start();
      this.nodes.push(osc, g, filter, lfo, lfoGain);
    });
  }

  private pluck() {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const scale = SCALE[this.category];
    const seq = [0, 2, 4, 3, 1, 4, 2, 0];
    const hz = scale[seq[this.step % seq.length]] * (this.step % 8 === 0 ? 2 : 1);
    this.step += 1;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = hz;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.075, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
    const delay = ctx.createDelay(0.5);
    delay.delayTime.value = 0.24;
    const fb = ctx.createGain();
    fb.gain.value = 0.18;
    osc.connect(g).connect(this.master);
    g.connect(delay);
    delay.connect(fb).connect(delay);
    fb.connect(this.master);
    osc.start(now);
    osc.stop(now + 1.6);
  }
}

/** 나레이션 — 장면이 바뀔 때 한 번씩 읽습니다 */
export function makeNarrator() {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  let voice: SpeechSynthesisVoice | null = null;
  const pickVoice = () => {
    if (!synth) return null;
    const list = synth.getVoices();
    voice = list.find((v) => /ko/i.test(v.lang) && /female|여성|Yuna|Sora|Heami/i.test(v.name))
      ?? list.find((v) => /ko/i.test(v.lang))
      ?? null;
    return voice;
  };
  if (synth) {
    pickVoice();
    synth.onvoiceschanged = () => pickVoice();
  }
  return {
    supported: Boolean(synth),
    speak(text: string) {
      if (!synth) return;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/\n/g, '. '));
      u.lang = 'ko-KR';
      u.rate = 0.95;
      u.pitch = 1.02;
      if (voice) u.voice = voice;
      synth.speak(u);
    },
    stop() {
      synth?.cancel();
    },
  };
}

export type Narrator = ReturnType<typeof makeNarrator>;
