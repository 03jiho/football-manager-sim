// 20개 팀을 모두 붙여 본다: 강한 팀이 더 자주 이기는지, 어느 팀이든 경기 내용이 실제 범위에 드는지. 사용: node scripts/league-check.ts [팀당 상대 수(짝수, 기본 6)] [K JSON]
import { readFileSync } from 'node:fs';
import { K } from '../src/engine/match.ts';
import { run, type Job } from './pool.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')) as { id: string; short: string; xi: number[]; players: { id: number; ca: number }[] }[], n = Number(process.argv[2] ?? 6) / 2, k = process.argv[3] ? (JSON.parse(process.argv[3]) as Partial<typeof K>) : undefined, jobs: Job[] = [];
const ca = (t: (typeof T)[0]) => t.xi.reduce((a, id) => a + t.players.find((p) => p.id === id)!.ca, 0) / 11, order = [...T].sort((a, b) => a.id.localeCompare(b.id));
for (let i = 0; i < 20; i++) for (let d = 1; d <= n; d++) { const a = order[i], b = order[(i + d * 3) % 20]; jobs.push({ a: a.id, b: b.id, xi: true, seed: 700 + i * 131 + d * 17, tag: a.id + '-' + b.id, k }); }
const R = await run(jobs, 3), S = new Map(T.map((t) => [t.id, { p: 0, g: 0, ga: 0, xg: 0, xa: 0, sh: 0, poss: 0, pass: 0, ok: 0, n: 0 }]));
for (const r of R) { const id = r.tag.split('-'); for (const i of [0, 1]) { const s = S.get(id[i])!, a = r.s[i], b = r.s[1 - i]; s.n++; s.p += a.goals > b.goals ? 3 : a.goals === b.goals ? 1 : 0; s.g += a.goals; s.ga += b.goals; s.xg += a.xg; s.xa += b.xg; s.sh += a.shots; s.poss += (100 * a.poss) / (a.poss + b.poss); s.pass += a.passes; s.ok += a.passOk; } }
const L = T.map((t) => ({ t, c: ca(t), s: S.get(t.id)! })).sort((a, b) => b.c - a.c); let bad = 0;
console.log('팀\t선발능력\t승점\t득점\t실점\txG\t상대xG\t슛\t점유\t패스\t성공'); for (const { t, c, s } of L) console.log([t.short, c.toFixed(0), (s.p / s.n).toFixed(2), (s.g / s.n).toFixed(1), (s.ga / s.n).toFixed(1), (s.xg / s.n).toFixed(2), (s.xa / s.n).toFixed(2), (s.sh / s.n).toFixed(1), (s.poss / s.n).toFixed(0), (s.pass / s.n).toFixed(0), ((100 * s.ok) / s.pass).toFixed(0)].join('\t'));
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length, x = L.map((l) => l.c), y = L.map((l) => (l.s.xg - l.s.xa) / l.s.n), mx = mean(x), my = mean(y), r = mean(x.map((v, i) => (v - mx) * (y[i] - my))) / Math.sqrt(mean(x.map((v) => (v - mx) ** 2)) * mean(y.map((v) => (v - my) ** 2)));
const c = (name: string, v: number, lo: number, hi: number) => { const ok = v >= lo && v <= hi; if (!ok) bad++; console.log(`${ok ? '통과' : '벗어남'}\t${name}\t${v.toFixed(2)}\t(${lo}~${hi})`); };
c('능력과 xG 차의 상관', r, 0.5, 0.97); c('경기당 골', mean(R.map((q) => q.s[0].goals + q.s[1].goals)), 2.2, 3.4); c('경기당 슈팅', mean(R.map((q) => q.s[0].shots + q.s[1].shots)), 21, 32); c('무승부%', 100 * mean(R.map((q) => Number(q.s[0].goals === q.s[1].goals))), 15, 33); c('네 골 차 이상%', 100 * mean(R.map((q) => Number(Math.abs(q.s[0].goals - q.s[1].goals) > 3))), 0, 8);
c('팀 점유율 폭(최대-최소)', Math.max(...L.map((l) => l.s.poss / l.s.n)) - Math.min(...L.map((l) => l.s.poss / l.s.n)), 12, 38); process.exitCode = bad ? 1 : 0;
