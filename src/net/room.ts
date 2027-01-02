/**
 * 친구 대결 방. 서버는 경기를 계산하지 않고 "몇 번째 순간에 어떤 지시가 들어왔는지"만 정해서 돌려준다.
 * 두 화면이 같은 시드와 같은 지시로 같은 경기를 계산한다(엔진은 기기와 무관하게 같은 값을 낸다, det.ts).
 * Node와 Cloudflare 어느 쪽에서도 돌도록 소켓이나 타이머를 직접 쓰지 않는다.
 */
import { CLUBS } from '../engine/clubs.ts';
import type { Tactic } from '../engine/tactics.ts';
import type { One, Tone } from '../engine/talk.ts';
import type { Mode } from '../engine/scout.ts';
export type Cmd = { k: 'tac'; tac: Tactic; note?: string } | { k: 'swap'; a: number; b: number } | { k: 'sub'; o: number; /** 0이면 기다리던 교체를 거둔다 */ i: number } | { k: 'talk'; tone: Tone; v: number } | { k: 'one'; id: number; kind: One };
/** 준비 화면에서 정한 선발 11명(자리 순서)과 전술. 둘 다 준비하기 전에는 상대에게 보내지 않는다 */
export interface Plan { xi: number[]; tac: Tactic }
export interface Frame { to: number; c: [0 | 1, Cmd][] }
export interface Seat { name: string; on: boolean; ready: boolean; /** 전술 화면을 보고 있나 */ tac: boolean }
/** 드래프트 설정: 뽑을 인원, 한 번 고르는 시간(초), 선수 범위 */
export interface DraftCfg { size: number; sec: number; pool: Pool }
export type Pool = 'mix' | 'star' | 'young' | 'old';
export const SIZES = [14, 16, 18], SECS = [15, 30, 60], POOLS: Pool[] = ['mix', 'star', 'young', 'old'];
/** 드래프트 상황. picks는 라운드 순서대로 뽑은 선수 번호이고 0은 시간이 지나 자동으로 정한다는 뜻이다(누가 뽑힐지는 두 화면이 똑같이 계산한다). swap은 끝난 뒤 홈과 원정을 바꿨는지 */
export interface Draft extends DraftCfg { seed: number; picks: [number[], number[]]; swap: boolean; /** 이번 라운드에 골랐나 */ done: [boolean, boolean]; /** 이번 라운드에 내가 고른 선수 */ mine: number | null; /** 남은 시간(초) */ left: number }
export interface State { k: 'state'; you: 0 | 1; /** [홈, 원정] 구단 */ teams: [string, string]; host: 0 | 1; seats: (Seat | null)[]; phase: 'lobby' | 'draft' | 'play' | 'over'; draft: Draft | null; seed: number; mode: Mode; speed: number; pause: null | { by: 0 | 1 | null; left: number }; pausesLeft: [number, number]; to: number; /** 다시 들어온 사람만 받는다 */ log?: Frame[]; plans?: [Plan, Plan] }
export type ToServer = { k: 'pong' } | { k: 'join'; token: string; name: string; team?: 0 | 1; teams?: [string, string] } | { k: 'team'; id: string } | { k: 'at'; tac: boolean } | { k: 'ready'; on: boolean; plan?: Plan } | { k: 'set'; mode?: Mode; speed?: number; flip?: boolean; /** 드래프트로 겨루기. null이면 실제 팀으로 돌아간다. 다시 보내면 처음부터 뽑는다 */ draft?: DraftCfg | null } | { k: 'pick'; id: number; r: number } | { k: 'cmd'; c: Cmd } | { k: 'pause' } | { k: 'resume' } | { k: 'skip'; to: number; x: number } | { k: 'half' } | { k: 'over' } | { k: 'again' } | { k: 'sum'; at: number; h: number };
export type ToClient = State | ({ k: 'f' } & Frame) | { k: 'err'; text: string } | { k: 'split' } | { k: 'ping' };

const known = (v: unknown) => CLUBS.some((c) => c.id === v);
/** 하프타임과 경기 끝 신호를 받아 주는 가장 이른 칸. 멈춘 동안 경기 시계가 빨리 가서 전반은 8천~1만 1천 칸, 경기는 1만 7천~2만 1천 칸이다 */
export const HALF_MIN = 6000, OVER_MIN = 12000;
const TPS = 5, MAX = 40000, SPEEDS = [1, 2, 3, 6], MODES: Mode[] = ['full', 'wide', 'main', 'key'];
export const PAUSES = 3, PAUSE_SEC = 60, HALF_SEC = 60;
/** 시간이 다 됐을 때 늦게 도착하는 지명을 기다려 주는 시간(밀리초) */
const LATE = 900;
/** 살아 있는지 묻는 간격, 대답이 없으면 나간 것으로 보는 시간, 창을 닫았다 새로 들어온 사람에게 빈자리를 내주는 시간(밀리초) */
const PING = 3000, GONE = 10000, FREE = 8000;
interface Player { /** 마지막 대답을 받은 때. 한 번도 없으면 0 */ seen: number; /** 끊긴 때 */ off: number; token: string; name: string; ready: boolean; id: number | null; plan: Plan | null; tac: boolean }

