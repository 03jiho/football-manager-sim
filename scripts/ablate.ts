// 한 전술에서 지침을 하나씩 빼(중립으로 돌려) 무엇이 힘을 내는지 본다. 사용: node scripts/ablate.ts [스타일 키] [경기수]
import { mean, neutral, run, type Job } from './pool.ts';
import { MANAGERS, STYLES, type Tactic } from '../src/engine/tactics.ts';
const key = process.argv[2] ?? 'gegen', n = Number(process.argv[3] ?? 12), N = neutral(), full = () => { if (!STYLES[key]) return MANAGERS[key]().tactic; const t = neutral(); STYLES[key].set(t); return t; };
const C: [string, Tactic][] = [['전부', full()]], F = full() as any, Z = N as any;
for (const g of ['in', 'out', 'trans']) for (const k in F[g]) if (F[g][k] !== Z[g][k]) { const t = full() as any; t[g][k] = Z[g][k]; C.push([`${g}.${k} 빼기 (${F[g][k]}→${Z[g][k]})`, t]); }
if (F.mentality !== 3) { const t = full(); t.mentality = 3; C.push(['성향 빼기', t]); }
const jobs: Job[] = C.flatMap(([tag, ta]) => Array.from({ length: n }, (_, i) => ({ a: i & 1 ? 'ars' : 'liv', b: i & 1 ? 'ars' : 'liv', ta, tb: neutral(), tag, seed: 9 + i * 331 })));
const r = await run(jobs, 4);
for (const [tag] of C) { const x = r.filter((q) => q.tag === tag), m = (f: (q: (typeof x)[0]) => number) => mean(x.map(f)).toFixed(2); console.log(`${tag.padEnd(26)}\txG ${m((q) => q.s[0].xg)}:${m((q) => q.s[1].xg)}\t슈팅 ${m((q) => q.s[0].shots)}:${m((q) => q.s[1].shots)}\t점유 ${m((q) => 100 * q.s[0].poss / (q.s[0].poss + q.s[1].poss))}\t높은탈취 ${m((q) => q.s[0].high)}:${m((q) => q.s[1].high)}\t체력 ${m((q) => q.energy[0])}`); }
