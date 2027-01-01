/** 패스맵: 선수들이 몰려 있어도 원과 이름이 읽히는지 */
import { expect, it } from 'vitest';
import teams from '../src/data/teams.json';
import { MANAGERS } from '../src/engine/managers.ts';
import { H, Match, Side, W, type TeamData } from '../src/engine/match.ts';
import { network, spread, Track } from '../src/ui/charts.ts';
const T = teams as unknown as TeamData[];
it('원은 겹치지 않고, 이름은 경기장 안에서 서로를 거의 덮지 않는다', () => {
  let names = 0, clash = 0, moved = 0;
  for (let k = 0; k < 10; k++) {
    const a = T[k * 2], b = T[k * 2 + 1], m = new Match(new Side(a, MANAGERS[a.id]().tactic), new Side(b, MANAGERS[b.id]().tactic), 900 + k), tr = new Track();
    for (let i = 0; m.t < 2400; i++) { m.step(); if (i % 5 === 0) tr.see(m); }
    for (const t of [0, 1] as const) {
      const q = network(m, t, tr), P = spread(q); names += P.length; P.forEach((p, i) => { moved = Math.max(moved, Math.hypot(p.x - q.nodes[i].x, p.y - q.nodes[i].y)); expect(p.lx - p.w / 2).toBeGreaterThan(-0.5); expect(p.lx + p.w / 2).toBeLessThan(W + 0.5); expect(p.ly).toBeLessThan(H + 0.5); });
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const p = P[i], r = P[j]; expect(Math.hypot(p.x - r.x, p.y - r.y)).toBeGreaterThan(p.r + r.r - 0.3); if (Math.abs(p.lx - r.lx) < (p.w + r.w) / 2 - 0.6 && Math.abs(p.ly - r.ly) < 2.2) clash++; }
    }
  }
  console.log(`이름 ${names}개, 서로 겹침 ${clash}, 가장 많이 옮긴 거리 ${moved.toFixed(1)}m`); expect(clash).toBeLessThan(names * 0.03);
}, 60000);