export class Room {
  seats: (Player | null)[] = [null, null]; teams: [string, string] = ['ars', 'liv']; host: 0 | 1 = 0; phase: State['phase'] = 'lobby'; mode: Mode = 'wide'; speed = 2; seed: number;
  /** 방을 만든 사람이 두 팀을 정했나 */
  private made = false;
  private tick = 0; private sent = 0; private at = 0; private log: Frame[] = []; private skip: { to: number; x: number } | null = null; private halfDone = false;
  private pause: { by: 0 | 1 | null; until: number } | null = null; private left: [number, number] = [PAUSES, PAUSES]; private sums = new Map<number, number>();
  private draft: (DraftCfg & { seed: number; picks: [number[], number[]]; swap: boolean }) | null = null; private pend: [number | null, number | null] = [null, null]; private due = 0;
  private send: (id: number, m: ToClient) => void; private rand: () => number; private drop: (id: number) => void; private asked = 0;
  constructor(send: (id: number, m: ToClient) => void, rand: () => number, drop: (id: number) => void = () => {}) { this.send = send; this.rand = rand; this.drop = drop; this.seed = this.roll(); }
  /** 시드는 대기실에서 미리 정한다. 선수 컨디션이 여기서 나온다 */
  private roll() { return Math.floor(this.rand() * 2 ** 31) || 1; }

  private seat(id: number) { return this.seats.findIndex((s) => s?.id === id); }
  get live() { return this.phase === 'play' || this.phase === 'draft'; }
  /** 드래프트로 하기로 했는데 아직 다 뽑지 않았나 */
  private get undrafted() { return !!this.draft && this.draft.picks[0].length < this.draft.size; }
  get empty() { return !this.seats.some((s) => s?.id != null); }
  private all(m: ToClient) { for (const s of this.seats) if (s?.id != null) this.send(s.id, m); }
  private state(now: number, full = -1) {
    this.seats.forEach((s, i) => { if (s?.id != null) this.send(s.id, { k: 'state', you: i as 0 | 1, teams: [...this.teams], host: this.host, seats: this.seats.map((q) => q && { name: q.name, on: q.id != null, ready: q.ready, tac: q.tac }), phase: this.phase, draft: this.draft && { ...this.draft, picks: [[...this.draft.picks[0]], [...this.draft.picks[1]]], done: [this.pend[0] != null, this.pend[1] != null], mine: this.pend[i], left: Math.max(0, (this.due - now) / 1000) }, seed: this.seed, mode: this.mode, speed: this.speed, pause: this.pause && { by: this.pause.by, left: Math.max(0, Math.ceil((this.pause.until - now) / 1000)) }, pausesLeft: [...this.left], to: this.sent, ...(this.phase === 'play' && (full === i || full === 2) ? { log: this.log, plans: this.seats.map((q) => q!.plan) as [Plan, Plan] } : {}) }); });
  }
  /** 시계를 지금까지 돌린다 */
  private run(now: number) {
    const gone = Math.max(0, now - this.at); let dt = Math.min(1000, gone) / 1000; this.at = now;
    if (this.phase === 'draft') { if (this.seats.some((s) => s?.id == null)) this.due += gone; else if (now > this.due + LATE) this.round(now); return; } // 한쪽이 끊기면 시간을 멈추고 기다린다
    if (this.phase !== 'play') return;
    if (this.pause) { if (now < this.pause.until) return; this.pause = null; for (const s of this.seats) if (s) s.ready = false; this.state(now); return; }
    if (this.seats.some((s) => s?.id == null)) return; // 한쪽이 끊기면 기다린다
    if (this.skip) { const need = (this.skip.to - this.tick) / (TPS * this.speed * this.skip.x); if (need <= dt) { this.tick = Math.max(this.tick, this.skip.to); dt -= Math.max(0, need); this.skip = null; } else { this.tick += dt * TPS * this.speed * this.skip.x; dt = 0; } }
    this.tick = Math.min(MAX, this.tick + dt * TPS * this.speed);
  }
  /** 이번 라운드를 닫고 두 묶음을 맞바꾼다 */
  private round(now: number) {
    const d = this.draft!; d.picks[0].push(this.pend[0] ?? 0); d.picks[1].push(this.pend[1] ?? 0); this.pend = [null, null]; this.due = now + d.sec * 1000 + 1200;
    if (!this.undrafted) { this.phase = 'lobby'; this.seed = this.roll(); for (const s of this.seats) if (s) { s.plan = null; s.ready = s.tac = false; } } this.state(now);
  }
  private frame(c: Frame['c']) { const f = { to: Math.max(this.sent, Math.floor(this.tick)), c }; this.sent = f.to; if (c.length) this.log.push(f); this.all({ k: 'f', ...f }); }
  /** 경기 중에는 0.15초마다 부른다 */
  poll(now: number) {
    if (now - this.asked >= PING) {
      // 와이파이가 바뀌거나 폰이 잠기면 끊겼다는 신호 없이 조용해진다. 대답이 없는 쪽은 나간 것으로 보고 경기를 멈춘다
      if (now - this.asked < PING * 2) for (const s of this.seats) if (s?.id != null && s.seen && now - s.seen > GONE) { const id = s.id; this.leave(id, now); this.drop(id); }
      this.asked = now; this.all({ k: 'ping' });
    }
    this.run(now); if (this.phase === 'play' && Math.floor(this.tick) > this.sent) this.frame([]); }

