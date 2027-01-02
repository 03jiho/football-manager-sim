import { H, W, type Match, type P, type Shot } from '../engine/match.ts';
import { shortName } from '../engine/names.ts';
import { partying } from '../engine/party.ts';
import { Extras, type Pose } from './extras.ts';
import { kitsOf } from './kits.ts';
export { shortName };
const kit = (m: Match, i: number) => kitsOf(m.sides[0].data.id, m.sides[1].data.id)[i];
export interface View { shape: boolean; names: boolean; aim: number; selected: number | null; me: 0 | 1 }
export interface Snap { x: Float32Array; y: Float32Array; bx: number; by: number; bz: number }
/** 골 장면 하나. goal은 공이 들어간 칸, own은 칸마다 공을 가진 선수 */
export interface Clip { team: 0 | 1; p: number; a?: number; t: number; xg: number; goal: number; fr: Snap[]; own: (P | null)[]; ps: P[]; shot: Shot; seen: boolean }
export const snap = (m: Match): Snap => { const x = new Float32Array(22), y = new Float32Array(22); m.sides.forEach((s, t) => s.ps.forEach((p, i) => { x[t * 11 + i] = p.x; y[t * 11 + i] = p.y; })); return { x, y, bx: m.ball.x, by: m.ball.y, bz: m.ball.z }; };
const trail: [number, number, number][] = [];

