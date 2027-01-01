/**
 * 하이라이트: 지금 경기를 복제해 몰래 앞서 돌려 보고 볼 만한 장면이 언제인지 찾는다.
 * 엔진이 결정적이라 전술이 바뀌지 않는 한 실제로도 똑같이 일어난다. 지시가 들어오면 reset으로 다시 찾는다.
 */
import { DT, Side, Match } from './match.ts';
import { partying } from './party.ts';
export type Mode = 'full' | 'wide' | 'main' | 'key';
export const MODES: Record<Mode, { name: string; desc: string; need: number }> = {
  full: { name: '전체 경기', desc: '처음부터 끝까지', need: 0 }, wide: { name: '종합 하이라이트', desc: '모든 슛, 역습, 중요한 태클', need: 1 },
  main: { name: '주요 장면', desc: '유효 슛, 좋은 기회, 결정적인 태클', need: 2 }, key: { name: '핵심 장면', desc: '골, 골대, 결정적인 기회, 퇴장', need: 3 },
};
/** 전반과 후반의 첫 장면으로 늘 보여 주는 길이 */
const START = Math.round(12 / DT);
/** 1배로 볼 때 한 판에 걸리는 분. 실제로 재서 정했다 */
const LONG: Record<Mode, number> = { full: 62, wide: 15.3, main: 10.3, key: 4.5 };
export const minutes = (mode: Mode, speed: number) => Math.max(1, Math.round(LONG[mode] / speed + 1.7));
export interface Clip { from: number; to: number }
export function clone(m: Match): Match {
  const c = structuredClone({ ...m }) as unknown as Match; Object.setPrototypeOf(c, Match.prototype); for (const s of c.sides) Object.setPrototypeOf(s, Side.prototype); return c;
}
/** 장면을 앞으로 얼마나 길게 잡나(초): 최대, 적어도 이만큼, 이보다 짧은 공격이면 앞선 상대 공격까지. 중요한 장면일수록 길다 */
const REACH: [number, number, number][] = [[0, 0, 0], [20, 9, 9], [32, 16, 18], [48, 24, 30]];
type Spell = { team: number; dead: boolean; from: number };
export class Scout {
  /** 누가 언제부터 공을 가졌고 언제 멈췄는지. 장면의 첫머리를 찾는 데 쓴다 */
  private spells: Spell[] = [];
  private follow() { const c = this.c, l = this.spells[this.spells.length - 1], dead = !!c.dead, team = c.poss; if (!l || l.team !== team || l.dead !== dead) { this.spells.push({ team, dead, from: this.tick }); if (this.spells.length > 60) this.spells.shift(); } }
  /**
   * 장면의 첫머리(순간 번호). 결과만 보여 주지 않고 공격이 시작된 곳부터 잡는다.
   * 공을 빼앗아 만든 장면은 상대가 몰고 올라오던 때부터, 세트피스는 그것을 얻어낸 공격부터 보여 준다.
   */
  private opening(team: number, w: number): number {
    const L = this.spells, end = this.tick, [most, want, twist] = REACH[w], lim = end - Math.round(most / DT); let i = L.length - 1, from = end, open = true;
    while (i > 0 && L[i].from >= end - 1) i--; // 골이나 슛이 나온 바로 그 순간에 바뀐 것은 이 장면의 끝이다
    for (; i >= 0 && from > lim; i--) {
      const q = L[i], len = ((L[i + 1]?.from ?? end) - q.from) * DT, sofar = (end - from) * DT, flip = open && !q.dead && q.team !== team && sofar < twist; // 상대가 몰아붙이다 빼앗긴 순간이면 그 공격까지 한 장면에 담는다
      if (sofar >= want && !flip && len >= 2) break;
      if (flip && len > 18) return Math.max(lim, from - Math.round(18 / DT)); from = q.from; open = !q.dead;
    }
    return Math.max(lim, from);
  }
  private c!: Match; private seen = 0; private after: ((m: Match, tick: number) => void) | null = null; need = 1; tick = 0; clips: Clip[] = [];
  /** after: 컴퓨터 감독처럼 매 순간 뒤에 따라 도는 일. 복제본용으로 따로 만들어 넘긴다 */
  reset(m: Match, tick: number, need: number, after: ((m: Match, tick: number) => void) | null) { this.c = clone(m); this.tick = tick; this.need = need; this.after = after; this.seen = this.c.events.length; if (this.spells.length && this.spells[this.spells.length - 1].from > tick) this.spells = this.spells.filter((q) => q.from <= tick); this.clips = this.clips.filter((k) => k.from <= tick && k.to > tick); if (tick < START) this.clips = [{ from: 0, to: START }]; }
  /** now 이후에 시작하는 장면을 하나 이상 찾을 때까지, 주어진 시간(ms)만큼만 앞서 돌린다 */
  run(now: number, ms: number) {
    const end = performance.now() + ms; this.clips = this.clips.filter((k) => k.to > now);
    while (!this.c.over && !(this.clips.length && this.clips[this.clips.length - 1].from > now + 150 && this.tick > this.clips[this.clips.length - 1].to)) {
      for (let i = 0; i < 40 && !this.c.over; i++) {
        this.c.step(); this.tick++; this.follow(); this.after?.(this.c, this.tick); // 하프타임에 시계가 되돌아가므로 장면은 일어난 순간의 번호로 적는다
        for (; this.seen < this.c.events.length; this.seen++) {
          const e = this.c.events[this.seen]; if (e.kind === 'kick') { this.clips.push({ from: this.tick, to: this.tick + START }); continue; } if ((e.w ?? 0) < this.need) continue;
          const play = e.kind === 'goal' || e.kind === 'shot' || e.kind === 'save' || e.kind === 'block' || e.kind === 'post' || e.kind === 'tackle' || e.kind === 'steal' || e.kind === 'penalty' || e.kind === 'offside', from = Math.max(now, Math.min(this.tick - Math.round((e.lead ?? 8) / DT), play ? this.opening(e.team, e.w || 1) : this.tick)), g = partying(this.c), to = this.tick + Math.round((g && (e.kind === 'goal' || e.kind === 'var') ? g.dur + 4 : e.kind === 'goal' ? 16 : e.kind === 'red' || e.kind === 'penalty' || e.kind === 'var' ? 6 : 3) / DT), k = this.clips[this.clips.length - 1];
          if (k && from <= k.to + 40) k.to = Math.max(k.to, to); else this.clips.push({ from, to });
        }
      }
      if (performance.now() > end) break;
    }
  }
  get over() { return this.c.over; }
  /** 지금 장면 안이면 null, 아니면 어디까지 빨리 넘겨도 되는지 */
  skipTo(now: number): number | null { for (const k of this.clips) { if (now >= k.from && now < k.to) return null; if (k.from > now) return k.from; } return this.c.over ? this.tick : Math.max(now, this.tick - Math.round((REACH[3][0] + 2) / DT)); }
}
