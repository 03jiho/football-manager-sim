// 조정 값을 계산한다. 값을 조금씩 흔든 경기들로 "어떤 값이 무엇을 얼마나 바꾸는지"를 재고, 실제 경기 수치와 전술 균형에 가장 가까워지는 값을 푼다.
// 사용: node scripts/tune.ts [바퀴] [바퀴당 표본]
import { K } from '../src/engine/match.ts';
import { mean, neutral, run, type Job, type Res } from './pool.ts';
import { MANAGERS, STYLES, type Tactic } from '../src/engine/tactics.ts';
type Ks = Record<string, number>;
const st = (k: string) => () => { const t = neutral(); STYLES[k].set(t); return t; }, S: (() => Tactic)[] = [neutral, st('poss'), st('gegen'), st('counter'), st('wing'), st('bus'), () => MANAGERS.ars().tactic, () => MANAGERS.liv().tactic];
// [이름, 목표, 허용 폭]
const M: [string, number, number][] = [['xG', 2.8, 0.25], ['슛', 26, 2], ['패스', 875, 40], ['성공률', 81.5, 2], ['긴', 100, 9], ['구간', 9.7, 1], ['높탈', 13.3, 1.5], ['탈취슛', 17, 4], ['먼 슛', 33, 4], ['톱비중', 30, 5], ['전술슛', 24, 3], ['코너', 9.8, 1], ['파울', 22, 2], ['태클', 33, 5], ['크로스', 32, 6], ['오프', 3.7, 1], ['km', 10.7, 0.5], ['분', 55, 1.5], ['리버풀', 0, 0.15], ...['중립', '점유', '게겐', '역습', '측면', '잠금', '아르테타', '이라올라'].map((n) => [n, 0, 0.16] as [string, number, number])];
function jobs(k: Ks, salt: number, n: number, q: number): Job[] {
  const o: Job[] = Array.from({ length: n }, (_, i) => ({ a: i % 2 ? 'liv' : 'ars', b: i % 2 ? 'ars' : 'liv', seed: salt + i * 7919, tag: 'r', k }));
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) for (let g = 0; g < q; g++) { const id = (i + j + g) & 1 ? 'ars' : 'liv'; o.push({ a: id, b: id, ta: S[i](), tb: S[j](), seed: salt + g * 991 + i * 17 + j, tag: `${i}:${j}`, k }); }
  return o;
}
function measure(R: Res[]): number[] {
  const r = R.filter((x) => x.tag === 'r'), s = (f: string) => mean(r.map((x) => (x.s[0] as any)[f] + (x.s[1] as any)[f])), d: number[][] = S.map(() => []);
  for (const x of R) if (x.tag !== 'r') { const [i, j] = x.tag.split(':').map(Number), v = x.s[0].xg - x.s[1].xg; d[i].push(v); d[j].push(-v); }
  return [s('xg'), s('shots'), s('passes'), (100 * s('passOk')) / s('passes'), s('long'), s('poss') / s('seqs'), s('high'), (100 * s('highShots')) / s('high'), (100 * s('farShots')) / s('shots'), (100 * mean(R.map((x) => x.s[0].stShots + x.s[1].stShots))) / Math.max(1, mean(R.map((x) => x.s[0].shots + x.s[1].shots))), mean(R.filter((x) => x.tag !== 'r').map((x) => x.s[0].shots + x.s[1].shots)), s('corners'), s('fouls'), s('tackles'), s('crosses'), s('offsides'), s('run') / 22000, s('poss') / 60, mean(r.map((x) => (x.s[0].xg - x.s[1].xg) * (x.a === 'liv' ? 1 : -1))), ...d.map(mean)];
}
const cost = (y: number[]) => y.reduce((a, v, i) => a + Math.min(16, ((v - M[i][1]) / M[i][2]) ** 2), 0), show = (y: number[]) => `벌점 ${cost(y).toFixed(1)}  ` + y.map((v, i) => `${M[i][0]} ${v.toFixed(Math.abs(v) > 99 ? 0 : Math.abs(v) < 10 ? 2 : 1)}${Math.abs(v - M[i][1]) > 1.5 * M[i][2] ? '!' : ''}`).join(', ');
const floor: Ks = { runsBase: 0.3, riskBase: 0.08, forwardBias: 0.00003, dribbleCost: 0.002, regroupExtra: 0.4, buildSafe: 1, markedCost: 0.02, runRisk: 0.12, longCost: 0.0015 }, base: Ks = { ...K }, names = Object.keys(K).filter((k) => !['tiredFrom', 'fatigueSkill', 'tiredSpeed'].includes(k)), size = (k: string) => Math.max(Math.abs(base[k]) * 0.3, floor[k] ?? 0);
const cap = (k: string, v: number) => Math.min(['mentalityTop', 'seeRun', 'cruise', 'touchOut'].includes(k) ? 1 : k === 'blockerXg' ? 0.95 : 1e9, Math.max(k === 'highLineStep' ? 2 : k === 'think' ? 0.5 : 0, v)), at = (c: number[]) => Object.fromEntries([...Object.entries(base), ...names.map((k, i) => [k, cap(k, base[k] + c[i] * size(k))])]) as Ks;
/** 대칭 행렬 연립방정식 */
function solve(A: number[][], b: number[]): number[] { const n = b.length, a = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let p = i; for (let j = i; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j; [a[i], a[p]] = [a[p], a[i]]; for (let j = 0; j < n; j++) if (j !== i) { const f = a[j][i] / a[i][i]; for (let k = i; k <= n; k++) a[j][k] -= f * a[i][k]; } } return a.map((r, i) => r[n] / r[i]); }
const rounds = Number(process.argv[2] ?? 2), per = Number(process.argv[3] ?? 44), D = names.length; let x = names.map(() => 0), salt = 1000;
let y0 = measure(await run(jobs(at(x), salt, 60, 5), 3)); console.log('처음', show(y0)); let best = { x, y: y0 };
for (let r = 0; r < rounds; r++) {
  const X: number[][] = [], Y: number[][] = [], w = r ? 0.5 : 0.8;
  for (let i = 0; i < per / 2; i++) { const d = names.map(() => (Math.random() < 0.5 ? -w : w)); for (const sg of [1, -1]) { const p = x.map((v, j) => v + sg * d[j]); X.push(p.map((v, j) => v - x[j])); Y.push(measure(await run(jobs(at(p), salt + 77 * i, 14, 1), 3))); } }
  // 능형 회귀로 기울기 G[값][지표]
  const lam = 0.35 * X.length * w * w, A = names.map((_, i) => names.map((_, j) => X.reduce((a, v) => a + v[i] * v[j], 0) + (i === j ? lam : 0))), my = M.map((_, m) => mean(Y.map((v) => v[m]))), G = M.map((_, m) => solve(A, names.map((_, i) => X.reduce((a, v, n) => a + v[i] * (Y[n][m] - my[m]), 0))));
  for (const mu of [4, 14]) { // 멀리 가는 걸음과 짧은 걸음을 모두 시험한다
    const H = names.map((_, i) => names.map((_, j) => M.reduce((a, q, m) => a + (G[m][i] * G[m][j]) / q[2] ** 2, 0) + (i === j ? mu : 0))), g = names.map((_, i) => M.reduce((a, q, m) => a + (G[m][i] * (q[1] - best.y[m])) / q[2] ** 2, 0)), step = solve(H, g).map((v) => Math.max(-1.6, Math.min(1.6, v))), c = best.x.map((v, i) => v + step[i]), y = measure(await run(jobs(at(c), salt, 60, 5), 3));
    console.log(`${r + 1}바퀴 mu=${mu}`, show(y)); if (cost(y) < cost(best.y)) best = { x: c, y };
  }
  x = best.x; console.log(JSON.stringify(Object.fromEntries(Object.entries(at(x)).map(([k, v]) => [k, Number(v.toPrecision(3))])))); void D;
}
