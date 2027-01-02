/** 내 지시와 결과: 지시를 내린 순간으로 경기를 나누고, 그 앞뒤의 기회를 10분당 기대 득점으로 견준다 */
import type { Ev, Shot } from '../engine/match.ts';
export interface Order { t: number; h: number; text: string; more: number; min: number; /** 10분당 기대 득점 [우리, 상대] */ was: [number, number]; now: [number, number]; goals: [number, number]; /** 우리 기회와 상대 기회가 늘었는지. 구간이 짧으면 비어 있다 */ dir: [Dir, Dir] | null; /** 이 지시로 들어온 선수들 */ inn: number[] }
export type Dir = 'up' | 'down' | 'same';
/** 이보다 짧은 구간은 우연이 너무 커서 판단하지 않는다. 경기를 10분씩 끊어 보는 분석을 따랐다 */
const LEAST = 10;
/** 평범한 슛 하나의 기대 득점(리그 평균 0.12쯤). 짧은 쪽 구간에서 슛 하나만큼도 차이가 없으면 비슷하다고 본다 */
const ONE = 0.12;
export function orders(events: Ev[], shots: Shot[], me: 0 | 1, t: number, h: number): Order[] {
  const end1 = events.find((e) => e.kind === 'half')?.t ?? 2700, run = (q: { t: number; h: number }) => (q.h === 1 ? q.t : end1 + q.t - 2700) / 60, now = run({ t, h });
  const cuts: { at: number; t: number; h: number; text: string; more: number; inn: number[] }[] = [];
  for (const e of events) if (e.team === me && (e.kind === 'tactic' || e.kind === 'sub')) { const at = run(e), last = cuts[cuts.length - 1]; if (last && at - last.at < 3) { last.more++; if (e.io) last.inn.push(e.io[1]); } else cuts.push({ at, t: e.t, h: e.h, text: e.text, more: 0, inn: e.io ? [e.io[1]] : [] }); }
  const part = (a: number, b: number) => { const l = shots.filter((s) => s.end !== 'off' && run(s) > a && run(s) <= b), k = 10 / Math.max(1, b - a), x = (w: boolean) => l.filter((s) => (s.team === me) === w); return { min: b - a, rate: [true, false].map((w) => x(w).reduce((v, s) => v + s.xg, 0) * k) as [number, number], goals: [true, false].map((w) => x(w).filter((s) => s.end === 'goal').length) as [number, number] }; };
  return cuts.map((c, i) => {
    const a = part(i ? cuts[i - 1].at : 0, c.at), b = part(c.at, cuts[i + 1]?.at ?? now), dir = (w: 0 | 1): Dir => { const d = b.rate[w] - a.rate[w]; return (Math.abs(d) * Math.min(a.min, b.min)) / 10 < ONE ? 'same' : d > 0 ? 'up' : 'down'; };
    return { t: c.t, h: c.h, text: c.text, more: c.more, inn: c.inn, min: b.min, was: a.rate, now: b.rate, goals: b.goals, dir: Math.min(a.min, b.min) < LEAST ? null : [dir(0), dir(1)] };
  });
}
