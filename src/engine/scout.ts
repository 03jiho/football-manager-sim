/**
 * 하이라이트: 지금 경기를 복제해 몰래 앞서 돌려 보고 볼 만한 장면이 언제인지 찾는다.
 * 엔진이 결정적이라 전술이 바뀌지 않는 한 실제로도 똑같이 일어난다. 지시가 들어오면 reset으로 다시 찾는다.
 */
import { DT, Side, Match } from './match.ts';
import { partying } from './party.ts';
export type Mode = 'full' | 'wide' | 'main' | 'key';
export const MODES: Record<Mode, { name: string; desc: string; need: number }> = {
  full: { name: '전체 경기', desc: '처음부터 끝까지', need: 0 }, wide: { name: '종합 하이라이트', desc: '모든 슛과 높은 곳 탈취', need: 1 },
  main: { name: '주요 장면', desc: '유효 슈팅과 좋은 기회', need: 2 }, key: { name: '핵심 장면', desc: '골, 결정적 기회, 퇴장', need: 3 },
};
/** 전반과 후반의 첫 장면으로 늘 보여 주는 길이 */
const START = Math.round(12 / DT);
/** 1배로 볼 때 한 판에 걸리는 분. 실제로 재서 정했다 */
const LONG: Record<Mode, number> = { full: 62, wide: 9.5, main: 6.5, key: 1.8 };
export const minutes = (mode: Mode, speed: number) => Math.max(1, Math.round(LONG[mode] / speed + 1.5));
export interface Clip { from: number; to: number }
export function clone(m: Match): Match {
  const c = structuredClone({ ...m }) as unknown as Match; Object.setPrototypeOf(c, Match.prototype); for (const s of c.sides) Object.setPrototypeOf(s, Side.prototype); return c;
}
export class Scout {
  private c!: Match; private seen = 0; private after: ((m: Match, tick: number) => void) | null = null; need = 1; tick = 0; clips: Clip[] = [];
  /** after: 컴퓨터 감독처럼 매 순간 뒤에 따라 도는 일. 복제본용으로 따로 만들어 넘긴다 */
  reset(m: Match, tick: number, need: number, after: ((m: Match, tick: number) => void) | null) { this.c = clone(m); this.tick = tick; this.need = need; this.after = after; this.seen = this.c.events.length; this.clips = this.clips.filter((k) => k.from <= tick && k.to > tick); if (tick < START) this.clips = [{ from: 0, to: START }]; }
  /** now 이후에 시작하는 장면을 하나 이상 찾을 때까지, 주어진 시간(ms)만큼만 앞서 돌린다 */
  run(now: number, ms: number) {
    const end = performance.now() + ms; this.clips = this.clips.filter((k) => k.to > now);
    while (!this.c.over && !(this.clips.length && this.clips[this.clips.length - 1].from > now + 150 && this.tick > this.clips[this.clips.length - 1].to)) {
      for (let i = 0; i < 40 && !this.c.over; i++) {
        this.c.step(); this.tick++; this.after?.(this.c, this.tick); // 하프타임에 시계가 되돌아가므로 장면은 일어난 순간의 번호로 적는다
        for (; this.seen < this.c.events.length; this.seen++) {
          const e = this.c.events[this.seen]; if (e.kind === 'kick') { this.clips.push({ from: this.tick, to: this.tick + START }); continue; } if ((e.w ?? 0) < this.need) continue;
          const from = Math.max(now, this.tick - Math.round((e.lead ?? 8) / DT)), g = partying(this.c), to = this.tick + Math.round((g && (e.kind === 'goal' || e.kind === 'var') ? g.dur + 4 : e.kind === 'goal' ? 16 : e.kind === 'red' || e.kind === 'penalty' || e.kind === 'var' ? 6 : 3) / DT), k = this.clips[this.clips.length - 1];
          if (k && from <= k.to + 40) k.to = Math.max(k.to, to); else this.clips.push({ from, to });
        }
      }
      if (performance.now() > end) break;
    }
  }
  get over() { return this.c.over; }
  /** 지금 장면 안이면 null, 아니면 어디까지 빨리 넘겨도 되는지 */
  skipTo(now: number): number | null { for (const k of this.clips) { if (now >= k.from && now < k.to) return null; if (k.from > now) return k.from; } return this.c.over ? this.tick : Math.max(now, this.tick - 120); }
}
