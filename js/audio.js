// 냥이네 다락방 - Web Audio API 기반 부드러운 힐링 효과음 (외부 파일 불필요)

class CozyAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  setEnabled(val) {
    this.enabled = !!val;
  }

  ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, duration = 0.14, type = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(gainVal, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  // 고양이 쓰다듬기 (부드러운 냐옹/하트 멜로디)
  pet() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.09);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.19);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.09, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  // 버튼 클릭 (포근한 나무 두드림)
  pop() {
    this.playTone(540, 0.08, 'sine', 0.06, 0);
  }

  // 구매 / 배치 / 보상 획득
  chime() {
    this.playTone(523.25, 0.16, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.08, 0.08);
    this.playTone(783.99, 0.24, 'triangle', 0.09, 0.16);
  }

  // 숨은그림/틀린그림 정답 발견!
  found() {
    this.playTone(659.25, 0.12, 'sine', 0.09, 0);
    this.playTone(880.0, 0.18, 'sine', 0.09, 0.07);
    this.playTone(1046.5, 0.22, 'triangle', 0.07, 0.14);
  }

  // 스테이지 클리어 팡파르
  fanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, 0.26, 'triangle', 0.09, i * 0.09);
    });
  }

  // 오답 (부드러운 통~ 소리, 전혀 불쾌하지 않게)
  miss() {
    this.playTone(260, 0.12, 'sine', 0.05, 0);
    this.playTone(220, 0.14, 'sine', 0.04, 0.07);
  }

  // 힌트 반짝임
  hint() {
    this.playTone(880, 0.15, 'sine', 0.06, 0);
    this.playTone(1174.66, 0.22, 'sine', 0.06, 0.08);
  }
}

export const audio = new CozyAudio();
