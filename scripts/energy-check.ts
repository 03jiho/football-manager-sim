// 체력이 줄어드는 모습: 포지션별로 15분마다 평균 체력과 지구력별 차이. 사용: node scripts/energy-check.ts [경기수] [바꿔 볼 상수 JSON]
import { readFileSync } from 'node:fs';
import { arrange, K, Match, Side } from '../src/engine/match.ts';
import { MANAGERS } from '../src/engine/tactics.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')), N = Number(process.argv[2] ?? 20); if (process.argv[3]) Object.assign(K, JSON.parse(process.argv[3]));
const G: Record<string, string> = { GK: '골키퍼', CB: '센터백', LB: '풀백', RB: '풀백', DM: '수비형 미드필더', CM: '중앙 미드필더', AM: '공격형 미드필더', LW: '윙어', RW: '윙어', ST: '스트라이커' }, acc: Record<string, number[][]> = {}, sta: [number, number][] = [], press: [number, number][] = [], lowest: number[] = [];
for (let k = 0; k < N; k++) {
  const side = (i: number) => { const t = T[i % 20], tac = MANAGERS[t.id]().tactic, l = t.xi.map((id: number) => t.players.find((p: any) => p.id === id)); return new Side(t, tac, tac.base === MANAGERS[t.id]().tactic.base ? l : arrange(l, tac.base)); }, m = new Match(side(k), side(k + 7), 90 + k * 31), st = m.sides.map((s) => s.ps.map((p) => p.energy)); let next = 1;
  while (!m.over) { m.step(); if (m.t >= next * 900 && next < 6 && !(next === 4 && m.half === 1)) { for (const s of m.sides) for (const p of s.ps) ((acc[G[p.role] ?? p.role] ??= [])[next] ??= []).push(p.energy); next++; } }
  m.sides.forEach((s, t) => { const f = s.ps.slice(1).filter((p) => !p.off); lowest.push(Math.min(...f.map((p) => p.energy))); press.push([s.tac.out.intensity, f.reduce((a, p) => a + p.energy, 0) / f.length]); s.ps.forEach((p, i) => { ((acc[G[p.role] ?? p.role] ??= [])[6] ??= []).push(p.energy); if (i) sta.push([p.a.stamina, p.energy]); void st[t][i]; }); });
}
const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
console.log('포지션\t' + [15, 30, 45, 60, 75, 90].map((v) => v + '분').join('\t')); for (const g of Object.values(G).filter((v, i, a) => a.indexOf(v) === i)) if (acc[g]) console.log(g + '\t' + [1, 2, 3, 4, 5, 6].map((i) => avg(acc[g][i] ?? []).toFixed(0)).join('\t'));
for (const [a, b] of [[0, 11], [11, 14], [14, 17], [17, 21]]) { const l = sta.filter((q) => q[0] >= a && q[0] < b).map((q) => q[1]); console.log(`지구력 ${a}~${b}: 종료 체력 ${avg(l).toFixed(1)} (${l.length}명)`); }
for (const v of [1, 2, 3, 4, 5]) { const l = press.filter((q) => q[0] === v).map((q) => q[1]); if (l.length) console.log(`압박 강도 ${v}: 종료 평균 ${avg(l).toFixed(1)} (${l.length}팀)`); } console.log(`팀에서 가장 지친 선수 평균 ${avg(lowest).toFixed(1)}, 최저 ${Math.min(...lowest).toFixed(1)}`);
