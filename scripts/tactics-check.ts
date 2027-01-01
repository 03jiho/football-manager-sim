// 전술 효과 검사: 같은 선수단끼리, 지침 하나만 바꿔서 의도한 수치가 움직이는지 + 무적 전술이 없는지
import { mean, run, neutral, type Job, type Res } from './pool.ts';
import type { Tactic } from '../src/engine/tactics.ts';
type F = (x: Res) => number;
const st = (k: keyof Res['s'][0]): F => (x) => x.s[0][k], poss: F = (x) => (100 * x.s[0].poss) / (x.s[0].poss + x.s[1].poss);
const T: [string, (t: Tactic) => void, (t: Tactic) => void, string, F, number][] = [
  // 이름, 낮은 쪽, 높은 쪽, 확인할 수치, 계산, 최소 차이(높은-낮은)
  ['패스 길이', (t) => { t.in.direct = 1; }, (t) => { t.in.direct = 5; }, '평균 패스 길이m', (x) => x.len[0], 3],
  ['템포', (t) => { t.in.tempo = 1; }, (t) => { t.in.tempo = 5; }, '점유 1분당 패스', (x) => x.s[0].passes / (x.s[0].poss / 60), 3],
  ['공격 폭', (t) => { t.in.width = 1; }, (t) => { t.in.width = 5; }, '공격 시 좌우 폭m', (x) => x.width[0], 7],
  ['침투', (t) => { t.in.runs = 1; }, (t) => { t.in.runs = 5; }, '오프사이드', st('offsides'), 0.8],
  ['크로스', (t) => { t.in.cross = 1; }, (t) => { t.in.cross = 5; }, '크로스 수', st('crosses'), 3],
  ['슛 성향', (t) => { t.in.shoot = 1; }, (t) => { t.in.shoot = 5; }, '슈팅', st('shots'), 3],
  ['공격 방향', (t) => { t.in.focus = 'right'; }, (t) => { t.in.focus = 'left'; }, '왼쪽 패스 비율%', (x) => 100 * x.left[0], 10],
  ['수비 라인', (t) => { t.out.line = 1; }, (t) => { t.out.line = 5; }, '수비선 높이m', (x) => x.line[0], 4],
  ['압박 시작', (t) => { t.out.pressLine = 1; }, (t) => { t.out.pressLine = 5; }, '높은 곳 탈취', st('high'), 2],
  ['압박 강도', (t) => { t.out.intensity = 1; }, (t) => { t.out.intensity = 5; }, '체력 소모', (x) => 100 - x.energy[0], 1.5],
  ['마크 방식', (t) => { t.out.marking = 'zone'; }, (t) => { t.out.marking = 'man'; }, '상대와의 거리m↓', (x) => -x.mark[0], 0.8],
  ['오프사이드 트랩', (t) => { t.out.trap = false; }, (t) => { t.out.trap = true; }, '상대 오프사이드', (x) => x.s[1].offsides, 0.4],
  ['태클', (t) => { t.out.tackle = 1; }, (t) => { t.out.tackle = 5; }, '파울', st('fouls'), 2],
  ['공 뺏은 뒤', (t) => { t.trans.win = 'hold'; }, (t) => { t.trans.win = 'counter'; }, '점유율%↓', (x) => -poss(x), 1.5],
  ['성향', (t) => { t.mentality = 1; }, (t) => { t.mentality = 5; }, '슈팅', st('shots'), 1.5],
  ['팀 드리블', (t) => { t.in.dribble = 1; }, (t) => { t.in.dribble = 5; }, '점유 1분당 패스↓', (x) => -x.s[0].passes / (x.s[0].poss / 60), 0.8],
  ['골키퍼 배급', (t) => { t.in.keeper = 'short'; }, (t) => { t.in.keeper = 'long'; }, '골키퍼의 긴 패스', st('gkLong'), 1],
  ['시간 끌기', (t) => { t.in.waste = false; }, (t) => { t.in.waste = true; }, '공 돈 시간(분)↓', (x) => -(x.s[0].poss + x.s[1].poss) / 60, 3],
  ['크로스 방식', (t) => { t.in.ball = 'high'; t.in.cross = 4; }, (t) => { t.in.ball = 'low'; t.in.cross = 4; }, '낮은 크로스', st('lowX'), 3],
  ['공 뺏긴 뒤', (t) => { t.trans.loss = 'regroup'; }, (t) => { t.trans.loss = 'press'; }, '높은 곳 탈취', st('high'), 1],
];
const only = process.argv[3]?.split(','); if (only) T.splice(0, T.length, ...T.filter((x) => only.some((o) => x[0].includes(o))));
const n = Number(process.argv[2] ?? 18), jobs: Job[] = [];
T.forEach(([, lo, hi], i) => [lo, hi].forEach((f, k) => { for (let j = 0; j < n; j++) { const ta = neutral(); f(ta); jobs.push({ a: 'ars', b: 'ars', ta, tb: neutral(), seed: 50 + j * 7717, tag: i + ':' + k }); } }));
const t0 = performance.now(), r = await run(jobs, 4); let bad = 0;
const xgd = (R: Res[]) => mean(R.map((x) => x.s[0].xg - x.s[1].xg));
for (const [i, [name, , , label, f, min]] of T.entries()) {
  const [a, b] = [0, 1].map((k) => r.filter((x) => x.tag === i + ':' + k)), va = mean(a.map(f)), vb = mean(b.map(f)), ok = vb - va >= min, da = xgd(a), db = xgd(b), op = Math.max(Math.abs(da), Math.abs(db)) > 0.9;
  if (!ok || op) bad++;
  console.log(`${ok ? '효과 있음' : '효과 부족'}${op ? ' [너무 셈]' : ''}\t${name}\t${label} ${va.toFixed(1)} → ${vb.toFixed(1)}\txG 차 ${da.toFixed(2)} / ${db.toFixed(2)}`);
}
console.log(`${jobs.length}경기 ${((performance.now() - t0) / 1000).toFixed(0)}초`); process.exitCode = bad ? 1 : 0;
