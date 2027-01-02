/**
 * 곁 장면: 교체, 퇴장, 의료진, VAR 화면, 감독, 세레머니 몸짓, 종료 뒤 모습.
 * 보기용이라 경기 계산에는 끼지 않는다. 경기 상태가 바뀐 것을 보고 화면에서만 그린다.
 */
import { exitWay, H, W, type Match, type P } from '../engine/match.ts';
import { partying } from '../engine/party.ts';

/** 팔 두 개의 방향(라디안)과 길이, 제자리에서 뛰는 높이와 흔들림(토큰 반지름 단위) */
export interface Pose { a: [number, number] | null; len: number; hop: number; dx: number; low?: boolean; /** 쓰러져 누웠다 */ flat?: boolean }
interface Walker { kind: 'red' | 'out' | 'hurt' | 'medic'; no: string; team: number; gk: boolean; x: number; y: number; path: [number, number][]; v: number; age: number; wait: number; /** 치료할 선수. 누워 있는 동안 곁에 머문다 */ care?: P }
const UP = -Math.PI / 2, IDLE: Pose = { a: null, len: 0, hop: 0, dx: 0 };
const bench = (t: number): [number, number] => [W / 2 + (t ? 8 : -8), H + 1.5];

export class Extras {
  private m: Match | null = null; private was: { p: P; id: number; off: boolean; x: number; y: number }[] = []; private seen = 0;
  walkers: Walker[] = []; get still() { return this.calm; } /** 교체 판: 빠지는 번호와 들어오는 번호 */ board: { out: string; in: string; team: number; left: number }[] = []; /** 추가시간 판: 몇 분, 남은 시간 */ plus = { n: 0, left: 0 };
  /** 감독 자리 */ mgr = [{ x: W / 2 - 8, y: H + 1.6, hop: 0 }, { x: W / 2 + 8, y: H + 1.6, hop: 0 }]; /** 화면을 보러 간 주심, 판정 뒤 네모를 그리는 시간 */ sign = 0; /** 공을 차는 순간의 발: 누가, 어느 쪽으로, 남은 시간 */ kick: { id: number; a: number; left: number } | null = null; private ball: Match['flight'] = null; private miss: { id: number; left: number } | null = null; /** 관중이 아쉬워하는 팀과 남은 시간 */ groan = [0, 0];
  /** 종료 뒤 */ private end: { x: number[]; y: number[]; at: number; win: number } | null = null; private calm = false; private now = 0;

