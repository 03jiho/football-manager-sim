// 박스 안에서 공을 끄는 시간: 오래 몰고 다니지 않고 실제처럼 빨리 차거나 내주는지. 사용: node scripts/box-check.ts [경기수] [바꿔 볼 상수 JSON] [시작 번호]
// 기준: 골의 75%쯤이 첫 터치 슛이다(바스크대 연구, eurekalert.org/news-releases/1080564)
import { readFileSync } from 'node:fs';
import { arrange, K, Match, Side } from '../src/engine/match.ts';
import { MANAGERS } from '../src/engine/tactics.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')), N = Number(process.argv[2] ?? 30), from = Number(process.argv[4] ?? 0); if (process.argv[3]) Object.assign(K, JSON.parse(process.argv[3]));
const xi = (t: any, base: any) => (base === MANAGERS[t.id]().tactic.base ? (l: any[]) => l : (l: any[]) => arrange(l, base))(t.xi.map((id: number) => t.players.find((p: any) => p.id === id)));
const stay: number[] = [], path: number[] = [], goalHold: number[] = [], shotHold: number[] = [], six: number[] = [], ends: Record<string, number> = {}; let goals = 0, shots = 0;
for (let k = from; k < from + N; k++) {
  const side = (i: number) => { const t = T[i % 20], tac = MANAGERS[t.id]().tactic; return new Side(t, tac, xi(t, tac.base)); }, m = new Match(side(k), side(k + 1 + ((Math.floor(k / 20) * 5) % 19)), 400 + k * 17) as any;
  let who: any = null, box = 0, near = 0, run = 0, hold = 0, px = 0, py = 0;
  const close = () => { if (box > 0) { stay.push(box); path.push(run); six.push(near); if (box >= 3) { const e = m.flight?.shot ? '슛' : m.flight ? '패스' : m.owner ? '뺏김' : m.dead ? '멈춤' : '흐름'; ends[e] = (ends[e] ?? 0) + 1; } } if (m.flight?.shot && who && !m.setShot) { shots++; shotHold.push(hold); if (m.flight.shot.goal) { goals++; goalHold.push(m.flight.shot.head ? 0 : hold); } } who = null; box = near = run = hold = 0; };
  while (!m.over) { m.step(); const o = m.owner; if (o !== who && who) close(); if (!o) continue; if (o !== who) { who = o; hold = 0; px = o.x; py = o.y; if (m.sides[m.ot].ps[0] === o) { who = null; continue; } } const x = m.ot ? 105 - o.x : o.x; hold += 0.2; if (x > 88.5 && Math.abs(o.y - 34) < 20.16) { box += 0.2; run += Math.hypot(o.x - px, o.y - py); if (Math.hypot(105 - x, o.y - 34) < 9) near += 0.2; } px = o.x; py = o.y; }
}
const q = (a: number[], p: number) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)] ?? 0, over = (a: number[], v: number) => ((100 * a.filter((x) => x >= v - 1e-6).length) / (a.length || 1)).toFixed(1) + '%', per = (a: number[], v: number) => (a.filter((x) => x >= v - 1e-6).length / N).toFixed(2);
console.log(`${N}경기, 경기당 흐름 속 골 ${(goals / N).toFixed(2)}, 슛 ${(shots / N).toFixed(1)}`);
console.log(`박스 안에서 공을 가진 횟수 ${(stay.length / N).toFixed(1)}, 중앙값 ${q(stay, 0.5).toFixed(1)}초, 상위10% ${q(stay, 0.9).toFixed(1)}초, 최장 ${Math.max(...stay).toFixed(1)}초, 2초 이상 ${over(stay, 2)}, 3초 이상 ${over(stay, 3)} (경기당 ${per(stay, 3)}번), 4초 이상 경기당 ${per(stay, 4)}번`);
console.log(`골문 9m 안에서 1초 이상 경기당 ${per(six, 1)}번, 2초 이상 ${per(six, 2)}번 / 박스 안에서 몰고 간 거리 상위10% ${q(path, 0.9).toFixed(1)}m`);
console.log(`골 넣기 전 공을 가진 시간: 중앙값 ${q(goalHold, 0.5).toFixed(1)}초, 1초 안 ${(100 - parseFloat(over(goalHold, 1.01))).toFixed(0)}%, 3초 이상 ${over(goalHold, 3)}, 5초 이상 ${over(goalHold, 5)} / 슛 전체 중앙값 ${q(shotHold, 0.5).toFixed(1)}초`);
console.log('3초 넘게 끈 뒤 결말', JSON.stringify(ends));
