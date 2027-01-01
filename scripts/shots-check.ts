// 슛 분포 검사: 슛이 한 선수에게 몰리지 않고 포지션마다 실제와 비슷하게 나오는지. 사용: node scripts/shots-check.ts [경기수] [바꿔 볼 상수 JSON]
import { readFileSync } from 'node:fs';
import { arrange, K, Match, Side } from '../src/engine/match.ts';
import { MANAGERS, neutral } from '../src/engine/tactics.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')), N = Number(process.argv[2] ?? 60), P = Match.prototype as any, sh = P.shoot, c: Record<string, number> = {}; let all = 0, out = 0, goals = 0;
const G: Record<string, string> = { ST: '스트라이커', LW: '윙어', RW: '윙어', LM: '윙어', RM: '윙어', AM: '미드필더', CM: '미드필더', DM: '미드필더', CB: '센터백', LB: '풀백', RB: '풀백', LWB: '풀백', RWB: '풀백' };
if (process.argv[3]) Object.assign(K, JSON.parse(process.argv[3]));
P.shoot = function (p: any, h: boolean, ...a: any[]) { const g = G[p.role] ?? p.role; c[g] = (c[g] ?? 0) + 1; all++; const t = this.sides[0].ps.includes(p) ? 0 : 1, gd = Math.abs((t ? 0 : 105) - p.x) ; if (gd > 16.5 || Math.abs(p.y - 34) > 20.2) out++; return sh.call(this, p, h, ...a); };
const only = process.argv[4], L = T.length, xi = (t: any, base: any) => (base === MANAGERS[t.id]().tactic.base ? (l: any[]) => l : (l: any[]) => arrange(l, base))(t.xi.map((id: number) => t.players.find((p: any) => p.id === id)));
for (let k = 0; k < N; k++) { const plain = only ? only === 'n' : k % 4 === 0, side = (i: number) => { const t = T[i % L], tac = plain ? neutral() : MANAGERS[t.id]().tactic; return new Side(t, tac, xi(t, tac.base)); }, m = new Match(side(k), side(k + 1 + ((Math.floor(k / L) * 5) % (L - 1))), 70 + k * 13); while (!m.over) m.step(); goals += m.sides[0].st.goals + m.sides[1].st.goals; }
const R: [string, number, number][] = [['스트라이커', 18, 38], ['윙어', 18, 38], ['미드필더', 15, 36], ['센터백', 6, 18], ['풀백', 2, 14], ['박스 밖', 24, 40]]; let bad = 0;
for (const [k, lo, hi] of R) { const v = k === '박스 밖' ? (100 * out) / all : (100 * (c[k] ?? 0)) / all, ok = v >= lo && v <= hi; if (!ok) bad++; console.log(`${ok ? '통과' : '벗어남'}\t${k} 슛 비중\t${v.toFixed(1)}%\t(${lo}~${hi})`); }
console.log(`${N}경기, 경기당 슛 ${(all / N).toFixed(1)}, 골 ${(goals / N).toFixed(2)}`); process.exitCode = bad ? 1 : 0;
