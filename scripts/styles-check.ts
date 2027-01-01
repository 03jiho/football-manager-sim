// 전술끼리 전부 맞붙여 본다. 같은 선수단이므로 차이는 전술에서만 나온다. 사용: node scripts/styles-check.ts [조합당 경기수]
import { mean, neutral, run, type Job } from './pool.ts';
import { MANAGERS, STYLES, type Tactic } from '../src/engine/tactics.ts';
const S: [string, () => Tactic][] = [['중립', neutral], ...Object.values(STYLES).map((s) => [s.name, () => { const t = neutral(); s.set(t); return t; }] as [string, () => Tactic]), ['아르테타', () => MANAGERS.ars().tactic], ['이라올라', () => MANAGERS.liv().tactic]];
const n = Number(process.argv[2] ?? 8), k0 = process.argv[3] ? JSON.parse(process.argv[3]) : undefined, jobs: Job[] = [];
for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) for (let k = 0; k < n; k++) { const sw = k & 1, sq = k & 2 ? 'ars' : 'liv'; jobs.push({ a: sq, b: sq, ta: S[sw ? j : i][1](), tb: S[sw ? i : j][1](), seed: 77 + k * 991, tag: `${i}:${j}:${sw}`, k: k0 }); }
const t0 = performance.now(), r = await run(jobs, 3), D = S.map(() => S.map(() => [] as number[])), pts = S.map(() => [] as number[]);
for (const x of r) { const [i, j, sw] = x.tag.split(':').map(Number), A = x.s[sw], B = x.s[1 - sw]; D[i][j].push(A.xg - B.xg); D[j][i].push(B.xg - A.xg); pts[i].push(A.goals > B.goals ? 3 : A.goals === B.goals ? 1 : 0); pts[j].push(B.goals > A.goals ? 3 : A.goals === B.goals ? 1 : 0); }
console.log('xG 차 (세로가 가로를 상대할 때)\n' + ['', ...S.map((s) => s[0].slice(0, 4)), '평균', '승점', '우세'].join('\t')); let bad = 0;
S.forEach(([name], i) => { const m = D[i].map(mean), a = mean(D[i].flat()), up = m.filter((v, j) => j !== i && v > 0.1).length, no = Math.abs(a) > (name === '골문 잠그기' ? 0.7 : 0.4) /* 앞설 때 쓰는 전술이라 처음부터 쓰면 불리한 것이 맞다 */ || up === S.length - 1; if (no) bad++; console.log([name.slice(0, 7), ...m.map((v, j) => (i === j ? '-' : v.toFixed(1))), a.toFixed(2), mean(pts[i]).toFixed(2), up + '/' + (S.length - 1), no ? '치우침' : ''].join('\t')); });
console.log(`${jobs.length}경기 ${((performance.now() - t0) / 1000).toFixed(0)}초, 치우친 전술 ${bad}개`); process.exitCode = bad ? 1 : 0;
