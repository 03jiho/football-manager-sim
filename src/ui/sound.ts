/** 관중 소리: 걸러낸 잡음. 공격이 골문에 가까울수록 커지고 골에 터진다 */
export class Crowd {
  /** 친구가 들어오거나 준비했을 때의 짧은 두 음 */
  ding() { try { const x = new AudioContext(), t = x.currentTime; [660, 880].forEach((f, i) => { const o = x.createOscillator(), g = x.createGain(), s = t + i * 0.13; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.12, s + 0.02); g.gain.exponentialRampToValueAtTime(0.001, s + 0.35); o.connect(g).connect(x.destination); o.start(s); o.stop(s + 0.4); }); setTimeout(() => void x.close(), 900); } catch { /* 소리를 못 내는 기기 */ } }
  private g: GainNode | null = null; private ctx: AudioContext | null = null; on = false;
  toggle() {
    this.on = !this.on;
    if (this.on && !this.ctx) {
      const x = (this.ctx = new AudioContext()), b = x.createBuffer(1, x.sampleRate * 4, x.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = l * 9 * (0.8 + 0.2 * Math.sin((i / d.length) * 12.566)); }
      const s = x.createBufferSource(); s.buffer = b; s.loop = true; const f = x.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 0.5; this.g = x.createGain(); this.g.gain.value = 0; s.connect(f).connect(this.g).connect(x.destination); s.start();
    }
    if (!this.on) this.set(0); return this.on;
  }
  set(v: number, slow = 0.5) { if (this.g && this.ctx) this.g.gain.setTargetAtTime(this.on ? v : 0, this.ctx.currentTime, slow); }
}
