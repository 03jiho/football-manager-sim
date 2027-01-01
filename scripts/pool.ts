import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import { arrange, K, Match, Side, type Stats, type TeamData } from '../src/engine/match.ts';
import { MANAGERS, neutral, type Tactic } from '../src/engine/tactics.ts';
import { copy, manage } from '../src/engine/ai.ts';
export interface Job { a: string; b: string; ta?: Tactic; tb?: Tactic; seed: number; tag: string; /** 베스트 11로 치른다 */ xi?: boolean; k?: Partial<typeof K> }
export interface Res { tag: string; a: string; s: [Stats, Stats]; line: number[]; width: number[]; press: number[]; mark: number[]; regain: number[]; len: number[]; energy: number[]; pens: number; ms: number; blockX: number[]; pushX: number[]; left: number[] }
const K0 = { ...K };
/** 베스트 11을 화면과 똑같이 앉힌다: 감독의 기본 대형이면 적어 둔 순서 그대로 */
const seat = (d: TeamData, base: Tactic['base']) => { const l = d.xi!.map((id) => d.players.find((p) => p.id === id)!); return base === MANAGERS[d.id]().tactic.base ? l : arrange(l, base); };
export function play(j: Job, teams: TeamData[]): Res {
  Object.assign(K, K0, j.k); const T = (id: string) => teams.find((t) => t.id === id)!, t0 = performance.now();
  const sd = [j.ta, j.tb].map((t, i) => { const d = T(i ? j.b : j.a), tac = copy(t ?? MANAGERS[d.id]().tactic); return new Side(d, tac, j.xi && d.xi ? seat(d, tac.base) : undefined); }) as [Side, Side];
  const m = new Match(sd[0], sd[1], j.seed), mg = [j.ta ? null : MANAGERS[j.a](), j.tb ? null : MANAGERS[j.b]()], mem = [{ mode: 'normal' }, { mode: 'normal' }];
  for (let n = 1; !m.over; n++) { m.step(); if (n % 300 === 0) for (const t of [0, 1] as const) if (mg[t]) manage(m, t, mg[t]!, mem[t]); }
  const sum = (s: Side, f: (g: Side['segs'][0]) => number) => s.segs.reduce((a, g) => a + f(g), 0);
  const per = (f: (s: Side) => number) => sd.map(f);
  return { tag: j.tag, a: j.a, s: [sd[0].st, sd[1].st], ms: performance.now() - t0, pens: m.events.filter((e) => e.kind === 'penalty').length,
    line: per((s) => sum(s, (g) => g.line) / sum(s, (g) => g.outN)), width: per((s) => sum(s, (g) => g.width) / sum(s, (g) => g.inN)), press: per((s) => sum(s, (g) => g.press) / sum(s, (g) => g.outN)),
    mark: per((s) => sum(s, (g) => g.mark) / sum(s, (g) => g.outN)),
    regain: per((s) => sum(s, (g) => g.regains.reduce((a, r) => a + r[0], 0)) / sum(s, (g) => g.regains.length)), len: per((s) => sum(s, (g) => g.passes.reduce((a, p) => a + Math.hypot(p.tx - p.x, p.ty - p.y), 0)) / s.st.passes),
    left: per((s) => sum(s, (g) => g.passes.filter((p) => p.ty < 24).length) / s.st.passes), energy: per((s) => s.ps.slice(1).reduce((a, p) => a + p.energy, 0) / 10), pushX: per((s) => sum(s, (g) => g.inPos.slice(1).reduce((a, p) => a + p[0], 0)) / 10 / sum(s, (g) => g.inN)), blockX: per((s) => sum(s, (g) => g.outPos.slice(1).reduce((a, p) => a + p[0], 0)) / 10 / sum(s, (g) => g.outN)) };
}
export async function run(jobs: Job[], workers = 3): Promise<Res[]> {
  let next = 0; const out: Res[] = [];
  await Promise.all(Array.from({ length: Math.min(workers, jobs.length) }, () => new Promise<void>((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: 'match' });
    const give = () => { if (next < jobs.length) w.postMessage(jobs[next++]); else { void w.terminate(); ok(); } };
    w.on('message', (r) => { out.push(r); give(); }); w.on('error', no); give();
  })));
  return out;
}
if (!isMainThread && workerData === 'match') {
  const teams = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8'));
  parentPort!.on('message', (j: Job) => parentPort!.postMessage(play(j, teams)));
}
export const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
export { neutral };
