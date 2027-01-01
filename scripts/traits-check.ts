// 특성 검사: 같은 선수에게 특성 하나만 있을 때와 없을 때, 경기 안의 움직임이 설명대로 달라지는지. 사용: node scripts/traits-check.ts [경기수] [몇째 묶음] [묶음수] [특성 id,id]
import { readFileSync } from 'node:fs';
import { Match, Side } from '../src/engine/match.ts';
import { neutral, type Shape } from '../src/engine/tactics.ts';
import { TRAITS } from '../src/engine/traits.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8'))[0], N = Number(process.argv[2] ?? 8), part = Number(process.argv[3] ?? 0), parts = Number(process.argv[4] ?? 1);
/** 특성마다 어디서 뛰게 하고 무엇이 어느 쪽으로 변해야 하는지 */
const HOW: Record<string, [Shape, number, string, 1 | -1]> = { cutin: ['4-3-3', 9, '좌우', -1], line: ['4-3-3', 9, '좌우', 1], behind: ['4-3-3', 8, '침투', 1], late: ['4-3-3', 6, '침투', 1], comes: ['4-3-3', 8, '높이', -1], dictate: ['4-3-3', 6, '터치', 1], killer: ['4-3-3', 6, '전진', 1], safe: ['4-3-3', 6, '전진', -1], runner: ['4-3-3', 9, '몰기', 1], shooter: ['4-3-3', 6, '슛', 1], fox: ['4-3-3', 8, '슛', 1], hold: ['4-3-3', 8, '긴공', 1], brings: ['4-3-3', 1, '높이', 1], overlap: ['4-3-3', 3, '높이', 1], steps: ['4-3-3', 6, '압박', 1], hound: ['4-3-3', 6, '압박', 1], idle: ['4-3-3', 9, '수비높이', 1] };
const P = Match.prototype as any; let who = 0, c: Record<string, number> = {}; const add = (k: string, v = 1) => (c[k] = (c[k] ?? 0) + v);
const take = P.take; P.take = function (p: any, t: number, x?: boolean) { if (t === 0 && p.d.id === who) add('터치'); return take.call(this, p, t, x); };
const shoot = P.shoot; P.shoot = function (p: any, ...a: any[]) { if (this.ot === 0 && p.d.id === who) add('슛'); return shoot.call(this, p, ...a); };
const pass = P.pass; P.pass = function (p: any, t: number, to: number, tx: number, ...a: any[]) { if (t === 0 && p.d.id === who) { add('준'); add('전진합', tx - p.x); } if (t === 0 && a[1] && to >= 0 && this.sides[0].ps[to].d.id === who) add('긴공'); return pass.call(this, p, t, to, tx, ...a); };
function test(k: string, on: boolean) {
  const [shape, i] = HOW[k]; c = {};
  for (let g = 0; g < N; g++) {
    const t = neutral(); t.base = t.in.shape = t.out.shape = shape; const probe = new Side(T, t).ps[i + 1].d, foot = k === 'cutin' ? 'left' : k === 'line' ? 'right' : probe.foot, team = { ...T, players: T.players.map((p: any) => (p.id === probe.id ? { ...p, foot, traits: on ? [k] : [] } : p)) };
    const s = new Side(team, t), m = new Match(s, new Side(T, neutral()), 900 + g * 61); who = probe.id; const p = s.ps[i + 1];
    for (let n = 0; !m.over; n++) { m.step(); if (n % 5 || m.dead) continue; if (m.poss === 0) { add('공'); add('x', p.x); add('y', Math.abs(p.y - 34)); if (p.run > 0) add('뜀'); if (m.owner === p) add('가짐'); } else { add('수'); add('dx', p.x); if (m.owner && Math.hypot(p.x - m.owner.x, p.y - m.owner.y) < 4) add('붙음'); } }
  }
  return { 높이: c.x / c.공, 좌우: c.y / c.공, 침투: (100 * (c.뜀 ?? 0)) / c.공, 슛: (c.슛 ?? 0) / N, 터치: c.터치 / N, 전진: c.전진합 / c.준, 몰기: (100 * c.가짐) / c.공 / (c.터치 / N) * 50, 긴공: (c.긴공 ?? 0) / N, 압박: (100 * c.붙음) / c.수, 수비높이: c.dx / c.수 } as Record<string, number>;
}
let bad = 0; Object.keys(TRAITS).filter((k, i) => (process.argv[5] ? process.argv[5].split(',').includes(k) : i % parts === part)).forEach((k) => { const a = test(k, false), b = test(k, true), [, , q, dir] = HOW[k], ok = (b[q] - a[q]) * dir > Math.abs(a[q]) * 0.01; if (!ok) bad++; console.log(`${ok ? '확인' : '부족'}\t${TRAITS[k].name}\t${q} ${a[q].toFixed(1)} → ${b[q].toFixed(1)}`); }); process.exitCode = bad ? 1 : 0;
