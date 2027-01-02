/**
 * 경기장 소리. 실제 경기장에서 녹음한 소리를 장면에 맞춰 겹친다(출처는 README).
 * 바닥에 깔리는 웅성거림, 응원가, 위험한 장면의 함성, 놓쳤을 때의 탄식, 골 함성, 야유로 나눈다. 파일은 소리를 켤 때만 받는다
 */
const CLIPS = ['bed', 'sing', 'goal1', 'goal2', 'ooh1', 'ooh2', 'miss', 'boo'] as const;
type Clip = (typeof CLIPS)[number];
/** 녹음마다 크기가 달라서 재어 본 값으로 맞춘다 */
const LEVEL: Record<Clip, number> = { bed: 1, sing: 0.5, goal1: 0.95, goal2: 1, ooh1: 0.8, ooh2: 0.8, miss: 1.25, boo: 0.85 };
/** 소리가 터지기 전의 앞부분(초). 장면과 어긋나지 않게 건너뛴다 */
const LEAD: Partial<Record<Clip, number>> = { goal1: 0.5, goal2: 0.45, ooh1: 0.9, ooh2: 0.35, miss: 0.6 };
export type Cry = 'ooh' | 'miss' | 'boo';
/** 소리 크기 단계. 한 단계 내리면 귀에 절반쯤으로 들린다 */
export const VOLS: [string, number][] = [['끄기', 0], ['작게', 0.14], ['보통', 0.45], ['크게', 1]];
export class Crowd {
  /** 친구가 들어오거나 준비했을 때의 짧은 두 음 */
  ding() { try { const x = new AudioContext(), t = x.currentTime; [660, 880].forEach((f, i) => { const o = x.createOscillator(), g = x.createGain(), s = t + i * 0.13; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.12, s + 0.02); g.gain.exponentialRampToValueAtTime(0.001, s + 0.35); o.connect(g).connect(x.destination); o.start(s); o.stop(s + 0.4); }); setTimeout(() => void x.close(), 900); } catch { /* 소리를 못 내는 기기 */ } }
  on = false; ready = false; /** 마지막으로 낸 소리들. 시험에서 본다 */ log: string[] = [];
  private x: AudioContext | null = null; private out: GainNode | null = null; private vol: GainNode | null = null; level = 2; private bed: GainNode | null = null; private song: GainNode | null = null; private buf = new Map<Clip, AudioBuffer>();
  private live: { k: Clip; g: GainNode; end: number }[] = []; private flip = 0; private busy = 0; private want = 0; private singAt = 0;
  /** 크기를 정한다. 0이면 끈다. 파일을 받지 못하면 false */
  async setLevel(n: number): Promise<boolean> { if (n) this.level = n; if (this.vol && n) this.vol.gain.setTargetAtTime(VOLS[n][1], this.x!.currentTime, 0.12); return n > 0 === this.on && this.ready === this.on ? true : this.toggle(n > 0); }
  /** 켜고 끈다. 파일을 받지 못하면 false */
  async toggle(v = !this.on): Promise<boolean> {
    this.on = v; if (!v) { this.out?.gain.setTargetAtTime(0, this.x!.currentTime, 0.15); setTimeout(() => { if (!this.on) void this.x?.suspend(); }, 700); return true; }
    try {
      if (!this.x) { this.x = new AudioContext(); const c = this.x.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; this.out = this.x.createGain(); this.out.gain.value = 0; this.vol = this.x.createGain(); this.vol.gain.value = VOLS[this.level][1]; this.out.connect(c).connect(this.vol).connect(this.x.destination); }
      const x = this.x; await x.resume(); if (!this.ready) { await Promise.all(CLIPS.map(async (k) => { const r = await fetch(`${import.meta.env.BASE_URL}snd/${k}.mp3`); if (!r.ok) throw new Error(k); this.buf.set(k, await x.decodeAudioData(await r.arrayBuffer())); })); this.ready = true; this.bed = this.loop('bed', 2.5); this.song = this.loop('sing', 2); }
      if (this.on) this.out!.gain.setTargetAtTime(0.9, x.currentTime, 0.5); return true;
    } catch { this.on = false; return false; }
  }
  /** 이음매가 들리지 않게 끝과 처음을 겹쳐 이어 붙인 뒤 되풀이한다 */
  private loop(k: Clip, lap: number): GainNode {
    const x = this.x!, a = this.buf.get(k)!, r = a.sampleRate, n = Math.floor(lap * r), skip = Math.floor(0.1 * r), len = a.length - n - skip * 2, b = x.createBuffer(a.numberOfChannels, len, r);
    for (let c = 0; c < a.numberOfChannels; c++) { const s = a.getChannelData(c), d = b.getChannelData(c); for (let i = 0; i < len; i++) { const q = i < n ? (i / n) * 1.5708 : 1.5708; d[i] = s[skip + i] * Math.sin(q) + (i < n ? s[skip + len + i] * Math.cos(q) : 0); } }
    const s = x.createBufferSource(), g = x.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; let to: AudioNode = g; if (k === 'sing') { const f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1900; f.connect(g); to = f; } // 노랫말이 또렷하면 어느 나라 응원인지 드러나므로 멀리서 들리는 소리로 눌러 둔다
    s.connect(to); g.connect(this.out!); s.start(0, Math.random() * b.duration); return g;
  }
  private shot(k: Clip, vol: number, fade: number, from = LEAD[k] ?? 0) {
    const x = this.x!, b = this.buf.get(k)!, t = x.currentTime, s = x.createBufferSource(), g = x.createGain(), end = b.duration - from; s.buffer = b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * LEVEL[k], t + 0.06); g.gain.setValueAtTime(vol * LEVEL[k], t + Math.max(0.07, end - fade)); g.gain.linearRampToValueAtTime(0, t + end - 0.05); s.connect(g).connect(this.out!); s.start(t, from);
    this.live = this.live.filter((q) => q.end > t); this.live.push({ k, g, end: t + end }); s.onended = () => g.disconnect(); this.log.push(k); if (this.log.length > 60) this.log.shift();
  }
  private hush(s: number) { const t = this.x!.currentTime; for (const q of this.live) { q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, s); } this.live = []; }
  private get can() { return this.on && this.ready; }
  /** 골. home은 안방 관중의 골인지, big은 역전골이나 극장골처럼 큰 골인지 */
  goal(home: boolean, big: boolean) {
    if (!this.can) return; const t = this.x!.currentTime; this.hush(0.12); this.flip ^= 1;
    if (home) { this.shot(big || this.flip ? 'goal2' : 'goal1', 1, big ? 5 : 7); if (big) this.shot('goal1', 0.55, 6); } else { this.shot('goal1', big ? 0.5 : 0.36, 8); this.shot('miss', 0.55, 2); } // 원정 골에는 구석의 원정 응원석만 환호하고 안방 관중은 탄식한다
    this.busy = t + (home ? 7 : 4); this.singAt = t + (home ? 8 : 40);
  }
  /** 함성(ooh), 탄식(miss), 야유(boo). vol은 0..1 */
  cry(k: Cry, vol: number) { if (!this.can) return; const t = this.x!.currentTime; if (t < this.busy) return; this.flip ^= 1; this.shot(k === 'ooh' ? (this.flip ? 'ooh1' : 'ooh2') : k, vol, k === 'boo' ? 4 : 3); this.busy = t + (k === 'boo' ? 3.5 : 1.6); }
  /** 휘슬. 숫자는 부는 길이(초) */
  whistle(...len: number[]) {
    if (!this.can) return; const x = this.x!; let t = x.currentTime + 0.02;
    for (const d of len) { const g = x.createGain(), am = x.createOscillator(), ad = x.createGain(), f = x.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2900; f.Q.value = 1.2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.015); g.gain.setValueAtTime(0.05, t + d - 0.04); g.gain.linearRampToValueAtTime(0, t + d); am.frequency.value = 38; ad.gain.value = 0.022; am.connect(ad).connect(g.gain); [2760, 2985].forEach((h) => { const o = x.createOscillator(); o.type = 'triangle'; o.frequency.value = h; o.connect(f); o.start(t); o.stop(t + d); }); f.connect(g).connect(this.out!); am.start(t); am.stop(t + d); t += d + 0.16; }
    this.log.push('whistle');
  }
  /** 매 화면: 공이 골문에 가까울수록 웅성거림이 커지고, 안방 팀이 몰아붙이면 응원가가 섞인다 */
  mood(near: number, home: boolean, hush = false) {
    if (!this.can) return; const t = this.x!.currentTime, v = hush ? 0.3 : 0.5 + near * (home ? 0.75 : 0.45); if (Math.abs(v - this.want) > 0.02) { this.want = v; this.bed!.gain.setTargetAtTime(v * LEVEL.bed, t, v > (this.bed!.gain.value || 0) ? 0.5 : 1.4); }
    const sing = !hush && t > this.singAt && t > this.busy && Math.sin(t / 19) + (home ? 0.35 : 0) > 0.25; this.song!.gain.setTargetAtTime(sing ? LEVEL.sing * (0.6 + near * 0.4) : 0, t, sing ? 3 : 1.2);
  }
  /** 경기가 멈추거나 창이 가려졌을 때 잠깐 줄인다 */
  dim(on: boolean) { if (this.can) this.out!.gain.setTargetAtTime(on ? 0.3 : 0.9, this.x!.currentTime, 0.3); }
  stop() { if (this.x) { this.on = false; this.hush(0.1); this.out!.gain.setTargetAtTime(0, this.x.currentTime, 0.15); const x = this.x; setTimeout(() => void x.suspend(), 700); } }
}
