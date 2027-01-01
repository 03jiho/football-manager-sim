// 움직임 검사: 떨림, 순간이동, 겹침, 과속
import { readFileSync } from 'node:fs';
import { DT, Match, Side } from '../src/engine/match.ts';
import { MANAGERS, SHAPES, assign } from '../src/engine/tactics.ts';
const T = JSON.parse(readFileSync('src/data/teams.json', 'utf8'));
console.log('3-2-5 배정', assign('4-3-3', '3-2-5').map((j, i) => SHAPES['4-3-3'][i][0] + '→' + SHAPES['3-2-5'][j][0]).join(' '));
let rev = 0, n = 0, jump = 0, over = 0, top = 0, ballJump = 0, live = 0, still = 0, clump = 0; const seq: number[] = []; let run = 0, lp = 0;
for (let k = 0; k < 6; k++) {
  const m = new Match(new Side(T[0], MANAGERS.ars().tactic), new Side(T[1], MANAGERS.liv().tactic), k * 991 + 3); let last = m.sides.flatMap((s) => s.ps.map((p) => [p.x, p.y, p.vx, p.vy])), b = [m.ball.x, m.ball.y];
  while (!m.over) {
    const dead = !!m.dead; m.step(); const all = m.sides.flatMap((s) => s.ps);
    if (!m.dead && !dead) {
      live++; if (Math.hypot(m.ball.x - b[0], m.ball.y - b[1]) > 7) ballJump++;
      if (m.poss !== lp) { seq.push(run); run = 0; lp = m.poss; } run += DT;
      all.forEach((p, i) => { const [x, y, vx, vy] = last[i], v = Math.hypot(p.vx, p.vy), u = Math.hypot(vx, vy); n++; if (Math.hypot(p.x - x, p.y - y) > 2.4) jump++; top = Math.max(top, v); if (v < 0.3) still++; if (v > 1 && u > 1 && (p.vx * vx + p.vy * vy) / (u * v) < -0.2) rev++; });
      for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) if (Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y) < 0.8) { over++; if ((i < 11) === (j < 11)) clump++; }
    }
    last = all.map((p) => [p.x, p.y, p.vx, p.vy]); b = [m.ball.x, m.ball.y];
  }
}
const mins = (live * DT) / 60; console.log(`분당: 급반전 ${(rev / mins).toFixed(1)} 선수순간이동 ${(jump / mins).toFixed(2)} 공순간이동 ${(ballJump / mins).toFixed(2)} | 겹친 쌍 평균 ${(over / live).toFixed(2)} (같은 팀 ${(clump / live).toFixed(2)}) | 최고 속도 ${(top * 3.6).toFixed(1)}km/h | 서 있는 비율 ${((100 * still) / n).toFixed(0)}% | 한 번 소유 평균 ${(seq.reduce((a, c) => a + c, 0) / seq.length).toFixed(1)}초, 소유 전환 ${(seq.length / 6).toFixed(0)}회`);
