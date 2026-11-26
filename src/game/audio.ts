class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    gainLevel: number = 0.08,
    delay: number = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  public playJump(pitchMultiplier = 1) {
    this.playTone(250 * pitchMultiplier, 540 * pitchMultiplier, 0.11, 'square', 0.06);
  }

  public playWallJump(pitchMultiplier = 1) {
    this.playTone(300 * pitchMultiplier, 620 * pitchMultiplier, 0.1, 'triangle', 0.08);
  }

  public playDash() {
    this.playTone(460, 140, 0.13, 'sawtooth', 0.06);
  }

  public playBounce() {
    this.playTone(220, 780, 0.16, 'triangle', 0.09);
  }

  public playRefresh() {
    this.playTone(587, 880, 0.09, 'sine', 0.07);
    this.playTone(880, 1175, 0.11, 'sine', 0.06, 0.05);
  }

  public playCollect() {
    this.playTone(659, 659, 0.07, 'square', 0.06);
    this.playTone(988, 988, 0.14, 'square', 0.06, 0.06);
  }

  public playCheckpoint() {
    this.playTone(523, 523, 0.08, 'triangle', 0.08);
    this.playTone(659, 659, 0.08, 'triangle', 0.08, 0.07);
    this.playTone(784, 784, 0.15, 'triangle', 0.08, 0.14);
  }

  public playCrumble() {
    this.playTone(150, 70, 0.14, 'sawtooth', 0.05);
  }

  public playDeath() {
    this.playTone(280, 90, 0.22, 'sawtooth', 0.08);
    this.playTone(190, 65, 0.25, 'square', 0.05, 0.05);
  }

  public playLevelClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.13, 'square', 0.06, idx * 0.09);
    });
  }

  public playAchievement() {
    this.playTone(587.33, 587.33, 0.08, 'triangle', 0.07, 0);
    this.playTone(880.0, 880.0, 0.09, 'triangle', 0.07, 0.07);
    this.playTone(1174.66, 1174.66, 0.16, 'triangle', 0.08, 0.14);
  }
}

export const sfx = new RetroAudioEngine();
