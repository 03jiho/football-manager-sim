// 팀 색깔 검사: 20개 팀을 돌려 붙여 점유, 압박, 패스 길이 같은 성격 수치를 뽑고 실제 기록 순위와 비교한다. 사용: node scripts/identity-check.ts [팀당 상대 수(짝수, 기본 12)] [K JSON]
import { readFileSync } from 'node:fs';
import { K } from '../src/engine/match.ts';
import { mean, run, type Job } from './pool.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')) as { id: string; short: string }[], n = Number(process.argv[2] ?? 12) / 2, k = process.argv[3] ? (JSON.parse(process.argv[3]) as Partial<typeof K>) : undefined, jobs: Job[] = [], order = [...T].sort((a, b) => a.id.localeCompare(b.id));
/** 실제 2026-27 기록: 점유율, PPDA(수비 행동 하나당 상대 패스. 낮을수록 압박이 세다) */
// 점유율: statmuse.com/fc/ask/premier-league-possession-stats (2026-12-30 확인), PPDA: xgstat.com 팀 스타일 (공개된 일곱 팀)
const REAL: Record<string, [number, number]> = { mci: [61.6, 10.4], tot: [60.9, 9.5], ars: [58.9, NaN], bha: [58.7, 7.9], liv: [55.2, 9.8], mun: [54.7, NaN], che: [54.1, NaN], ful: [53.7, NaN], bou: [50.8, NaN], avl: [50.3, NaN], lee: [49.5, NaN], new: [49.4, 9.7], bre: [47.4, NaN], eve: [46.6, NaN], nfo: [46.0, NaN], ips: [44.7, NaN], cry: [43.0, NaN], sun: [42.7, NaN], cov: [40.0, 16.06], hul: [31.4, 17.75] };
for (let i = 0; i < 20; i++) for (let d = 1; d <= n; d++) { const a = order[i], b = order[(i + d * 3) % 20]; jobs.push({ a: a.id, b: b.id, xi: true, seed: 900 + i * 131 + d * 17, tag: a.id + '-' + b.id, k }); }
const R = await run(jobs, 3), S: Record<string, Record<string, number[]>> = {};
for (const r of R) { const id = r.tag.split('-'); for (const i of [0, 1]) { const a = r.s[i], b = r.s[1 - i], q = (S[id[i]] ??= {}), put = (x: string, v: number) => (q[x] ??= []).push(v);
  put('점유', (100 * a.poss) / (a.poss + b.poss)); put('PPDA', b.passes / (a.tackles + a.fouls + a.high * 2 + 1)); put('패스m', r.len[i]); put('분당패스', a.passes / (a.poss / 60)); put('높은탈취', a.high); put('수비선', r.line[i]); put('폭', r.width[i]); put('크로스', a.crosses); put('롱볼%', (100 * a.long) / a.passes); put('슛', a.shots); put('왼쪽%', 100 * r.left[i]); put('이어감', a.passes / (a.seqs || 1)); } }
const cols = Object.keys(S[order[0].id]), val = (id: string, c: string) => mean(S[id][c]); console.log(['팀', ...cols, '실제점유', '실제PPDA'].join('\t'));
for (const t of [...T].sort((a, b) => val(b.id, '점유') - val(a.id, '점유'))) console.log([t.short, ...cols.map((c) => val(t.id, c).toFixed(1)), ...(REAL[t.id] ?? ['-', '-'])].join('\t'));
const rank = (v: number[]) => v.map((x) => v.filter((y) => y < x).length + v.filter((y) => y === x).length / 2), cor = (a: number[], b: number[]) => { const x = rank(a), y = rank(b), mx = mean(x), my = mean(y); return mean(x.map((v, i) => (v - mx) * (y[i] - my))) / Math.sqrt(mean(x.map((v) => (v - mx) ** 2)) * mean(y.map((v) => (v - my) ** 2))); };
let bad = 0; const ids = Object.keys(REAL); if (ids.length > 4) for (const [c, i, lo] of [['점유', 0, 0.6], ['PPDA', 1, 0.5]] as const) { const L = ids.filter((q) => Number.isFinite(REAL[q][i])), r = cor(L.map((q) => val(q, c)), L.map((q) => REAL[q][i])); if (r < lo) bad++; console.log(`${r >= lo ? '통과' : '벗어남'}\t${c}: 실제 순위와의 상관 ${r.toFixed(2)} (기준 ${lo})`); } process.exitCode = bad ? 1 : 0;