const rgb = (q: string) => [1, 3, 5].map((n) => parseInt(q.slice(n, n + 2), 16)), mixTo = (q: string, base: number[], a: number) => `rgb(${rgb(q).map((v, n) => Math.round(base[n] + (v - base[n]) * a)).join()})`, blend = (q: string, a: number) => mixTo(q, [14, 20, 32], a);
/** 응원 색: 유니폼이 검거나 아주 어두우면 어두운 관중석에 묻히므로 밝힌다 */
const cheer = (q: string) => { const [r, g, b] = rgb(q), l = r * 0.3 + g * 0.59 + b * 0.11; return l > 62 ? q : '#' + [r, g, b].map((v) => Math.round(v + (214 - v) * 0.62).toString(16).padStart(2, '0')).join(''); };
export class Pitch {
  c: CanvasRenderingContext2D; k = 1; ox = 0; oy = 0; cv: HTMLCanvasElement; /** 위쪽 조작부와 아래 중계 줄이 차지하는 높이 */ top = 0; bottom = 0;
  private bg: HTMLCanvasElement | null = null; private bgKey = ''; /** 심판들: 자리와 속도 */ private ref = { x: W / 2 - 8, y: H / 2 + 8, vx: 0, vy: 0, l0: W / 4, v0: 0, l1: (W * 3) / 4, v1: 0 }; private lastT = 0; /** 응원석의 팬들: 자리, 경기장 쪽 방향, 저마다의 박자 */ private fans: [number, number, number, number, number][][] = [[], []]; private heat = [0, 0]; private flashes: [number, number, number][] = []; /** 곁 장면 */ readonly ex = new Extras(); private lastAt = 0; private slid: [number, number][] = [];
  constructor(cv: HTMLCanvasElement) { this.cv = cv; this.c = cv.getContext('2d')!; }
  private X(x: number) { return this.ox + x * this.k; } private Y(y: number) { return this.oy + y * this.k; }
  /** at은 화면에 보이는 경기 시각(초). 한 순간보다 잘게 흐르므로 심판도 선수처럼 이어서 움직인다 */
  draw(m: Match, a: Snap, b: Snap, u: number, v: View, at: number) {
    const { c, cv } = this, dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    this.k = Math.min(w / (W + 10), (h - this.top - this.bottom) / (H + 5.8)); const k = this.k; this.ox = (w - W * k) / 2; this.oy = this.top + (h - this.top - this.bottom - H * k) / 2;
    const key = [w, h, dpr, this.top, this.bottom, m.sides[0].data.id, m.sides[1].data.id].join(); if (this.bgKey !== key) { this.bgKey = key; this.stadium(w, h, dpr, [cheer(kit(m, 0)[0]), cheer(kit(m, 1)[0])]); }
    c.save(); this.shoot(m, w, h); c.drawImage(this.bg!, 0, 0, w, h); this.stir(m, [cheer(kit(m, 0)[0]), cheer(kit(m, 1)[0])]);
    const mix = (p: number, q: number) => p + (q - p) * u;
    this.ease(m, a, b, mix, at); const x0 = (i: number) => this.sx[i], y0 = (i: number) => this.sy[i], ex = this.ex; const went = at - this.lastAt; ex.step(m, x0, y0, Math.max(0, went)); this.lastAt = at;
    const r = Math.max(9, 1.36 * k), fx = new Float32Array(22), fy = new Float32Array(22); for (let i = 0; i < 22; i++) { const e = ex.at(i); fx[i] = e ? e[0] : x0(i); fy[i] = e ? e[1] : y0(i); } this.apart(m, fx, fy, partying(m) || m.over ? Math.min(4, (1.5 * r) / k) : 2.3, went);
    const px = (i: number) => fx[i], py = (i: number) => fy[i];
    if (v.shape) for (const t of [0, 1]) this.block(m, t, px, py);
    // 전술을 바꾼 직후: 선수들이 가는 곳을 보여준다
    if (v.aim > 0) { c.globalAlpha = Math.min(1, v.aim); c.strokeStyle = '#ffe08a'; c.lineWidth = 2; c.setLineDash([5, 4]); m.sides[v.me].ps.forEach((p, i) => { if (!i || p.off) return; const j = v.me * 11 + i; if (Math.hypot(p.tx - px(j), p.ty - py(j)) < 1.5) return; c.beginPath(); c.moveTo(this.X(px(j)), this.Y(py(j))); c.lineTo(this.X(p.tx), this.Y(p.ty)); c.stroke(); c.beginPath(); c.arc(this.X(p.tx), this.Y(p.ty), 1.5 * k, 0, 7); c.stroke(); }); c.setLineDash([]); c.globalAlpha = 1; }
    const has = (i: number) => (m.sides[i < 11 ? 0 : 1].ps[i % 11] === m.owner ? 1 : 0), order = [...Array(22).keys()].sort((i, j) => has(i) - has(j) || py(i) - py(j));
    this.scuffs(m, px, py, r); this.walk(m, r);
    for (const i of order) { const t = i < 11 ? 0 : 1, p = m.sides[t].ps[i % 11]; if (p.off) continue; const q = this.limb(i, ex.pose(m, i, p)), x = this.X(px(i)) + q.dx * r, y = this.Y(py(i)) - q.hop * r, col = kit(m, i % 11 ? t : t + 2); if (q.hop > 0.05) { c.fillStyle = '#00000038'; c.beginPath(); c.ellipse(x, y + q.hop * r + r * 0.5, r * 0.8, r * 0.42, 0, 0, 7); c.fill(); } this.arms(x, y, r, q, col); if (m.lying(p)) this.legs(x, y, r, col); const kk = ex.kick?.id === p.d.id ? ex.kick : null; if (kk) this.leg(x, y, r, kk.a, Math.sin(Math.min(1, (0.42 - kk.left) / 0.3) * Math.PI), col); this.player(p, x, y, r * (1 - 0.12 * this.bend[i]), col, v, p === m.owner, this.sv[i], this.sw[i]); }
    this.officials(m, mix(a.bx, b.bx), mix(a.by, b.by), px, py, r, at); this.party(m, r, px, py);
    this.names();
    // 공을 잡고 있으면 등번호를 가리지 않게 발끝, 원 가장자리에 둔다
    const gx = mix(a.bx, b.bx), gy = mix(a.by, b.by), z = mix(a.bz, b.bz), own = m.owner ? order.find((i) => m.sides[i < 11 ? 0 : 1].ps[i % 11] === m.owner) : undefined; let wx = 0, wy = 0;
    if (own !== undefined) { const dx = gx - px(own), dy = gy - py(own), d = Math.hypot(dx, dy), need = (r * 1.12) / k; if (d < need) { const q = d > 0.15 ? [dx / d, dy / d] : [own < 11 ? 1 : -1, 0]; wx = q[0] * (need - d); wy = q[1] * (need - d); } }
    this.foot[0] += (wx - this.foot[0]) * 0.35; this.foot[1] += (wy - this.foot[1]) * 0.35; const bx = gx + this.foot[0], by = gy + this.foot[1];
    trail.push([bx, by, z]); if (trail.length > 14) trail.shift();
    if (m.flight) for (let i = 1; i < trail.length; i++) { const [x0, y0, z0] = trail[i - 1], [x1, y1, z1] = trail[i]; if (Math.hypot(x1 - x0, y1 - y0) > 6) continue; c.strokeStyle = `rgba(255,255,255,${i / 22})`; c.lineWidth = i / 5; c.beginPath(); c.moveTo(this.X(x0), this.Y(y0 - z0 * 0.8)); c.lineTo(this.X(x1), this.Y(y1 - z1 * 0.8)); c.stroke(); }
    c.fillStyle = '#0005'; c.beginPath(); c.ellipse(this.X(bx + z * 0.25), this.Y(by) + 2, 0.5 * k, 0.28 * k, 0, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.strokeStyle = '#222'; c.lineWidth = 1.2; c.beginPath(); c.arc(this.X(bx), this.Y(by - z * 0.8), Math.max(3.2, 0.5 * k) * (1 + z * 0.06), 0, 7); c.fill(); c.stroke(); c.restore();
  }
  /** 골이 들어가면 중계 카메라처럼 넣은 선수에게 다가갔다가, 기쁨이 잦아들면 다시 물러난다 */
  private cam = { x: W / 2, y: H / 2, z: 1, t: 0, cx: 0, cy: 0, my: 0, w: 0, seen: -1 };
  private shoot(m: Match, w: number, h: number) {
    const q = this.cam, g = partying(m), now = performance.now(), d = Math.min(0.1, (now - q.t) / 1000); const i = g ? m.sides[g.team].ps.findIndex((p) => p.d.id === g.p) : -1, j = g ? g.team * 11 + i : -1, u = g ? (m.tickN - g.at) * 0.2 : 0;
    const on = !!g && i >= 0 && u > 0.6 && g.kind !== 'grab' && now - q.t < 400 && q.seen !== g.at && !matchMedia('(prefers-reduced-motion:reduce)').matches, x = on ? this.sx[j] : W / 2, y = on ? this.sy[j] : H / 2, k = 1 - Math.exp(-d * (on ? 1.7 : 2.2)); if (now - q.t > 400) { /* 장면을 건너뛰었거나 다시보기를 마쳤으면 전체 화면으로 돌아와 다시 확대하지 않는다 */ q.z = 1; if (g && u > 2) q.seen = g.at; } q.t = now; if (on && q.z < 1.02) { q.x = this.sx[j]; q.y = this.sy[j]; } if (on) { const f = 1 - Math.exp(-d * 3.5); q.x += (x - q.x) * f; q.y += (y - q.y) * f; } q.z += ((on ? (w < 700 ? 1.95 : 1.65) : 1) - q.z) * k; if (!on && q.z < 1.004) q.z = 1;
    const Z = q.z, my = this.top + (h - this.top - this.bottom) / 2, vw = w / 2 / Z, vh = (h - this.top - this.bottom) / 2 / Z, lim = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v))); q.w = w; q.my = my; if (Z === 1) { q.cx = w / 2; q.cy = my; return; }
    q.cx = lim(this.X(q.x), vw, w - vw); q.cy = lim(this.Y(q.y), this.top + vh, h - this.bottom - vh); const c = this.c; c.translate(w / 2, my); c.scale(Z, Z); c.translate(-q.cx, -q.cy);
  }
  /** 화면에 보이는 자리와 속도. 경기 계산은 0.2초마다 한 번이라 그대로 그리면 급히 서거나 방향을 틀 때 끊겨 보인다. 속도까지 이어 주는 용수철로 따라가게 한다 */
  private sx = new Float32Array(22); private sy = new Float32Array(22); private sv = new Float32Array(22); private sw = new Float32Array(22); private eased: Match | null = null; private easedAt = 0; private easedHalf = 0; private who: number[] = [];
  private ease(m: Match, a: Snap, b: Snap, mix: (p: number, q: number) => number, at: number) {
    const dt = at - this.easedAt, cut = this.eased !== m || this.easedHalf !== m.half || dt < 0 || dt > 1.5, n = Math.max(1, Math.ceil(dt / 0.03)), h = dt / n, w = 10; this.eased = m; this.easedAt = at; this.easedHalf = m.half;
    for (let i = 0; i < 22; i++) { const hop = Math.abs(b.x[i] - a.x[i]) + Math.abs(b.y[i] - a.y[i]) > 5, X = hop ? b.x[i] : mix(a.x[i], b.x[i]), Y = hop ? b.y[i] : mix(a.y[i], b.y[i]), vx = (b.x[i] - a.x[i]) * 5, vy = (b.y[i] - a.y[i]) * 5, id = m.sides[i < 11 ? 0 : 1].ps[i % 11].d.id, far = Math.hypot(X - this.sx[i], Y - this.sy[i]) > 9;
      if (cut || far || this.who[i] !== id) { this.sx[i] = X; this.sy[i] = Y; this.sv[i] = Math.hypot(vx, vy) > 11 ? 0 : vx; this.sw[i] = Math.hypot(vx, vy) > 11 ? 0 : vy; this.who[i] = id; continue; }
      const j = Math.hypot(vx, vy) > 11 ? 0 : 1; for (let q = 0; q < n; q++) { const e = (n - 1 - q) * h * j, tx = X - vx * e, ty = Y - vy * e; this.sv[i] += (w * w * (tx - this.sx[i]) + 2 * w * (vx * j - this.sv[i])) * h; this.sw[i] += (w * w * (ty - this.sy[i]) + 2 * w * (vy * j - this.sw[i])) * h; this.sx[i] += this.sv[i] * h; this.sy[i] += this.sw[i] * h; } }
  }
  /** 몸이 겹쳐 등번호가 가려지지 않게 보이는 자리만 살짝 벌린다. 공을 가진 선수는 그대로 둔다 */
  /** 겹친 선수를 벌린 만큼. 두 선수가 스쳐 지나갈 때 좌우가 확 뒤집히지 않게 조금씩 따라간다 */ private gapX = new Float32Array(22); private gapY = new Float32Array(22);
  private apart(m: Match, x: Float32Array, y: Float32Array, min: number, dt: number) {
    const X = x.slice(), Y = y.slice(); this.part(m, x, y, min); const k = dt < 0 || dt > 1 ? 1 : 1 - Math.exp(-dt * 7);
    for (let i = 0; i < 22; i++) { this.gapX[i] += (x[i] - X[i] - this.gapX[i]) * k; this.gapY[i] += (y[i] - Y[i] - this.gapY[i]) * k; x[i] = X[i] + this.gapX[i]; y[i] = Y[i] + this.gapY[i]; }
  }
  private part(m: Match, x: Float32Array, y: Float32Array, min: number) {
    const P = m.sides.flatMap((s) => s.ps); for (let n = 0; n < 3; n++) for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) { if (P[i].off || P[j].off) continue; let dx = x[j] - x[i], dy = y[j] - y[i]; const d = Math.hypot(dx, dy); if (d >= min) continue; if (d < 0.4) { const a = i * 2.4 + j, k = 1 - d / 0.4; dx += Math.cos(a) * 0.4 * k; dy += Math.sin(a) * 0.4 * k; }
      const l = Math.hypot(dx, dy) || 1, q = (min - d) * 0.5, a = P[i] === m.owner ? 0 : P[j] === m.owner ? 1 : 0.5; x[i] -= (dx / l) * q * a; y[i] -= (dy / l) * q * a; x[j] += (dx / l) * q * (1 - a); y[j] += (dy / l) * q * (1 - a); }
  }
  /** 팔과 자세도 한 번에 바뀌지 않고 이어진다 */
  private held: (Pose | null)[] = Array(22).fill(null); private bend = new Float32Array(22); private limbAt = new Float64Array(22);
  private foot = [0, 0];
  private limb(i: number, q: Pose): Pose {
    const now = performance.now(), k = 1 - Math.exp(-Math.min(0.1, (now - this.limbAt[i]) / 1000) * 14); this.limbAt[i] = now; this.bend[i] += ((q.low ? 1 : 0) - this.bend[i]) * k; const o = this.held[i]; if (!q.a && !o) return q;
    const turn = (f: number, t: number) => f + Math.atan2(Math.sin(t - f), Math.cos(t - f)) * k, a: [number, number] = q.a ? (o?.a ? [turn(o.a[0], q.a[0]), turn(o.a[1], q.a[1])] : q.a) : o!.a!, was = o ? o.len : -0.6, len = was + ((q.a ? q.len : -0.6) - was) * k, hop = (o?.hop ?? 0) + (q.hop - (o?.hop ?? 0)) * Math.min(1, k * 2.5), p: Pose = { a, len, hop, dx: q.dx, low: q.low };
    this.held[i] = !q.a && len < -0.5 ? null : p; return p;
  }
  private disc(x: number, y: number, r: number, fill: string, ink: string, text: string, ring = '#fff') {
    const c = this.c; c.fillStyle = '#0000004d'; c.beginPath(); c.ellipse(x + r * 0.1, y + r * 0.3, r * 1.04, r * 0.98, 0, 0, 7); c.fill();
    c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = ring; c.lineWidth = Math.max(1.2, r * 0.115); c.stroke();
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${r * 1.42}px "Barlow Condensed","IBM Plex Sans KR",sans-serif`; c.fillText(text, x, y + r * 0.09);
  }
  /** 골 다시보기: 공을 따라 확대해서 그린다. pos는 장면 안의 칸 번호 */
  private zx = W / 2; private zy = H / 2; private zk = 1;
  replay(m: Match, q: Clip, pos: number, v: View, fresh: boolean) {
    const { c, cv } = this, dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr) || !this.bg) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); this.k = Math.min(w / (W + 10), (h - this.top - this.bottom) / (H + 5.8)); const k = this.k; this.ox = (w - W * k) / 2; this.oy = this.top + (h - this.top - this.bottom - H * k) / 2;
    const i = Math.min(q.fr.length - 2, Math.floor(pos)), u = Math.min(1, pos - i), a = q.fr[i], b = q.fr[i + 1], mix = (x: number, y: number) => x + (y - x) * u, px = (j: number) => mix(a.x[j], b.x[j]), py = (j: number) => mix(a.y[j], b.y[j]), bx = mix(a.bx, b.bx), by = mix(a.by, b.by), z = mix(a.bz, b.bz);
    // 카메라: 공과 골문 사이를 부드럽게 따라간다
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, side = q.team ? -1 : 1, tx = bx + side * 6, ty = by * 0.75 + H * 0.125, tk = calm ? 1 : pos > q.goal - 12 ? 1.75 : 1.4, e = fresh ? 1 : 0.06; this.zx += (tx - this.zx) * e; this.zy += (ty - this.zy) * e; this.zk += (tk - this.zk) * (fresh ? 1 : 0.03);
    const Z = this.zk, my = this.top + (h - this.top - this.bottom) / 2, vw = w / 2 / Z, vh = (h - this.top - this.bottom) / 2 / Z, lim = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v))), cx = lim(this.X(this.zx), this.X(-9) + vw, this.X(W + 9) - vw), cy = lim(this.Y(this.zy), this.Y(-5) + vh, this.Y(H + 5) - vh);
    c.save(); c.translate(w / 2, my); c.scale(Z, Z); c.translate(-cx, -cy); if (this.bg) c.drawImage(this.bg, 0, 0, w, h);
    const r = Math.max(9, 1.36 * k) * 0.8, order = [...Array(22).keys()].sort((s, t) => py(s) - py(t)), L = Math.max(1, i - 9);
    c.lineCap = 'round'; for (let n = L; n <= i; n++) { const f = q.fr[n - 1], g = n === i ? { bx, by, bz: z } : q.fr[n]; if (Math.hypot(g.bx - f.bx, g.by - f.by) > 9) continue; c.strokeStyle = n > q.goal - 6 ? '#ffd75e' : '#ffffff'; c.globalAlpha = (0.75 * (n - L + 1)) / (i - L + 1); c.lineWidth = n > q.goal - 6 ? 3 : 1.8; c.beginPath(); c.moveTo(this.X(f.bx), this.Y(f.by - f.bz * 0.8)); c.lineTo(this.X(g.bx), this.Y(g.by - g.bz * 0.8)); c.stroke(); } c.globalAlpha = 1;
    for (const j of order) { const p = q.ps[j]; if (p.off) continue; const t = j < 11 ? 0 : 1, star = p.d.id === q.p, x = this.X(px(j)), y = this.Y(py(j)); if (star) { c.strokeStyle = '#ffd75e'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r + 3.5, 0, 7); c.stroke(); } this.player({ ...p, x: px(j), vx: (b.x[j] - a.x[j]) * 5, vy: (b.y[j] - a.y[j]) * 5, hurt: 0, cards: 0 } as P, x, y, r, kit(m, j % 11 ? t : t + 2), { ...v, selected: null, names: false }, star || p.d.id === q.a || p === q.own[i]); } this.names();
    c.fillStyle = '#0005'; c.beginPath(); c.ellipse(this.X(bx + z * 0.25), this.Y(by) + 2, 0.5 * k, 0.28 * k, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.strokeStyle = '#222'; c.lineWidth = 1.2; c.beginPath(); c.arc(this.X(bx), this.Y(by - z * 0.8), Math.max(3, 0.45 * k) * (1 + z * 0.06), 0, 7); c.fill(); c.stroke(); c.restore();
  }
  private player(p: P, x: number, y: number, r: number, col: readonly string[], v: View, ball: boolean, vx = p.vx, vy = p.vy) {
    const c = this.c, sel = v.selected === p.d.id; if (sel) { c.strokeStyle = '#ffd75e'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r + 5, 0, 7); c.stroke(); }
    // 달리는 쪽을 가리키는 촉
    const sp = Math.hypot(vx, vy); if (sp > 0.7) { const q = Math.atan2(vy, vx), len = 1.04 + 0.38 * Math.min(1, (sp - 0.7) / 1.2), at = (a: number, d: number) => [x + Math.cos(q + a) * d, y + Math.sin(q + a) * d] as const; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(...at(0, r * len)); c.lineTo(...at(0.36, r * 1.04)); c.lineTo(...at(-0.36, r * 1.04)); c.closePath(); c.fill(); }
    this.disc(x, y, r, col[0], col[1], String(p.d.no || ''));
    if (ball || sel || v.names) this.tags.push([shortName(p.d), x, y + r + 5, Math.max(11, r * 0.95)]);
    if (p.hurt) { c.fillStyle = '#fff'; c.fillRect(x - r - 5, y - r - 2, 11, 11); c.fillStyle = '#d0312d'; c.fillRect(x - r - 1, y - r - 1, 3, 9); c.fillRect(x - r - 4, y - r + 2, 9, 3); }
    if (p.cards) { c.fillStyle = '#ffd21f'; c.fillRect(x + r * 0.62, y - r - 2, 6, 9); }
  }
  /** 이름표는 선수를 다 그린 뒤 맨 위에 얹어 다른 선수에게 가리지 않게 한다 */
  private tags: [string, number, number, number][] = [];
  private names() {
    const c = this.c; c.textAlign = 'center'; c.textBaseline = 'top'; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = '#0d1420d9'; c.fillStyle = '#fff';
    for (const [n, x, y, z] of this.tags) { c.font = `700 ${z}px "IBM Plex Sans KR","Malgun Gothic",sans-serif`; c.strokeText(n, x, y); c.fillText(n, x, y); } this.tags = [];
  }
  /** 주심이 선수를 비켜 서는 속도. 한 번에 튀지 않게 조금씩 바뀐다 */ private duck = [0, 0];
  /** 심판과 부심, 벤치의 두 감독. 보기용이라 경기 계산에는 끼지 않는다 */
  private officials(m: Match, bx: number, by: number, px: (i: number) => number, py: (i: number) => number, r: number, at: number) {
    const f = this.ref, gap = at - this.lastT, dt = Math.min(6, Math.max(0, gap)), n = Math.max(1, Math.ceil(dt / 0.08)), h = dt / n; this.lastT = at;
    // 목표 쪽으로 속도를 조금씩 바꾼다. 갑자기 서거나 튀지 않는다
    const pull = (v: number, x: number, to: number, top: number) => v + (Math.max(-top, Math.min(top, (to - x) * 0.85)) - v) * Math.min(1, h * 2.4), side = (d: number) => d / Math.sqrt(1 + d * d);
    // 화면을 직접 보러 가는 판정이면 옆줄 모니터로, 선수들이 따지면 그 자리에 선다
    const look = !!m.review && (m.review.what !== 'goal' || m.review.why === 'foul') && !!m.dead && m.dead.gone > 1.2 && m.dead.wait > 2.4, fuss = m.fuss && m.dead && !m.review && (m.tickN - m.fuss.at) * 0.2 < 4 ? m.fuss : null, fin = this.ex.at(0);
    const D = m.dead && !m.review && !m.party ? m.dead : null, gx = D ? (D.team ? 0 : W) : 0, in1 = gx ? -1 : 1, post = D?.kind === 'penalty' ? [gx + in1 * 9, H / 2 - 9] : D?.kind === 'corner' ? [gx + in1 * 17, H / 2 + (by < H / 2 ? -11 : 11)] : null; // 페널티킥은 공 옆에서, 코너킥은 박스 모서리에서 지켜본다
    const tx = fin ? W / 2 : look ? W / 2 : fuss ? fuss.x : post ? post[0] : Math.max(12, Math.min(W - 12, bx - 9 * side((bx - W / 2) / 9 - 0.9))), ty = fin ? H / 2 - 18 : look ? H - 1.4 : fuss ? fuss.y : post ? post[1] : Math.max(9, Math.min(H - 9, by * 0.7 + H * 0.15 - 5 * side((by - H / 2) / 6 - 0.9)));
    // 선수와 겹치지 않게 비켜 선다
    let ox = 0, oy = 0; const room = (r / this.k) * 2.6; m.sides.forEach((s, t) => s.ps.forEach((p, i) => { if (p.off) return; const dx = f.x - px(t * 11 + i), dy = f.y - py(t * 11 + i), d = Math.hypot(dx, dy); if (d < room) { const q = ((room - d) / room) * 9; ox += d > 0.05 ? (dx / d) * q : q; oy += d > 0.05 ? (dy / d) * q : 0; } }));
    const xs = (t: number) => m.sides[t].ps.map((p, i) => (p.off ? NaN : px(t * 11 + i))).filter((v) => v === v).sort((a, b) => a - b); const L = xs(0)[1] ?? 0, R = xs(1).at(-2) ?? W; const t0 = Math.min(W / 2, L, bx), t1 = Math.max(W / 2, R, bx); for (let i = 0; i < n; i++) { f.vx = pull(f.vx, f.x, tx, look ? 8 : 6.5); f.vy = pull(f.vy, f.y, ty, look ? 8 : 6.5); f.v0 = pull(f.v0, f.l0, t0, 7.5); f.v1 = pull(f.v1, f.l1, t1, 7.5); this.duck[0] += (ox - this.duck[0]) * Math.min(1, h * 3.5); this.duck[1] += (oy - this.duck[1]) * Math.min(1, h * 3.5); f.x += (f.vx + this.duck[0]) * h; f.y += (f.vy + this.duck[1]) * h; f.l0 += f.v0 * h; f.l1 += f.v1 * h; }
    const yl = '#ffe326', k = this.k; this.disc(this.X(f.x), this.Y(f.y), r * 0.78, yl, '#111', '', '#111'); this.disc(this.X(f.l1), this.Y(-1.5), r * 0.7, yl, '#111', '', '#111'); this.disc(this.X(f.l0), this.Y(H + 1.5), r * 0.7, yl, '#111', '', '#111');
    const c = this.c; c.strokeStyle = '#111'; c.lineWidth = 2; for (const [x, y, s] of [[f.l1, -1.5, 1], [f.l0, H + 1.5, 1], [f.x, f.y, 0]] as const) { const X = this.X(x), Y = this.Y(y), q = r * 0.34; c.beginPath(); if (s) { c.moveTo(X - q * 0.5, Y + q); c.lineTo(X - q * 0.5, Y - q); c.lineTo(X + q, Y - q * 0.4); c.lineTo(X - q * 0.5, Y); } else { c.arc(X - q * 0.1, Y + q * 0.1, q * 0.6, 0, 7); c.moveTo(X, Y - q * 0.4); c.lineTo(X + q, Y - q * 0.8); } c.stroke(); }
    // 오프사이드: 그쪽 부심이 깃발을 번쩍 든다
    const o = m.events.at(-1); if (o?.kind === 'offside' && m.dead && m.t - o.t < 16) { const low = o.team === 1, X = this.X(low ? f.l0 : f.l1), Y = this.Y(low ? H + 1.5 : -1.5), q = r * 1.15, wave = Math.sin(performance.now() / 90) * q * 0.12, up = low ? -1 : 1, y1 = Y + up * r * 0.7, y2 = Y + up * (r * 0.7 + q * 1.5); c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, r * 0.16); c.beginPath(); c.moveTo(X, y1); c.lineTo(X, y2); c.stroke(); c.beginPath(); c.moveTo(X, y2); c.lineTo(X + q * 1.15, y2 + wave); c.lineTo(X + q * 1.15, y2 - up * q * 0.75 + wave); c.lineTo(X, y2 - up * q * 0.75); c.closePath(); c.fillStyle = '#ff4b2b'; c.fill(); c.strokeStyle = '#ffe326'; c.lineWidth = 1.5; c.stroke(); }
    if (m.review || this.ex.sign > 0) this.tv(this.X(f.x), this.Y(f.y), r, !!m.review, look);
    this.ex.mgr.forEach((b, t) => { const x = this.X(b.x), y = this.Y(b.y) - b.hop * r; if (b.hop) this.arms(x, y, r * 0.74, { a: [-2.1, -1.04], len: 1, hop: 0, dx: 0 }, ['#2a3245', '#fff']); this.disc(x, y, r * 0.74, '#2a3245', '#fff', 'M', kit(m, t)[0]); }); this.board(m, r);
    // 카드를 꺼내 든 순간
    const e = m.events.findLast((q) => q.kind === 'yellow' || q.kind === 'red'); if (e && m.t - e.t < (e.kind === 'red' ? 14 : 9) && !this.ex.sign && !m.review) { const X = this.X(f.x), Y = this.Y(f.y) - r * 2.5, w = Math.max(11, 1.4 * k); c.fillStyle = '#0006'; c.fillRect(X - w / 2 + 2, Y - w * 0.7 + 3, w, w * 1.4); c.fillStyle = e.kind === 'red' ? '#e3262b' : '#ffd21f'; c.fillRect(X - w / 2, Y - w * 0.7, w, w * 1.4); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.strokeRect(X - w / 2, Y - w * 0.7, w, w * 1.4); }
  }
  /** 골 세레머니: 넣은 선수를 밝히고 관중석에서 플래시가 터진다 */
  private party(m: Match, r: number, px: (i: number) => number, py: (i: number) => number) {
    const g = partying(m); if (!g) { this.flashes = []; return; } const i = m.sides[g.team].ps.findIndex((p) => p.d.id === g.p); if (i < 0) return;
    const c = this.c, x = this.X(px(g.team * 11 + i)), y = this.Y(py(g.team * 11 + i)), name = shortName(m.sides[g.team].ps[i].d), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, k = calm ? 0.5 : (performance.now() / 900) % 1;
    c.strokeStyle = '#ffd75e'; for (const q of calm ? [0.5] : [k, (k + 0.5) % 1]) { c.globalAlpha = 1 - q; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * (1.3 + q * 2.4), 0, 7); c.stroke(); } c.globalAlpha = 1;
    c.font = `700 ${Math.max(15, r * 1.35)}px "IBM Plex Sans KR","Malgun Gothic",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#0d1420'; c.fillStyle = '#ffd75e'; const up = y - r * 2.4 < this.top + 24 ? y + r * 4.2 : y - r * 1.9; c.strokeText(name, x, up); c.fillText(name, x, up);
    // 휴대전화 플래시: 넣은 팀 팬들 자리에서만 작게 반짝인다
    const L = this.fans[g.team]; if (!calm && L.length && this.flashes.length < (g.kind === 'pile' ? 60 : g.kind === 'grab' || g.kind === 'quiet' ? 8 : 30) && Math.random() < (g.kind === 'pile' ? 0.95 : 0.6)) { const q = L[Math.floor(Math.random() * L.length)]; this.flashes.push([q[0], q[1], performance.now()]); }
    this.flashes = this.flashes.filter((q) => performance.now() - q[2] < 200); c.fillStyle = '#fff'; for (const [fx, fy, t] of this.flashes) { const z = 1 - (performance.now() - t) / 200; c.globalAlpha = z * 0.9; c.beginPath(); for (let n = 0; n < 8; n++) { const a = (n * Math.PI) / 4, d = n % 2 ? 1.2 : 5.5 * (0.6 + z * 0.4); c.lineTo(fx + Math.cos(a) * d, fy + Math.sin(a) * d); } c.fill(); } c.globalAlpha = 1;
  }
  /** 팔: 소매는 유니폼 색, 끝은 손 */
  private arms(x: number, y: number, r: number, q: Pose, col: readonly string[]) {
    if (!q.a) return; const c = this.c; c.lineCap = 'round'; for (const a of q.a) { const cx = Math.cos(a), cy = Math.sin(a), x0 = x + cx * r * 0.6, y0 = y + cy * r * 0.6, d = r * (1 + q.len * 0.72), x1 = x + cx * d, y1 = y + cy * d; for (const [w, s] of [[0.58, '#fff'], [0.38, col[0]]] as const) { c.strokeStyle = s; c.lineWidth = r * w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } c.fillStyle = '#e0b48f'; c.strokeStyle = '#0d142080'; c.lineWidth = 1; c.beginPath(); c.arc(x1 + cx * r * 0.12, y1 + cy * r * 0.12, r * 0.23, 0, 7); c.fill(); c.stroke(); } c.lineCap = 'butt';
  }
  /** 다리 하나: 바지와 양말, 축구화 */
  private leg(x: number, y: number, r: number, a: number, s: number, col: readonly string[]) {
    if (s <= 0.05) return; const c = this.c, cx = Math.cos(a), cy = Math.sin(a), d = r * (1 + 0.85 * s); c.lineCap = 'round'; for (const [w, q] of [[0.56, '#fff'], [0.38, col[0]]] as const) { c.strokeStyle = q; c.lineWidth = r * w; c.beginPath(); c.moveTo(x + cx * r * 0.6, y + cy * r * 0.6); c.lineTo(x + cx * d, y + cy * d); c.stroke(); } c.fillStyle = '#16181d'; c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.ellipse(x + cx * d, y + cy * d, r * 0.34, r * 0.22, a, 0, 7); c.fill(); c.stroke(); c.lineCap = 'butt';
  }
  /** 쓰러진 선수의 두 다리 */
  private legs(x: number, y: number, r: number, col: readonly string[]) { this.leg(x, y, r, 1.25, 1, col); this.leg(x, y, r, 1.9, 0.8, col); }
  /** 무릎 슬라이딩이 잔디에 남긴 자국 */
  private scuffs(m: Match, px: (i: number) => number, py: (i: number) => number, r: number) {
    const g = partying(m); if (!g || (g.kind !== 'slide' && !(g.kind === 'pile'))) { this.slid = []; return; } const i = m.sides[g.team].ps.findIndex((p) => p.d.id === g.p), u = (m.tickN - g.at) * 0.2; if (i < 0) return; const x = px(g.team * 11 + i), y = py(g.team * 11 + i), l = this.slid.at(-1), end = g.team ? 105 - x : x;
    if (g.kind === 'slide' && end > W - 21 && u > 1 && (!l || Math.hypot(l[0] - x, l[1] - y) > 0.3)) this.slid.push([x, y]); if (this.slid.length < 2) return; const c = this.c; c.lineCap = 'round'; c.lineJoin = 'round'; for (const o of [-0.38, 0.38]) { c.strokeStyle = '#2f6236'; c.lineWidth = r * 0.34; c.beginPath(); this.slid.forEach(([a, b], n) => (n ? c.lineTo : c.moveTo).call(c, this.X(a + o * 0.7), this.Y(b + o))); c.stroke(); } c.lineCap = 'butt';
  }
  /** 걸어 나가는 선수와 의료진 */
  private walk(m: Match, r: number) {
    const c = this.c, now = performance.now(); for (const t of [0, 1]) m.sides[t].wait.forEach((q, k) => { // 옆줄에서 몸을 풀며 교체를 기다리는 선수
      const d = m.sides[t].bench.find((b) => b.id === q.i); if (!d) return; const col = kit(m, d.sub === 'Goalkeeper' ? t + 2 : t), s = this.ex.still ? 0 : Math.sin(now / 130 + k * 2), x = this.X(W / 2 + (t ? 1 : -1) * (3.3 + k * 1.7)), y = this.Y(H + 1.5) - Math.abs(s) * r * 0.22; this.arms(x, y, r * 0.94, { a: [-0.2 + s * 0.35, Math.PI + 0.2 + s * 0.35], len: 0.6, hop: 0, dx: 0 }, col); this.disc(x, y, r * 0.94, col[0], col[1], String(d.no || '')); });
    for (const w of this.ex.walkers) { const x = this.X(w.x), y = this.Y(w.y); if (w.kind === 'medic') { this.disc(x, y, r * 0.74, '#f4f1e8', '#c8282b', '', '#c8282b'); c.fillStyle = '#c8282b'; const q = r * 0.4; c.fillRect(x - q, y - q * 0.32, q * 2, q * 0.64); c.fillRect(x - q * 0.32, y - q, q * 0.64, q * 2); continue; }
      const col = kit(m, w.gk ? w.team + 2 : w.team); c.globalAlpha = w.kind === 'red' ? 0.9 : 1; if (w.kind !== 'hurt') this.arms(x, y, r * 0.94, { a: w.kind === 'red' ? [2.15, 0.99] : w.kind === 'out' ? [-1.57 - 0.16 - Math.abs(Math.sin(now / 150)) * 0.42, -1.57 + 0.16 + Math.abs(Math.sin(now / 150)) * 0.42] : [-0.2 + Math.sin(now / 110) * 0.35, Math.PI + 0.2 + Math.sin(now / 110) * 0.35], len: w.kind === 'out' ? 0.85 : 0.6, hop: 0, dx: 0 }, col); this.disc(x, y, r * 0.94, col[0], col[1], w.no); if (w.kind === 'red') { c.fillStyle = '#e3262b'; c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.fillRect(x + r * 0.62, y - r * 1.35, r * 0.62, r * 0.86); c.strokeRect(x + r * 0.62, y - r * 1.35, r * 0.62, r * 0.86); } c.globalAlpha = 1; }
  }
  /** 대기심의 교체 판: 빨강이 나가고 초록이 들어온다 */
  private board(m: Match, r: number) {
    const b = this.ex.board[0]; if (!b) { const e = this.ex.plus; if (e.left > 0 && e.n) { const c = this.c, w = r * 1.7, h = r * 1.9, x = this.X(W / 2), y = this.Y(H) - h - r * 0.7; c.fillStyle = '#0b101b'; c.strokeStyle = '#f2b93b'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(x - w - 4, y - 4, w * 2 + 8, h + 8, 5); c.fill(); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${r * 1.9}px "Barlow Condensed","IBM Plex Sans KR",sans-serif`; c.fillStyle = '#ffd257'; c.fillText(`+${e.n}`, x, y + h / 2 + r * 0.08); } return; } const c = this.c, w = r * 1.75, h = r * 1.75, x = this.X(W / 2), y = this.Y(H) - h - r * 0.7; c.fillStyle = '#0b101b'; c.strokeStyle = kit(m, b.team)[0]; c.lineWidth = 2.5; c.beginPath(); c.roundRect(x - w - 4, y - 4, w * 2 + 8, h + 8, 5); c.fill(); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${r * 1.65}px "Barlow Condensed","IBM Plex Sans KR",sans-serif`; c.fillStyle = '#ff5b52'; c.fillText(b.out, x - w / 2, y + h / 2 + r * 0.08); c.fillStyle = '#4be07c'; c.fillText(b.in, x + w / 2, y + h / 2 + r * 0.08); c.fillStyle = '#ffffff30'; c.fillRect(x - 0.5, y, 1, h);
  }
  /** VAR: 옆줄 모니터, 이어폰에 댄 손, 판정이 나면 두 손으로 그리는 네모 */
  private tv(x: number, y: number, r: number, wait: boolean, look: boolean) {
    const c = this.c, k = r * 0.78; if (look) { const X = this.X(W / 2), Y = this.Y(H + 1.7); c.fillStyle = '#10151f'; c.strokeStyle = '#dfe6f2'; c.lineWidth = 1.6; c.beginPath(); c.roundRect(X - r * 1.15, Y - r * 0.6, r * 2.3, r * 1.35, 3); c.fill(); c.stroke(); c.fillStyle = '#4f9d5a'; c.fillRect(X - r * 0.92, Y - r * 0.38, r * 1.84, r * 0.9); c.strokeStyle = '#ffffffa0'; c.lineWidth = 1; c.beginPath(); c.moveTo(X, Y - r * 0.38); c.lineTo(X, Y + r * 0.52); c.stroke(); }
    if (wait) this.arms(x, y, k, { a: [-0.55, -0.55], len: 0.4, hop: 0, dx: 0 }, ['#ffe326', '#111']); else { this.arms(x, y, k, { a: [-2.2, -0.94], len: 1.1, hop: 0, dx: 0 }, ['#ffe326', '#111']); c.strokeStyle = '#0d1420'; for (const [lw, s] of [[5, '#0d1420'], [2.4, '#ffffff']] as const) { c.lineWidth = lw; c.strokeStyle = s; c.strokeRect(x - r * 1.35, y - r * 3.3, r * 2.7, r * 1.7); } }
  }
  /** 수비 블록과 최종 수비선 */
  private block(m: Match, t: number, px: (i: number) => number, py: (i: number) => number) {
    if (m.poss === t) return; const c = this.c, pts = m.sides[t].ps.map((p, i) => [px(t * 11 + i), py(t * 11 + i), i, p.off] as const).filter((q) => q[2] && !q[3]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o: readonly number[], a: readonly number[], b: readonly number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const half = (q: typeof pts) => { const s: (typeof pts)[0][] = []; for (const p of q) { while (s.length > 1 && cr(s[s.length - 2] as unknown as number[], s[s.length - 1] as unknown as number[], p as unknown as number[]) <= 0) s.pop(); s.push(p); } s.pop(); return s; };
    const hull = [...half(pts), ...half([...pts].reverse())], col = kit(m, t)[0];
    c.beginPath(); hull.forEach((q, i) => (i ? c.lineTo : c.moveTo).call(c, this.X(q[0]), this.Y(q[1]))); c.closePath(); c.fillStyle = col + '33'; c.strokeStyle = col; c.lineWidth = 1.5; c.fill(); c.stroke();
    const back = t ? pts[pts.length - 1][0] : pts[0][0]; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(this.X(back), this.Y(0)); c.lineTo(this.X(back), this.Y(H)); c.stroke(); c.setLineDash([]);
  }
  /** 한 사람: 어깨는 경기장 쪽을 보고 앉고, 머리는 그 위에 얹는다. side는 양옆 관중석 */
  private fan(c: CanvasRenderingContext2D, x: number, y: number, side: boolean, shirt: string, head: string) {
    c.fillStyle = shirt; c.beginPath(); c.ellipse(x, y, side ? 2.9 : 3.7, side ? 3.7 : 2.9, 0, 0, 7); c.fill(); c.fillStyle = head; c.beginPath(); c.arc(x, y, 1.75, 0, 7); c.fill();
  }
  /** 관중의 반응: 골이 나면 넣은 팀 팬들이 뛰고, 그 팀이 골문 앞까지 가면 술렁인다 */
  private stir(m: Match, cols: string[]) {
    const P = partying(m), g = P ? P.team : this.ex.winner, big = P?.kind === 'pile' ? 1.35 : P?.kind === 'quiet' || P?.kind === 'calm' ? 0.7 : 1, tense = m.dead?.kind === 'penalty', gd = m.sides[0].st.goals - m.sides[1].st.goals, near = m.dead ? -1 : m.poss === 0 && m.ball.x > W - 20 ? 0 : m.poss === 1 && m.ball.x < 20 ? 1 : -1, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, c = this.c, now = performance.now();
    for (const t of [0, 1]) { const lose = t ? gd : -gd, want = g === t ? big : g >= 0 ? 0 : this.ex.groan[t] > 0 ? 0.6 : tense ? 0.34 : near === t ? 0.3 : 0;
      // 크게 지면 자리를 뜨는 팬들이 생긴다
      const gone = this.heat[t] > 0.5 ? 0 : lose >= 3 && m.t > 4200 ? Math.min(0.34, (m.t - 4200) / 3000) : lose === 2 && m.t > 5000 ? Math.min(0.18, (m.t - 5000) / 2200) : 0; if (gone > 0.01) { c.fillStyle = '#121a2a'; c.beginPath(); for (const q of this.fans[t]) if (q[4] > 1 - gone) c.rect(q[0] - 4.2, q[1] - 4.2, 8.4, 8.4); c.fill(); } this.heat[t] += (want - this.heat[t]) * (want > this.heat[t] ? 0.09 : 0.03); const v = this.heat[t]; if (v < 0.02) continue;
      // 옷과 머리를 색마다 한 번에 칠한다. 앉아 있던 모습은 먼저 지운다
      const up = this.fans[t].filter((q) => q[4] <= 0.25 + v && q[4] <= 1 - gone).map(([x, y, dx, dy, q]) => { const d = calm ? 0 : Math.abs(Math.sin(now / (150 + q * 70) + q * 40)) * 3.6 * v; return [x - dx * d, y - dy * d, dx !== 0, x, y] as const; }), z = 1 + 0.12 * v, put = (col: string, f: (q: (typeof up)[number]) => void) => { c.fillStyle = col; c.beginPath(); up.forEach(f); c.fill(); };
      put('#121a2a', ([, , side, x, y]) => c.rect(x - (side ? 3.2 : 4.2), y - (side ? 4.2 : 3.2), side ? 6.4 : 8.4, side ? 8.4 : 6.4)); put(blend(cols[t], 0.46 + 0.4 * v), ([x, y, side]) => { c.moveTo(x, y); c.ellipse(x, y, (side ? 2.9 : 3.7) * z, (side ? 3.7 : 2.9) * z, 0, 0, 7); }); put(blend('#d9b08c', 0.42 + 0.4 * v), ([x, y]) => { c.moveTo(x, y); c.arc(x, y, 1.7 * z, 0, 7); }); }
  }
  /** 관중석, 잔디, 선. 크기가 바뀔 때만 한 번 그려 둔다 */
  private stadium(w: number, h: number, dpr: number, cols: string[]) {
    const b = (this.bg = document.createElement('canvas')); b.width = Math.round(w * dpr); b.height = Math.round(h * dpr); const c = b.getContext('2d')!, k = this.k; c.setTransform(dpr, 0, 0, dpr, 0, 0); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    // 관중석은 어둡고 차분하게: 경기장 불빛이 닿는 앞줄이 밝고 뒤로 갈수록 어둡다. 줄은 경기장과 나란하고, 통로와 층이 나뉜다
    const x0 = this.X(-4), y0 = this.Y(-2.8), x1 = this.X(W + 4), y1 = this.Y(H + 2.8), foot = h - this.bottom + 6, wear = ['#d8d5cd', '#59647c', '#3b465e', '#8a6f5c', '#2c364b'], skin = ['#d9b08c', '#b98a68', '#7d5a45', '#e0c0a4']; this.fans = [[], []];
    c.fillStyle = '#0d1320'; c.fillRect(0, 0, w, h); const ROW = 8.2, GAP = 9.2, TIER = 15, base = [14, 20, 32];
    for (const [side, dir] of [[1, -1], [1, 1], [0, -1], [0, 1]]) for (let r = 0; r < 60; r++) {
      const d = 22 + r * ROW + Math.floor(r / TIER) * 12, fix = side ? (dir < 0 ? x0 - d : x1 + d) : dir < 0 ? y0 - d : y1 + d; if (fix < -4 || fix > (side ? w : foot) + 4) break; const lit = [1, 0.74, 0.56, 0.46][Math.min(3, Math.floor(r / TIER))], from = side ? y0 - d : x0 - d, to = side ? y1 + d : x1 + d;
      c.fillStyle = r % TIER === TIER - 1 ? '#1a2336' : '#121a2a'; if (side) c.fillRect(fix - 4.1, Math.max(0, from), 8.2, Math.min(foot, to) - Math.max(0, from)); else c.fillRect(Math.max(0, from), fix - 4.1, Math.min(w, to) - Math.max(0, from), 8.2);
      const mid = side ? (y0 + y1) / 2 : (x0 + x1) / 2, off = r % 2 ? GAP / 2 : 0; for (let a = mid - Math.floor((mid - from) / GAP) * GAP + off; a < to; a += GAP) {
        const x = side ? fix : a, y = side ? a : fix; if (x < -4 || x > w + 4 || y < -4 || y > foot) continue; const block = Math.abs(Math.round((a - mid) / GAP)) % 26; if (block === 13) continue; const away = side && dir < 0 && a < y0 + (y1 - y0) * 0.3; if (side && dir < 0 && Math.abs(a - (y0 + (y1 - y0) * 0.3)) < 9) continue;
        const q = rnd(), jx = (rnd() - 0.5) * 2.4, jy = (rnd() - 0.5) * 2.4; if (q > 0.95) continue; const team = away ? 1 : 0, own = q < (away ? 0.78 : 0.5), shirt = own ? cols[team] : wear[Math.floor(rnd() * wear.length)], head = skin[Math.floor(rnd() * skin.length)]; this.fan(c, x + jx, y + jy, !!side, mixTo(shirt, base, (own ? 0.5 : 0.36) * lit), mixTo(head, base, 0.44 * lit)); if (own || away) this.fans[team].push([x + jx, y + jy, side ? -dir : 0, side ? 0 : -dir, rnd()]);
      }
    }
    // 광고판과 잔디 둘레
    c.fillStyle = '#0a0f1a'; c.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20); c.fillStyle = cols[0]; c.globalAlpha = 0.85; c.fillRect(x0 - 5, y0 - 5, (x1 - x0) / 2 + 5, y1 - y0 + 10); c.fillStyle = cols[1]; c.fillRect((x0 + x1) / 2, y0 - 5, (x1 - x0) / 2 + 5, y1 - y0 + 10); c.globalAlpha = 1; c.fillStyle = '#0a0f1a'; c.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
    c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip(); const n = 18, sw = (W + 1.6) / n; c.fillStyle = '#3f7d45'; c.fillRect(x0, y0, x1 - x0, y1 - y0); for (let i = 0; i < n; i += 2) { c.fillStyle = '#488a4d'; c.fillRect(this.X(-0.8 + i * sw), y0, sw * k + 0.6, y1 - y0); }
    for (let i = 0; i < 4200; i++) { c.fillStyle = rnd() < 0.5 ? '#ffffff07' : '#00000009'; c.fillRect(x0 + rnd() * (x1 - x0), y0 + rnd() * (y1 - y0), 1.5 + rnd() * 5, 1 + rnd() * 2.5); } c.restore();
    const R = (x: number, y: number, a: number, d: number) => c.strokeRect(this.X(x), this.Y(y), a * k, d * k), A = (x: number, y: number, r: number, q = 0, e = 7) => { c.beginPath(); c.arc(this.X(x), this.Y(y), r * k, q, e); c.stroke(); };
    c.strokeStyle = '#f3f7ecc4'; c.lineWidth = Math.max(1.3, 0.14 * k); R(0, 0, W, H); c.beginPath(); c.moveTo(this.X(W / 2), this.Y(0)); c.lineTo(this.X(W / 2), this.Y(H)); c.stroke(); A(W / 2, H / 2, 9.15); c.fillStyle = '#f3f7ec'; for (const x of [11, W / 2, W - 11]) { c.beginPath(); c.arc(this.X(x), this.Y(H / 2), 0.25 * k, 0, 7); c.fill(); }
    R(0, 13.84, 16.5, 40.32); R(W - 16.5, 13.84, 16.5, 40.32); R(0, 24.84, 5.5, 18.32); R(W - 5.5, 24.84, 5.5, 18.32); A(11, 34, 9.15, -0.925, 0.925); A(W - 11, 34, 9.15, Math.PI - 0.925, Math.PI + 0.925); A(0, 0, 1, 0, Math.PI / 2); A(W, 0, 1, Math.PI / 2, Math.PI); A(W, H, 1, Math.PI, Math.PI * 1.5); A(0, H, 1, -Math.PI / 2, 0);
    for (const x of [-2.1, W]) { c.fillStyle = '#ffffff2e'; c.fillRect(this.X(x), this.Y(30.34), 2.1 * k, 7.32 * k); c.strokeStyle = '#ffffff55'; c.lineWidth = 0.7; for (let y = 0; y <= 12; y++) { c.beginPath(); c.moveTo(this.X(x), this.Y(30.34 + (y * 7.32) / 12)); c.lineTo(this.X(x + 2.1), this.Y(30.34 + (y * 7.32) / 12)); c.stroke(); } for (let y = 0; y <= 4; y++) { c.beginPath(); c.moveTo(this.X(x + (y * 2.1) / 4), this.Y(30.34)); c.lineTo(this.X(x + (y * 2.1) / 4), this.Y(37.66)); c.stroke(); } c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, 0.22 * k); R(x, 30.34, 2.1, 7.32); }
    c.strokeStyle = '#ffffff70'; c.lineWidth = 1.2; c.setLineDash([5, 4]); for (const x of [W / 2 - 14, W / 2 + 3]) { c.beginPath(); c.moveTo(this.X(x), this.Y(H + 2.7)); c.lineTo(this.X(x), this.Y(H + 0.6)); c.lineTo(this.X(x + 11), this.Y(H + 0.6)); c.lineTo(this.X(x + 11), this.Y(H + 2.7)); c.stroke(); } c.setLineDash([]);
  }
  pick(m: Match, cx: number, cy: number) { const o = this.cam; if (o.z > 1) { cx = (cx - o.w / 2) / o.z + o.cx; cy = (cy - o.my) / o.z + o.cy; } let b: P | null = null, d = 26; m.sides.forEach((s) => s.ps.forEach((p) => { const q = Math.hypot(this.X(p.x) - cx, this.Y(p.y) - cy); if (!p.off && q < d) { d = q; b = p; } })); return b as P | null; }
}
