// 냥이네 마법의 레시피 - Web Audio API 기반 오감 힐링 사운드 (오르골 BGM · 스프 ASMR · 골골송 · 햅틱)

class CozyAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.bgmPlaying = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
  }

  setEnabled(val) {
    this.enabled = !!val;
    if (!this.enabled) {
      this.stopBgm();
    }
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

  vibrate(pattern = 18) {
    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(pattern);
      }
    } catch (e) {}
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

  // 잔잔한 오르골 BGM (자장가풍 펜타토닉 멜로디)
  startBgm() {
    if (!this.enabled || this.bgmPlaying) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this.bgmPlaying = true;
    // C5, D5, E5, G5, A5, C6 기반 포근한 오르골 멜로디
    const melody = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
                    523.25, 587.33, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25];
    const playStep = () => {
      if (!this.enabled || !this.bgmPlaying) return;
      const freq = melody[this.bgmStep % melody.length];
      this.playTone(freq, 0.55, 'sine', 0.026, 0);
      if (this.bgmStep % 4 === 0) {
        this.playTone(freq / 2, 0.9, 'triangle', 0.018, 0);
      }
      this.bgmStep++;
    };
    playStep();
    this.bgmTimer = setInterval(playStep, 680);
  }

  stopBgm() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  // 고양이 쓰다듬기 + 골골송 (Purr ASMR)
  pet() {
    this.vibrate(16);
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    // 냐옹 멜로디
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.09);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.19);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.08, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.24);

    // 부드러운 저주파 골골송 (Purr)
    const purr = ctx.createOscillator();
    const purrGain = ctx.createGain();
    purr.type = 'sine';
    purr.frequency.setValueAtTime(58, t + 0.12);
    purrGain.gain.setValueAtTime(0.001, t + 0.12);
    purrGain.gain.linearRampToValueAtTime(0.035, t + 0.22);
    purrGain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    purr.connect(purrGain);
    purrGain.connect(ctx.destination);
    purr.start(t + 0.12);
    purr.stop(t + 0.68);
  }

  // 보글보글 스프 끓는 소리 ASMR (머지 생성 시)
  soupBubble() {
    this.vibrate(12);
    const ctx = this.ensureCtx();
    if (!ctx) return;
    [0, 0.07, 0.15].forEach((d, idx) => {
      const f = 320 + idx * 90 + Math.random() * 60;
      this.playTone(f, 0.08, 'sine', 0.045, d);
    });
  }

  // 버튼 클릭
  pop() {
    this.playTone(540, 0.08, 'sine', 0.055, 0);
  }

  // 구매 / 배치 / 보상 획득
  chime() {
    this.vibrate([15, 30, 20]);
    this.playTone(523.25, 0.16, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.08, 0.08);
    this.playTone(783.99, 0.24, 'triangle', 0.09, 0.16);
  }

  // 숨은그림/틀린그림 정답 발견!
  found() {
    this.vibrate([20, 25, 30]);
    this.playTone(659.25, 0.12, 'sine', 0.09, 0);
    this.playTone(880.0, 0.18, 'sine', 0.09, 0.07);
    this.playTone(1046.5, 0.22, 'triangle', 0.07, 0.14);
  }

  // 스테이지 클리어 팡파르
  fanfare() {
    this.vibrate([25, 40, 25, 40, 45]);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, 0.26, 'triangle', 0.09, i * 0.09);
    });
  }

  // 오답
  miss() {
    this.playTone(260, 0.12, 'sine', 0.05, 0);
    this.playTone(220, 0.14, 'sine', 0.04, 0.07);
  }

  // 힌트 반짝임
  hint() {
    this.vibrate(15);
    this.playTone(880, 0.15, 'sine', 0.06, 0);
    this.playTone(1174.66, 0.22, 'sine', 0.06, 0.08);
  }
}

export const audio = new CozyAudio();
