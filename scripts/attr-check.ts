// 선수 차이 검사: 같은 팀끼리 붙이고, 한 자리의 능력치만 낮거나 높게 바꿔서 결과가 움직이는지
// node scripts/attr-check.ts [경기 수] [이름 일부, 쉼표로] [K JSON]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import { K, Match, Side, type P } from '../src/engine/match.ts';
import { MANAGERS, groupOf } from '../src/engine/tactics.ts';
type Get = (m: Match, l: P[]) => number;
const shots: Get = (m, l) => m.shotLog.filter((s) => l.some((p) => p.d.id === s.p)).length, goals: Get = (_m, l) => l.reduce((a, p) => a + p.goals, 0);
const C: [string, string[], string[], string, Get, number][] = [
  ['공격수 결정력', ['ST', 'W'], ['finishing', 'composure'], '골', goals, 0.12],
  ['공격수 침투와 속도', ['ST', 'W'], ['offTheBall', 'pace', 'acceleration'], '슛', shots, 0.8],
  ['공격수 전체', ['ST', 'W', 'AM'], ['*'], '팀 xG', (m) => m.sides[0].st.xg, 0.3],
  ['미드필더 전체', ['MF', 'AM'], ['*'], 'xG 차', (m) => m.sides[0].st.xg - m.sides[1].st.xg, 0.3],
  ['미드필더 패스', ['MF', 'AM'], ['passing', 'vision', 'technique'], 'xG 차', (m) => m.sides[0].st.xg - m.sides[1].st.xg, 0.1],
  ['수비수 전체', ['CB', 'FB'], ['*'], '상대 xG↓', (m) => -m.sides[1].st.xg, 0.25],
  ['수비수 태클', ['CB', 'FB', 'MF'], ['tackling', 'marking', 'anticipation'], '상대 xG↓', (m) => -m.sides[1].st.xg, 0.1],
  ['골키퍼 전체', ['GK'], ['*'], '실점↓', (m) => -m.sides[1].st.goals, 0.25],
  ['체력 능력치', ['CB', 'FB', 'MF', 'AM', 'W', 'ST'], ['stamina', 'naturalFitness'], '끝날 때 체력', (m) => m.sides[0].ps.slice(1).reduce((a, p) => a + p.energy, 0) / 10, 3],
  ['한 선수(공격수 한 명)', ['ST'], ['*'], '그 선수 슛', shots, 0.5],
  ['팀 전체', ['GK', 'CB', 'FB', 'MF', 'AM', 'W', 'ST'], ['*'], '승점', (m) => { const d = m.sides[0].st.goals - m.sides[1].st.goals; return d > 0 ? 3 : d ? 0 : 1; }, 0.8],
];
const play = (i: number, d: number, seed: number) => {
  const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')), t = T[(seed * 3) % 20], t2 = structuredClone(t), [, G, A] = C[i];
  const mk = (q: typeof t) => new Side(q, MANAGERS[q.id]().tactic, q.xi.map((id: number) => q.players.find((p: { id: number }) => p.id === id)));
  const base = mk(t); base.ps.forEach((p) => { if (!G.includes(groupOf(p.role))) return; const o = t.players.find((q: { id: number }) => q.id === p.d.id).attrs; for (const k of Object.keys(o)) if (A[0] === '*' || A.includes(k)) o[k] = Math.max(1, Math.min(20, o[k] + d)); });
  const m = new Match(mk(t), mk(t2), seed * 7919 + 11); while (!m.over) m.step(); return C[i][4](m, m.sides[0].ps.filter((p) => G.includes(groupOf(p.role))));
};
if (!isMainThread && workerData?.attr) Object.assign(K, workerData.k), parentPort!.on('message', ([i, d, s]) => parentPort!.postMessage([i, d, play(i, d, s)]));
else {
  const n = Number(process.argv[2] ?? 20), only = process.argv[3]?.split(','), jobs: number[][] = [], sum = C.map(() => [0, 0]); C.forEach((c, i) => { if (!only || only.some((o) => c[0].includes(o))) for (let s = 0; s < n; s++) jobs.push([i, -3, s], [i, 3, s]); });
  await Promise.all([0, 1, 2].map(() => new Promise<void>((ok) => { const w = new Worker(new URL(import.meta.url), { workerData: { attr: 1, k: JSON.parse(process.argv[4] ?? '{}') } }), give = () => { const j = jobs.pop(); if (j) w.postMessage(j); else { void w.terminate(); ok(); } }; w.on('message', ([i, d, v]) => { sum[i][d > 0 ? 1 : 0] += v / n; give(); }); give(); })));
  let bad = 0; C.forEach(([name, , , lab, , min], i) => { const [a, b] = sum[i]; if (!a && !b) return; if (b - a < min) bad++; console.log(`${b - a >= min ? '차이 있음' : '차이 부족'}\t${name} -3 / +3\t${lab} ${a.toFixed(2)} → ${b.toFixed(2)}`); }); process.exitCode = bad ? 1 : 0;
}
