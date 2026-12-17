// 냥이네 마법의 레시피 - Web Audio API 기반 3종 테마 사운드 & 힐링 ASMR 루프 (v6 · Phase 2-B)

class CozyAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.theme = 'cozy'; // 'cozy' | 'dynamic' | 'lively'
    this.bgmPlaying = false;
    this.bgmTimer = null;
    this.bgmStep = 0;

    // 힐링 ASMR 루프 상태 ('off' | 'pot' | 'rain' | 'sun')
    this.asmrMode = 'off';
    this.asmrPlaying = false;
    this.asmrTimer = null;
  }

  setEnabled(val) {
    this.enabled = !!val;
    if (!this.enabled) {
      this.stopBgm();
      this.stopAsmr();
    } else if (this.asmrMode !== 'off' && !this.asmrPlaying) {
      this.startAsmr(this.asmrMode);
    }
  }

  setTheme(theme) {
    const valid = ['cozy', 'dynamic', 'lively'];
    this.theme = valid.includes(theme) ? theme : 'cozy';
    if (this.bgmPlaying) {
      this.stopBgm();
      this.startBgm();
    }
  }

  ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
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
    if (!Number.isFinite(freq) || freq <= 0) return;
    const safeDur = Math.max(0.03, Number.isFinite(duration) ? duration : 0.14);
    const safeGain = Math.max(0.0012, Number.isFinite(gainVal) ? gainVal : 0.08);
    const safeDelay = Math.max(0, Number.isFinite(delay) ? delay : 0);
    const t = ctx.currentTime + safeDelay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(safeGain, t + Math.min(0.018, safeDur * 0.45));
    gain.gain.exponentialRampToValueAtTime(0.0008, t + safeDur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + safeDur + 0.02);
  }

  // 부드러운 노이즈 버스트 (빗소리·바람·보글거림 ASMR용)
  playNoisePulse(filterFreq = 1200, qVal = 2.2, duration = 0.12, gainVal = 0.016, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const safeDur = Math.max(0.03, duration);
    const sampleCount = Math.max(64, Math.floor(ctx.sampleRate * safeDur));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.55));
    }

    const t = ctx.currentTime + Math.max(0, delay);
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.setValueAtTime(qVal, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, gainVal), t + safeDur * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0005, t + safeDur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
    src.stop(t + safeDur + 0.01);
  }

  // 힐링 ASMR 루프 시작 ('pot' | 'rain' | 'sun')
  startAsmr(mode = 'pot') {
    const valid = ['pot', 'rain', 'sun'];
    this.asmrMode = valid.includes(mode) ? mode : 'pot';
    this.stopAsmrTimerOnly();
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    this.asmrPlaying = true;
    const stepAsmr = () => {
      if (!this.enabled || !this.asmrPlaying || this.asmrMode === 'off') return;
      if (this.asmrMode === 'pot') {
        // 가마솥 보글보글 거품 & 온기
        if (Math.random() < 0.78) {
          const f = 260 + Math.random() * 240;
          this.playTone(f, 0.09, 'sine', 0.014, Math.random() * 0.18);
          this.playNoisePulse(950 + Math.random() * 450, 3.0, 0.08, 0.010, Math.random() * 0.2);
        }
      } else if (this.asmrMode === 'rain') {
        // 창밖 잔잔한 빗방울 ASMR
        const drops = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < drops; i++) {
          this.playNoisePulse(1700 + Math.random() * 1400, 2.5, 0.09, 0.011, i * 0.14 + Math.random() * 0.08);
        }
      } else if (this.asmrMode === 'sun') {
        // 햇살 바람결 & 은은한 배음
        this.playNoisePulse(680 + Math.random() * 260, 1.4, 0.35, 0.008, 0);
        if (Math.random() < 0.35) {
          this.playTone(783.99, 0.45, 'sine', 0.009, 0.05);
        }
      }
    };

    stepAsmr();
    const intervalMs = this.asmrMode === 'rain' ? 420 : (this.asmrMode === 'pot' ? 540 : 760);
    this.asmrTimer = setInterval(stepAsmr, intervalMs);
  }

  stopAsmrTimerOnly() {
    this.asmrPlaying = false;
    if (this.asmrTimer) {
      clearInterval(this.asmrTimer);
      this.asmrTimer = null;
    }
  }

  stopAsmr() {
    this.stopAsmrTimerOnly();
  }

  toggleAsmrCycle() {
    const order = ['off', 'pot', 'rain', 'sun'];
    const next = order[(order.indexOf(this.asmrMode) + 1) % order.length];
    if (next === 'off') {
      this.asmrMode = 'off';
      this.stopAsmr();
    } else {
      this.startAsmr(next);
    }
    return this.asmrMode;
  }

  // 3가지 테마별 BGM 재생
  startBgm() {
    if (!this.enabled || this.bgmPlaying) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this.bgmPlaying = true;
    this.bgmStep = 0;

    const configs = {
      cozy: {
        interval: 680,
        melody: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
                 523.25, 587.33, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25],
        bass: [261.63, 220.0, 174.61, 196.0],
        play: (step, cfg) => {
          const freq = cfg.melody[step % cfg.melody.length];
          this.playTone(freq, 0.56, 'sine', 0.026, 0);
          if (step % 4 === 0) {
            const b = cfg.bass[Math.floor(step / 4) % cfg.bass.length];
            this.playTone(b, 0.95, 'triangle', 0.018, 0);
          }
        }
      },
      dynamic: {
        interval: 340,
        melody: [440.0, 523.25, 659.25, 880.0, 783.99, 659.25, 587.33, 659.25,
                 392.0, 493.88, 587.33, 783.99, 698.46, 587.33, 523.25, 659.25],
        bass: [110.0, 110.0, 98.0, 98.0],
        play: (step, cfg) => {
          const freq = cfg.melody[step % cfg.melody.length];
          this.playTone(freq, 0.24, 'triangle', 0.025, 0);
          if (step % 2 === 0) {
            const b = cfg.bass[Math.floor(step / 4) % cfg.bass.length];
            this.playTone(b, 0.22, 'sawtooth', 0.011, 0);
          }
          if (step % 4 === 2) {
            this.playTone(freq * 1.5, 0.14, 'sine', 0.012, 0.06);
          }
        }
      },
      lively: {
        interval: 270,
        melody: [523.25, 659.25, 783.99, 1046.5, 880.0, 1046.5, 783.99, 659.25,
                 587.33, 783.99, 880.0, 1174.66, 1046.5, 880.0, 783.99, 987.77],
        bass: [261.63, 329.63, 293.66, 392.0],
        play: (step, cfg) => {
          const freq = cfg.melody[step % cfg.melody.length];
          this.playTone(freq, 0.17, 'sine', 0.028, 0);
          this.playTone(freq * 2, 0.10, 'sine', 0.008, 0.02);
          if (step % 2 === 0) {
            const b = cfg.bass[Math.floor(step / 4) % cfg.bass.length];
            this.playTone(b, 0.18, 'triangle', 0.016, 0);
          }
        }
      }
    };

    const cfg = configs[this.theme] || configs.cozy;
    const tick = () => {
      if (!this.enabled || !this.bgmPlaying) return;
      cfg.play(this.bgmStep, cfg);
      this.bgmStep++;
    };
    tick();
    this.bgmTimer = setInterval(tick, cfg.interval);
  }

  stopBgm() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  pet() {
    this.vibrate(16);
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;

    if (this.theme === 'dynamic') {
      this.playTone(587.33, 0.11, 'triangle', 0.08, 0);
      this.playTone(880.0, 0.16, 'triangle', 0.08, 0.07);
      this.playTone(1174.66, 0.2, 'sine', 0.05, 0.13);
      return;
    }
    if (this.theme === 'lively') {
      this.playTone(659.25, 0.09, 'sine', 0.08, 0);
      this.playTone(987.77, 0.09, 'sine', 0.08, 0.06);
      this.playTone(1318.5, 0.15, 'triangle', 0.07, 0.12);
      return;
    }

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

  soupBubble() {
    this.vibrate(12);
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const base = this.theme === 'lively' ? 420 : (this.theme === 'dynamic' ? 370 : 320);
    const wave = this.theme === 'dynamic' ? 'triangle' : 'sine';
    [0, 0.07, 0.15].forEach((d, idx) => {
      const f = base + idx * 95 + Math.random() * 55;
      this.playTone(f, 0.08, wave, 0.048, d);
    });
  }

  pop() {
    if (this.theme === 'dynamic') {
      this.playTone(620, 0.07, 'triangle', 0.06, 0);
    } else if (this.theme === 'lively') {
      this.playTone(720, 0.06, 'sine', 0.06, 0);
      this.playTone(960, 0.06, 'sine', 0.04, 0.03);
    } else {
      this.playTone(540, 0.08, 'sine', 0.055, 0);
    }
  }

  chime() {
    this.vibrate([15, 30, 20]);
    if (this.theme === 'dynamic') {
      this.playTone(440, 0.14, 'triangle', 0.08, 0);
      this.playTone(659.25, 0.14, 'triangle', 0.08, 0.07);
      this.playTone(880, 0.22, 'triangle', 0.09, 0.14);
    } else if (this.theme === 'lively') {
      this.playTone(587.33, 0.12, 'sine', 0.08, 0);
      this.playTone(783.99, 0.12, 'sine', 0.08, 0.06);
      this.playTone(1046.5, 0.2, 'sine', 0.09, 0.12);
    } else {
      this.playTone(523.25, 0.16, 'triangle', 0.08, 0);
      this.playTone(659.25, 0.16, 'triangle', 0.08, 0.08);
      this.playTone(783.99, 0.24, 'triangle', 0.09, 0.16);
    }
  }

  found() {
    this.vibrate([20, 25, 30]);
    const shift = this.theme === 'lively' ? 1.12 : (this.theme === 'dynamic' ? 1.06 : 1);
    this.playTone(659.25 * shift, 0.12, 'sine', 0.09, 0);
    this.playTone(880.0 * shift, 0.18, 'sine', 0.09, 0.07);
    this.playTone(1046.5 * shift, 0.22, 'triangle', 0.07, 0.14);
  }

  fanfare() {
    this.vibrate([25, 40, 25, 40, 45]);
    const notes = this.theme === 'dynamic'
      ? [440, 554.37, 659.25, 880, 1108.73]
      : this.theme === 'lively'
        ? [587.33, 739.99, 880, 1174.66]
        : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, 0.24, 'triangle', 0.09, i * 0.08);
    });
  }

  miss() {
    this.playTone(260, 0.12, 'sine', 0.05, 0);
    this.playTone(220, 0.14, 'sine', 0.04, 0.07);
  }

  hint() {
    this.vibrate(15);
    this.playTone(880, 0.15, 'sine', 0.06, 0);
    this.playTone(1174.66, 0.22, 'sine', 0.06, 0.08);
  }
}

export const audio = new CozyAudio();
