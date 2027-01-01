// 실제 경기에서 나오는 장면이 얼마나 자주 나오는지 센다. 사용: node scripts/situations-check.ts [경기 수] [K JSON]
// 범위 옆의 [자료]는 공개된 프리미어리그 기록, [추정]은 경기당 수치를 찾지 못해 정한 값이다
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import { K, Match, Side } from '../src/engine/match.ts';
import { MANAGERS } from '../src/engine/tactics.ts';
type C = Record<string, number>; const W = 105, P = Match.prototype as any;
function play(T: any[], g: number): C {
  const c: C = {}, add = (k: string, v = 1) => { c[k] = (c[k] ?? 0) + v; }, s = (i: number) => { const t = T[i % 20]; return new Side(t, MANAGERS[t.id]().tactic, t.xi.map((id: number) => t.players.find((p: any) => p.id === id))); }, m = new Match(s(g), s(g + 7 + (Math.floor(g / 20) % 9)), g * 31 + 5) as any; let via: unknown = null;
  P.shotEnd = function () { const h = this.flight.shot, t = this.flight.team, d = Math.hypot(W - this.fx(t, this.flight.x0), this.flight.y0 - 34), k = h.from ?? '그 밖의 전개'; add('슛'); add('슛: ' + k); if (h.goal) add('골: ' + k); if (d > 18) add('먼 슛'); if (h.head) add('헤더 슛'); if (h.head && h.goal) add('헤더 골'); const g = this.sides[t].seg.regains.at(-1); if (this.age < 15 && g && g[0] < 52 && this.t - this.setT > 15) add('역습 슛'); end.call(this); };
  while (!m.over) { m.step(); if (m.via && m.via !== via) { via = m.via; add('패스: ' + m.via.k); } }
  for (const e of m.events) { if (['post', 'penalty', 'offside', 'tackle', 'play'].includes(e.kind)) add('사건: ' + e.kind); if (e.own) add('자책골'); }
  for (const q of m.sides) { add('골', q.st.goals); add('크로스', q.st.crosses); add('세트피스 골', q.st.setGoals); add('높은 곳 탈취', q.st.high); } return c;
}
const end = P.shotEnd;
if (!isMainThread && workerData?.k) { Object.assign(K, workerData.k); const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')); parentPort!.on('message', (g: number) => parentPort!.postMessage(play(T, g))); }
else {
  const N = Number(process.argv[2] ?? 60), c: C = {}; let next = 0;
  await Promise.all([0, 1, 2].map(() => new Promise<void>((ok) => { const w = new Worker(new URL(import.meta.url), { workerData: { k: JSON.parse(process.argv[3] ?? '{}') } }), give = () => { if (next < N) w.postMessage(next++); else { void w.terminate(); ok(); } }; w.on('message', (r: C) => { for (const k in r) c[k] = (c[k] ?? 0) + r[k]; give(); }); give(); })));
  const v = (k: string) => (c[k] ?? 0) / N, R: [string, number, number, number, string][] = [['경기당 골', v('골'), 2.5, 3, '자료'], ['롱스로인', v('패스: 롱스로인'), 2.5, 5, '자료 3.97'], ['역습 슛', v('역습 슛'), 1.2, 4.5, '자료 2.1'], ['컷백 패스', v('패스: 컷백'), 3, 9, '추정'], ['컷백 슛', v('슛: 컷백'), 1, 3.5, '추정'], ['컷백 슛 성공률%', (100 * (c['골: 컷백'] ?? 0)) / (c['슛: 컷백'] || 1), 15, 30, '자료 25 안팎'], ['얼리 크로스', v('패스: 얼리 크로스'), 4, 16, '추정'], ['크로스', v('크로스'), 20, 45, '자료 30~40'], ['스루패스 슛', v('슛: 스루패스'), 1.5, 5, '추정'], ['흘러나온 공 슛', v('슛: 흘러나온 공'), 1, 4, '추정'], ['골대', v('사건: post'), 0.35, 1, '추정'], ['자책골', v('자책골'), 0.04, 0.2, '추정'], ['오프사이드', v('사건: offside'), 2, 5, '자료 3~4'], ['세트피스 골%', (100 * v('세트피스 골')) / v('골'), 18, 34, '자료 20.6~28.3'], ['헤더 골%', (100 * v('헤더 골')) / v('골'), 13, 24, '자료 15.6~21.3']]; let bad = 0;
  for (const [n, x, lo, hi, src] of R) { const ok = x >= lo && x <= hi; if (!ok) bad++; console.log(`${ok ? '통과' : '벗어남'}\t${n}\t${x.toFixed(2)}\t(${lo}~${hi}) [${src}]`); }
  for (const p of ['슛: ', '골: ', '패스: ', '사건: ']) console.log(p, Object.keys(c).filter((k) => k.startsWith(p)).sort((a, b) => c[b] - c[a]).map((k) => `${k.slice(p.length)} ${v(k).toFixed(2)}`).join(', ')); process.exitCode = bad ? 1 : 0;
}