  step(m: Match, x: (i: number) => number, y: (i: number) => number, dt: number) {
    this.now = performance.now(); this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches; const all = m.sides.flatMap((s) => s.ps), fresh = this.m !== m || dt > 4 || m.t < 2 || (m.half === 2 && m.t < 2703);
    if (fresh) { this.walkers = []; this.board = []; this.plus.left = 0; this.miss = null; this.groan = [0, 0]; this.sign = 0; this.seen = m.events.length; if (this.m !== m) this.end = null; this.m = m; }
    else {
      const ids = new Set(all.map((p) => p.d.id + (m.sides[1].ps.includes(p) ? 1e8 : 0))), old = new Set(this.was.map((q, i) => q.id + (i > 10 ? 1e8 : 0)));
      this.was.forEach((q, i) => { const t = i > 10 ? 1 : 0, key = t * 1e8, p = all[i];
        if (!ids.has(q.id + key) && !q.off) { const inn = all.slice(t * 11, t * 11 + 11).find((n) => n.held && !old.has(n.d.id + key) && !this.board.some((z) => z.team === t && z.in === String(n.d.no))), b = bench(t), [ex, ey] = exitWay({ x: q.x, y: q.y, hurt: q.p.hurt }, t); this.go(q.p.hurt === 2 ? 'hurt' : 'out', q, t, i % 11 === 0, [[ex, ey], b], q.p.hurt === 2 ? 3 : 5.4); if (inn) this.board.push({ out: String(q.p.d.no), in: String(inn.d.no), team: t, left: 7 }); }
        else if (p && p.d.id === q.id && p.off && !q.off) { const near = q.y < H / 2 ? -1.6 : H + 1.6; this.go(p.hurt === 2 ? 'hurt' : 'red', q, t, false, near < 0 ? [[q.x + (W / 2 - q.x) * 0.25, near], [W / 2, near]] : [[q.x + (W / 2 - q.x) * 0.4, near], bench(t)], p.hurt === 2 ? 2 : 2.7); } });
      for (; this.seen < m.events.length; this.seen++) { const e = m.events[this.seen];
        if (e.kind === 'injury' && m.dead && e.x !== undefined) for (const s of [-1, 1]) this.walkers.push({ kind: 'medic', no: '', team: e.team, gk: false, x: W / 2 + s * 1.4, y: H + 2, path: [[e.x + s * 1.9, e.y! + 0.6], [W / 2 + s * 1.4, H + 2.2]], v: 7.5, age: 0, wait: 4, care: m.sides[e.team].ps.find((q) => q.d.id === e.p) });
        if (e.kind === 'added') this.plus = { n: m.extra, left: 8 };
        if (e.kind === 'var' && e.rv && e.rv.on !== 'ask') this.sign = 2.6; if (e.kind === 'penalty' && e.rv?.what === 'missed') this.sign = 2.6; if (e.kind === 'red' && /판정/.test(e.text)) this.sign = 1.8;
        if ((e.kind === 'shot' || e.kind === 'post' || e.kind === 'save' || e.kind === 'block') && (e.w ?? 0) >= 2) { const s = m.shotLog.at(-1), t = s ? s.team : e.team; if (s && s.end !== 'goal' && s.xg > 0.12) { this.miss = { id: s.p, left: 2.6 }; this.groan[t] = 1.6; } } }
    }
    if (m.flight !== this.ball) { const f = m.flight; this.ball = f; if (f && !fresh && !f.shot?.head) { const p = m.sides[f.team].ps[f.from]; if (p && (f.shot || f.cross || f.len > 24)) this.kick = { id: p.d.id, a: Math.atan2(f.ty - f.y0, f.tx - f.x0), left: 0.42 }; } } if (this.kick && (this.kick.left -= dt) <= 0) this.kick = null;
    this.was = all.map((p, i) => ({ p, id: p.d.id, off: p.off, x: x(i), y: y(i) }));
    // 걷기
    for (const w of this.walkers) { w.age += dt; const [tx, ty] = w.path[0], dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy), v = w.v * dt; if (d > v) { w.x += (dx / d) * v; w.y += (dy / d) * v; } else { w.x = tx; w.y = ty; if (w.path.length > 1 && w.kind === 'medic' && (w.wait > 0 || (w.care && m.lying(w.care)))) w.wait -= dt; else w.path.shift(); } } this.walkers = this.walkers.filter((w) => w.path.length);
    this.plus.left = Math.max(0, this.plus.left - dt); this.board.forEach((b, i) => { if (!i) b.left -= dt; }); this.board = this.board.filter((b) => b.left > 0); this.sign = Math.max(0, this.sign - dt); if (this.miss && (this.miss.left -= dt) <= 0) this.miss = null; this.groan = this.groan.map((v) => Math.max(0, v - dt));
    // 감독: 공을 따라 서성이고, 골이 나면 뛰쳐나간다
    const g = partying(m), u = g ? (m.tickN - g.at) * 0.2 : 0; this.mgr.forEach((b, t) => { const home = bench(t)[0], run = g?.team === t && g.kind === 'pile' && u < 11, far = t ? 24 : W - 24, tx = run ? far : home + Math.max(-4, Math.min(4, (m.ball.x - W / 2) * 0.1)), ty = g && g.team !== t ? H + 2.4 : H + 1.6, d = tx - b.x, v = (run ? 7 : g ? 5 : 1.5) * dt; b.x += Math.max(-v, Math.min(v, d)); b.y += (ty - b.y) * Math.min(1, dt * 2); b.hop = g?.team === t && !run ? this.jump(t * 3, 0.5) : 0; });
    if (m.over && !this.end) { const a = m.sides[0].st.goals - m.sides[1].st.goals; this.end = { x: all.map((_p, i) => x(i)), y: all.map((_p, i) => y(i)), at: this.now, win: a > 0 ? 0 : a < 0 ? 1 : -1 }; this.lastEnd = this.now; this.walkers = []; this.board = []; } if (this.end) this.after(m);
  }
  private go(kind: Walker['kind'], q: { p: P; x: number; y: number }, team: number, gk: boolean, path: [number, number][], v: number) { if (kind === 'hurt') this.walkers = this.walkers.filter((w) => w.kind !== 'medic' || w.team !== team); this.walkers.push({ kind, no: String(q.p.d.no || ''), team, gk, x: q.x, y: q.y, path, v, age: 0, wait: 0 }); if (kind === 'hurt') for (const s of [-1, 1]) this.walkers.push({ kind: 'medic', no: '', team, gk: false, x: q.x + s * 2.1, y: q.y + 0.4, path: path.map(([a, b]) => [a + s * 2.1, b]), v, age: 0, wait: 0 }); }
  private jump(seed: number, h: number) { return this.calm ? 0 : Math.abs(Math.sin(this.now / 165 + seed * 1.7)) * h; }

  /** 끝난 뒤: 이긴 쪽은 모여서 뛰다가 팬들에게 가고, 진 쪽은 주저앉거나 악수하러 간다 */
  private lastEnd = 0;
  private after(m: Match) {
    const E = this.end!, u = (this.now - E.at) / 1000, dt = Math.min(0.5, (this.now - this.lastEnd) / 1000 || 0); this.lastEnd = this.now; if (u < 0.9) return;
    const cx = [0, 1].map((t) => { const L = [...Array(10).keys()].map((i) => t * 11 + i + 1).filter((i) => !m.sides[t].ps[i % 11].off); return [L.reduce((a, i) => a + E.x[i], 0) / L.length, L.reduce((a, i) => a + E.y[i], 0) / L.length]; });
    for (let i = 0; i < 22; i++) { const t = i < 11 ? 0 : 1, k = i % 11, a = k < 5 ? k * 1.257 : (k - 5) * 1.047 + 0.4, r = k < 5 ? 2.6 : 5.3; let tx = E.x[i], ty = E.y[i], v = 0;
      if (E.win === t) { v = u < 4.2 ? 7.5 : 5; if (u < 4.2) { tx = cx[t][0] + Math.cos(a) * r; ty = cx[t][1] + Math.sin(a) * r; } else { tx = t ? 5 : W - 5; ty = (t ? 16 : H / 2) + (k - 5) * 2.9; } }
      else if (E.win < 0 || k % 3) { v = u < 2.4 ? 0 : 2.4; tx = W / 2 + (t ? 1.4 : -1.4); ty = H / 2 + (k - 5) * 3; }
      const dx = tx - E.x[i], dy = ty - E.y[i], d = Math.hypot(dx, dy); if (d > 0.1) { E.x[i] += (dx / d) * Math.min(d, v * dt); E.y[i] += (dy / d) * Math.min(d, v * dt); } }
  }
  at(i: number): [number, number] | null { return this.end ? [this.end.x[i], this.end.y[i]] : null; }
  get winner() { return this.end ? this.end.win : -1; }

  pose(m: Match, i: number, p: P): Pose {
    const t = i < 11 ? 0 : 1, k = i % 11, w = this.calm ? 0 : this.now / 1000, wave = (s: number, b = 0) => Math.sin(w * s + k * 1.3 + b), up = (sp: number, len = 1): Pose => ({ a: [UP - sp + wave(9) * 0.16, UP + sp - wave(9, 1) * 0.16], len, hop: 0, dx: 0 }), mates = (sp: number, len = 1): Pose => (k % 3 === 1 ? { a: [UP + (k % 2 ? 0.35 : -0.35) + wave(10) * 0.3, k % 2 ? 2.5 : 0.65], len: len * 1.05, hop: 0, dx: 0 } : k % 3 === 2 ? { a: [UP - 0.3 - Math.abs(wave(8)) * 0.35, UP + 0.3 + Math.abs(wave(8)) * 0.35], len: len * 0.8, hop: 0, dx: 0 } : up(sp, len)), sad: Pose = { a: [2.15, 0.99], len: 0.62, hop: 0, dx: 0 };
    if (this.end) { const u = (this.now - this.end.at) / 1000; if (u < 0.9) return IDLE; if (this.end.win === t) return { ...up(0.55), hop: this.jump(k, 0.7) }; return this.end.win < 0 ? IDLE : { ...sad, low: k % 3 === 0 }; }
    if (p.held && m.tickN < p.held + 4) return m.tickN > p.held - 9 ? { a: [UP + (t ? 0.5 : -0.5), UP + (t ? 0.9 : -0.9)], len: 1, hop: 0, dx: 0 } : { a: [-0.2 + wave(8) * 0.3, Math.PI + 0.2 + wave(8) * 0.3], len: 0.6, hop: this.calm ? 0 : Math.abs(wave(8)) * 0.3, dx: 0 }; // 나오는 동료와 손을 마주치고 들어간다
    if (m.lying(p)) return { a: [0.35, 2.5], len: 0.8, hop: 0, dx: 0, low: true, flat: true };
    const g = partying(m); if (!g) {
      if (m.dead?.kind === 'corner' && t === m.dead.team && m.dead.wait < 2.6 && m.dead.wait > 0.9 && Math.hypot(p.x - m.dead.x, p.y - m.dead.y) < 4 && m.taker(m.dead) === p) return { a: [UP + 0.12, UP + 0.12], len: 1.1, hop: 0, dx: 0 }; // 차기 전에 팔을 들어 신호를 준다
      if (m.dead?.kind === 'penalty' && k === 0 && t !== m.dead.team && m.dead.wait < 4.5) return { a: [Math.PI + wave(5) * 0.3, wave(5) * 0.3], len: 1.1, hop: 0, dx: this.calm ? 0 : Math.sin(w * 4.4) * 0.9 };
      const f = m.fuss; if (f && f.team === t && k && m.dead && (m.tickN - f.at) * 0.2 < 3.8 && Math.hypot(p.x - f.x, p.y - f.y) < 4) return { a: [Math.PI + 0.35 + wave(8) * 0.25, -0.35 - wave(8, 1) * 0.25], len: 0.95, hop: 0, dx: 0 };
      if (this.miss?.id === p.d.id && m.sides[t].ps[k] === p) return { a: [UP - 0.42, UP + 0.42], len: 0.5, hop: 0, dx: 0 };
      if (p.hurt && m.dead && m.dead.kind !== 'kick' && m.t - p.hurtAt <= m.dead.gone * m.dead.k + 1 && m.dead.gone < 5) return { a: [0.9, 2.2], len: 0.7, hop: 0, dx: 0, low: true };
      return IDLE; }
    const u = (m.tickN - g.at) * 0.2; if (t !== g.team) return u < (g.kind === 'pile' ? 9 : 5) && k ? { ...sad, low: g.kind === 'pile' && k % 3 === 0 && u > 1.5 } : IDLE;
    const star = p.d.id === g.p, crew = g.who.includes(p.d.id), still = Math.hypot(p.vx, p.vy) < 2.2, dir = Math.atan2(p.vy, p.vx), hop = this.jump(k, 0.75);
    if (!k || (!star && !crew && p.d.id !== g.mate)) return u < 3.4 ? mates(0.5) : IDLE;
    if (g.kind === 'grab') return p.d.id === g.mate ? (g.got ? { a: [dir + 0.5, dir - 0.5], len: 0.8, hop: 0, dx: 0 } : IDLE) : star || crew ? (u < 4 ? { a: [UP + 0.7 + wave(11) * 0.5, UP - 0.5], len: 0.95, hop: 0, dx: 0 } : IDLE) : IDLE; // 어서 돌아가자고 손짓한다
    if (g.kind === 'pile') return { ...(star ? up(0.7) : mates(0.7)), hop: u > 5 ? hop * 0.5 : 0, low: u > 6 && star };
    if (g.kind === 'line') return still ? { a: [UP - 0.75 + Math.sin(w * 5) * 0.5, UP + 0.75 + Math.sin(w * 5) * 0.5], len: 1.05, hop: this.calm ? 0 : Math.abs(Math.sin(w * 5)) * 0.4, dx: this.calm ? 0 : Math.sin(w * 5) * 0.3 } : up(0.6);
    if (g.kind === 'huddle') { const h = m.sides[t].ps.find((q) => q.d.id === g.p) ?? p, c = Math.atan2(p.y - h.y, p.x - h.x); return star ? { ...up(0.4), hop } : { a: [c + 1.75, c - 1.75], len: 1.15, hop: u > 4 ? hop * 0.3 : 0, dx: 0 }; }
    if (g.kind === 'calm') return star || still ? { a: [0.15, UP + 0.4], len: 0.85, hop: 0, dx: 0 } : IDLE;
    if (g.kind === 'quiet') return star ? (g.gap < 0 ? sad : { a: [UP - 0.5, UP + 0.5], len: 0.75, hop: 0, dx: 0 }) : IDLE;
    if (!star) return still ? { ...mates(0.55), hop } : mates(0.75, 0.9);
    if (g.kind === 'plane') { const roll = wave(4) * 0.22; return { a: [dir + 1.57 + roll, dir - 1.57 + roll], len: 1.5, hop: 0, dx: 0 }; }
    if (g.kind === 'slide') return u > 3.2 ? { a: [UP - 1.15, UP + 1.15], len: 1.25, hop: 0, dx: 0, low: true } : up(0.9);
    if (g.kind === 'flag') return still || u > 4 ? { a: [UP - 0.4 + Math.sin(w * 7) * 0.9, UP + 0.4 + Math.sin(w * 7) * 0.9], len: 1.1, hop: hop * 0.5, dx: this.calm ? 0 : Math.sin(w * 7) * 0.3 } : up(0.6);
    if (g.kind === 'own' && still) { if (g.sign === 'cold') return { a: [0.5, Math.PI - 0.5], len: 0.35, hop: 0, dx: this.calm ? 0 : Math.sin(w * 34) * 0.09 }; if (g.sign === 'zen') return { a: [0.55, Math.PI - 0.55], len: 0.95, hop: 0, dx: 0, low: true }; if (g.sign === 'mask') return { a: [UP - 0.3, UP + 0.3], len: 0.42, hop: 0, dx: 0 }; if (g.sign === 'temple') return { a: [UP + 0.7, 2.2], len: 0.6, hop: 0, dx: 0 }; return { a: [-0.35, Math.PI + 0.35], len: 0.5, hop: 0, dx: 0 }; }
    return still ? { ...up(0.6, 1.1), hop } : up(0.85, 1.05);
  }
}
