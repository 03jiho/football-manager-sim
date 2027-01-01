// 현실성 검사: npm run sim -- 90
import { MANAGERS } from '../src/engine/tactics.ts';
import { mean, run, type Job, type Res } from './pool.ts';
const n = Number(process.argv[2] ?? 90), k = process.argv[3] ? JSON.parse(process.argv[3]) : undefined; // 두 번째 값: 바꿔 볼 상수 JSON
// 20개 팀이 서로 다른 상대와 고르게 만난다. 기준이 리그 평균이라 두 팀만 재면 그 팀들의 색깔이 섞인다
const ids = Object.keys(MANAGERS).sort(), jobs: Job[] = Array.from({ length: n }, (_, i) => ({ a: ids[i % 20], b: ids[(i + 1 + (Math.floor(i / 20) * 5) % 19) % 20], xi: true, seed: 1000 + i * 7919, tag: '', k }));
const t0 = performance.now(), r = await run(jobs);
const both = (f: (x: Res['s'][0]) => number) => mean(r.map((x) => f(x.s[0]) + f(x.s[1])));
/**
 * 경기당 두 팀 합계의 허용 범위.
 * [O] 표시는 프리미어리그 2025/26 실측(Opta, 210경기)이 가운데 오도록 잡았다: 패스 873, 32m 이상 99.6, 높은 곳 탈취 13.3(그중 슛 16%), 구간 시간 9.5초, 세트피스 골 28%, 코너 9.6
 * https://theanalyst.com/articles/premier-league-teams-still-more-direct-2025-26  헤더 골 21%: premierleague.com/en/news/4461793
 * 나머지는 유럽 상위 리그의 통상 수준으로 잡은 값이다.
 */
const rows: [string, number, number, number][] = [
  ['골', both((s) => s.goals), 2.3, 3.4], ['xG', both((s) => s.xg), 2.2, 3.5], ['슈팅', both((s) => s.shots), 21, 31], ['유효 슈팅', both((s) => s.sot), 7, 11.5],
  ['[O] 패스', both((s) => s.passes), 790, 960], ['패스 성공률%', 100 * both((s) => s.passOk) / both((s) => s.passes), 77, 87], ['[O] 긴 패스', both((s) => s.long), 80, 120], ['[O] 구간 시간(초)', both((s) => s.poss) / both((s) => s.seqs), 8, 12.5], ['[O] 높은 곳 탈취', both((s) => s.high), 10, 16.7], ['[O] 탈취 뒤 슛%', 100 * both((s) => s.highShots) / both((s) => s.high), 12, 21], ['[O] 세트피스 골%', 100 * both((s) => s.setGoals) / both((s) => s.goals), 19, 34], ['[O] 헤더 골%', 100 * both((s) => s.headGoals) / both((s) => s.goals), 13, 28], ['크로스', both((s) => s.crosses), 20, 45],
  ['[O] 코너킥', both((s) => s.corners), 8, 12.5], ['파울', both((s) => s.fouls), 18, 27], ['경고', both((s) => s.yellow), 3, 5.5], ['퇴장', both((s) => s.red), 0, 0.3], ['오프사이드', both((s) => s.offsides), 2, 5.5], ['페널티킥', mean(r.map((x) => x.pens)), 0.1, 0.45],
  ['태클', both((s) => s.tackles), 25, 45], ['1인당 거리km', both((s) => s.run) / 22000, 9.5, 12], ['종료 체력', mean(r.flatMap((x) => x.energy)), 65, 85], ['공 돈 시간(분)', both((s) => s.poss) / 60, 50, 63]];
let bad = 0;
for (const [k, v, lo, hi] of rows) { const ok = v >= lo && v <= hi; if (!ok) bad++; console.log(`${ok ? '통과' : '벗어남'}\t${k}\t${v.toFixed(2)}\t(${lo}~${hi})`); }
console.log(`${n}경기, ${((performance.now() - t0) / 1000).toFixed(1)}초, 경기당 ${mean(r.map((x) => x.ms)).toFixed(0)}ms, 홈 승 ${(100 * mean(r.map((x) => +(x.s[0].goals > x.s[1].goals)))).toFixed(0)}% 무 ${(100 * mean(r.map((x) => +(x.s[0].goals === x.s[1].goals)))).toFixed(0)}%, 최다 골 ${Math.max(...r.map((x) => x.s[0].goals + x.s[1].goals))}`);
process.exitCode = bad ? 1 : 0;