  leave(id: number, now: number) { const i = this.seat(id); if (i < 0) return; this.run(now); this.seats[i]!.id = null; this.seats[i]!.off = now; this.seats[i]!.ready = this.seats[i]!.tac = false; this.state(now); }

  receive(id: number, raw: string, now: number) {
    let m: ToServer; try { if (raw.length > 12000) return; m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    this.run(now);
    if (m.k === 'join') return this.join(id, m, now);
    const i = this.seat(id) as 0 | 1; if ((i as number) < 0) return; const me = this.seats[i]!, host = i === this.host; me.seen = me.seen && now;
    switch (m.k) {
      case 'pong': me.seen = now; return;
      case 'ready':
        me.ready = !!m.on; if (this.phase === 'lobby') { if (m.plan) me.plan = m.plan; if (!me.plan && !this.undrafted) me.ready = false; }
        if (this.seats.every((s) => s?.ready && s.id != null)) {
          if (this.phase === 'lobby' && this.undrafted) { this.phase = 'draft'; this.pend = [null, null]; this.due = now + this.draft!.sec * 1000 + 3000; for (const s of this.seats) s!.ready = s!.tac = false; return this.state(now); }
          if (this.phase === 'lobby') { Object.assign(this, { phase: 'play', tick: 0, sent: 0, log: [], skip: null, halfDone: false, pause: { by: null, until: now + HALF_SEC * 1000 }, left: [PAUSES, PAUSES], sums: new Map(), at: now }); for (const s of this.seats) s!.ready = false; return this.state(now, 2); }
          if (this.pause?.by === null) { this.pause = null; for (const s of this.seats) s!.ready = false; }
        }
        return this.state(now);
      case 'set': {
        if (!host) return;
        if (m.mode && MODES.includes(m.mode)) this.mode = m.mode; if (m.speed && SPEEDS.includes(m.speed)) this.speed = m.speed;
        if (m.draft !== undefined && (this.phase === 'lobby' || this.phase === 'draft')) {
          const q = m.draft; if (q && !(SIZES.includes(q.size) && SECS.includes(q.sec) && POOLS.includes(q.pool))) return;
          this.draft = q && { size: q.size, sec: q.sec, pool: q.pool, seed: this.roll(), picks: [[], []], swap: false }; this.pend = [null, null]; this.phase = 'lobby'; for (const s of this.seats) if (s) { s.plan = null; s.ready = s.tac = false; } return this.state(now);
        }
        if (this.phase === 'draft') return this.state(now);
        if (this.phase !== 'lobby') { this.skip = null; this.frame([]); return this.state(now); } // 경기 중에는 보기 방식과 속도만 바꾼다
        if (m.flip) { for (const s of this.seats) if (s) s.plan = null; this.seats.reverse(); this.teams.reverse(); this.host = (1 - this.host) as 0 | 1; if (this.draft && !this.undrafted) this.draft.swap = !this.draft.swap; }
        for (const s of this.seats) if (s) s.ready = false; return this.state(now);
      }
      case 'team': // 대기실에서 자기 팀을 바꾼다. 두 사람이 같은 팀을 고를 수는 없다
        if (this.phase !== 'lobby' || !known(m.id) || this.teams.includes(m.id)) return; this.teams[i] = m.id; me.plan = null; for (const s of this.seats) if (s) s.ready = false; return this.state(now);
      case 'at': if (this.phase !== 'lobby' || me.tac === !!m.tac) return; me.tac = !!m.tac; return this.state(now);
      case 'pick': { // 이번 라운드 것만, 한 번만 받는다. 둘 다 고르면 바로 다음 라운드로 간다
        if (this.phase !== 'draft' || m.r !== this.draft!.picks[0].length || this.pend[i] != null || !Number.isSafeInteger(m.id) || m.id < 0) return; this.pend[i] = m.id; if (this.pend.every((v) => v != null)) return this.round(now); return this.state(now);
      }
      case 'cmd': {
        const k = m.c?.k; if ((this.phase !== 'play' && !(this.phase === 'over' && k === 'talk')) || !['tac', 'swap', 'sub', 'talk', 'one'].includes(k)) return;
        this.skip = null; return this.frame([[i, m.c]]);
      }
      case 'pause': if (this.phase !== 'play' || this.pause || !this.left[i]) return; this.left[i]--; this.skip = null; this.pause = { by: i, until: now + PAUSE_SEC * 1000 }; this.frame([]); return this.state(now);
      case 'resume': if (this.pause?.by !== i) return; this.pause = null; return this.state(now);
      case 'half': if (this.phase !== 'play' || this.halfDone || this.tick < HALF_MIN) return; this.halfDone = true; this.skip = null; if (this.seats.every((s) => s?.ready && s.id != null)) { for (const s of this.seats) s!.ready = false; return this.state(now); } /* 둘 다 쉬는 시간이 열리기 직전에 이미 준비를 눌렀으면 바로 이어 간다 */ this.pause = { by: null, until: now + HALF_SEC * 1000 }; return this.state(now);
      case 'skip': if (!host || this.phase !== 'play' || this.pause || !(m.to > this.tick) || !(m.x > 1)) return; this.skip = { to: Math.min(MAX, Math.floor(m.to)), x: Math.min(300, m.x) }; return;
      case 'over': if (this.phase !== 'play' || this.tick < OVER_MIN) return; this.phase = 'over'; return this.state(now);
      case 'again': if (this.phase !== 'over') return; this.phase = 'lobby'; this.seed = this.roll(); for (const s of this.seats) if (s) s.ready = s.tac = false; return this.state(now);
      case 'sum': { const h = this.sums.get(m.at); if (h === undefined) { if (this.sums.size < 400) this.sums.set(m.at, m.h); } else if (h !== m.h) this.all({ k: 'split' }); return; }
    }
  }
  private join(id: number, m: Extract<ToServer, { k: 'join' }>, now: number) {
    const token = String(m.token).slice(0, 64), name = String(m.name ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12) || '감독';
    const T = m.teams, maker = Array.isArray(T) && T.length === 2 && known(T[0]) && known(T[1]) && T[0] !== T[1], want = m.team === 1 ? 1 : 0; let i = this.seats.findIndex((s) => s?.token === token);
    if (i < 0) {
      if (this.seats.every((s) => !s)) { i = want; this.host = want; if (maker) { this.teams = [T[0], T[1]]; this.made = true; } } else {
        i = this.seats.findIndex((s) => !s);
        // 방장이 카톡으로 링크를 보내는 사이 방이 비워지고 친구가 먼저 들어온 경우: 돌아온 방장에게 자리와 팀을 돌려준다
        if (i >= 0 && maker && !this.made && this.phase === 'lobby') { if (i !== want) { this.seats.reverse(); i = want; } this.teams = [T[0], T[1]]; this.host = want; this.made = true; for (const s of this.seats) if (s) { s.plan = null; s.ready = false; } }
      }
      if (i < 0 && this.phase === 'lobby') { i = this.seats.findIndex((s) => s!.id == null); } // 시작 전에 나간 사람의 자리는 내준다
      // 경기 중에 창을 닫았다가 링크로 다시 들어온 사람: 이름이 같거나 한동안 비어 있던 자리면 이어서 하게 한다
      let back = i < 0 ? this.seats.findIndex((s) => s!.id == null && (s!.name === name || now - s!.off > FREE)) : -1;
      // 창을 닫았는데 끊긴 신호가 아직 안 왔을 수 있다. 한 사람만 쓰는 이름이면 예전 창을 닫고 자리를 넘긴다
      if (i < 0 && back < 0) { const same = this.seats.filter((s) => s!.name === name); if (same.length === 1) { back = this.seats.indexOf(same[0]); const old = same[0]!.id!; this.send(old, { k: 'err', text: '다른 창에서 이어서 하고 있습니다.' }); same[0]!.id = null; this.drop(old); } }
      if (back >= 0) { Object.assign(this.seats[back]!, { token, name, id, seen: 0 }); this.at = now; return this.state(now, back); }
      if (i < 0) return this.send(id, { k: 'err', text: '이미 두 사람이 들어와 있는 방입니다.' });
      this.seats[i] = { token, name, ready: false, id, plan: null, tac: false, seen: 0, off: 0 };
    } else { this.seats[i]!.id = id; this.seats[i]!.name = name; this.seats[i]!.seen = 0; }
    this.at = now; this.state(now, i);
  }
}
