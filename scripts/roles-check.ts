// 역할 검사: 한 선수의 역할만 바꿨을 때 위치·침투·슛·관여·압박이 의도한 쪽으로 움직이는지. 사용: node scripts/roles-check.ts in|out [경기수]
import { readFileSync } from 'node:fs';
import { Match, Side } from '../src/engine/match.ts';
import { IN_ROLES, neutral, noIns, OUT_ROLES, type Group, type Shape } from '../src/engine/tactics.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8'))[0], ph = process.argv[2] as 'in' | 'out', N = Number(process.argv[3] ?? 3);
const at: Record<Exclude<Group, 'GK'>, [Shape, number]> = { CB: ['4-3-3', 1], FB: ['4-3-3', 3], MF: ['4-3-3', 6], AM: ['4-2-3-1', 7], W: ['4-3-3', 9], ST: ['4-3-3', 8] };
const P = Match.prototype as any; let who = 0, c = { touch: 0, shot: 0, run: 0, dist: 0, n: 0, cross: 0 };
const take = P.take; P.take = function (p: any, t: number, x?: boolean) { if (t === 0 && p.d.id === who) c.touch++; return take.call(this, p, t, x); };
const shoot = P.shoot; P.shoot = function (p: any, ...a: any[]) { if (this.ot === 0 && p.d.id === who) c.shot++; return shoot.call(this, p, ...a); };
const pass = P.pass; P.pass = function (p: any, t: number, ...a: any[]) { if (t === 0 && p.d.id === who && a[4]) c.cross++; return pass.call(this, p, t, ...a); };
function test(g: keyof typeof at, role: string) {
  const [shape, i] = at[g]; c = { touch: 0, shot: 0, run: 0, dist: 0, n: 0, cross: 0 }; let x = 0, y = 0;
  for (let k = 0; k < N; k++) {
    const t = neutral(); t.base = t.in.shape = t.out.shape = shape; const s = new Side(T, t); who = s.ps[i + 1].d.id; t.players[who] = { ...noIns(), [ph === 'in' ? 'inRole' : 'outRole']: role }; s.remap();
    const m = new Match(s, new Side(T, neutral()), 400 + k * 57);
    for (let n = 0; !m.over; n++) { m.step(); if (n % 5 || m.dead) continue; const p = s.ps[i + 1]; if ((m.poss === 0) === (ph === 'in')) { c.n++; x += p.x; y += Math.abs(p.y - 34); if (p.run > 0) c.run++; if (m.owner) c.dist += +(Math.hypot(p.x - m.owner.x, p.y - m.owner.y) < 4); } }
  }
  return { x: x / c.n, y: y / c.n, 침투: (100 * c.run) / c.n, 슛: c.shot / N, 터치: c.touch / N, 크로스: c.cross / N, 압박: (100 * c.dist) / c.n };
}
let bad = 0;
for (const [g, set] of (Object.entries(ph === 'in' ? IN_ROLES : OUT_ROLES) as [keyof typeof at, (typeof IN_ROLES)[Group]][]).slice(1)) { // 골키퍼는 traits-check에서 따로 본다
  const keys = Object.keys(set), base = test(g, keys[0]); console.log(`\n[${g}] ${set[keys[0]].name}: 높이 ${base.x.toFixed(0)}m 중앙에서 ${base.y.toFixed(0)}m 침투 ${base.침투.toFixed(1)}% 슛 ${base.슛.toFixed(1)} 터치 ${base.터치.toFixed(0)} 크로스 ${base.크로스.toFixed(1)} 압박 ${base.압박.toFixed(1)}%`);
  for (const k of keys.slice(1)) {
    const r = test(g, k), f = set[k].fx, d = (q: keyof typeof r) => r[q] - base[q], miss: string[] = [];
    // 정의에 크게 적힌 효과는 같은 방향으로 보여야 한다
    if (ph === 'in') { const fx = (f.fw ?? 0) * 9 - (f.come ?? 0) * 8; if (Math.abs(fx) > 6 && d('x') * Math.sign(fx) < 2) miss.push('높이'); if (Math.abs(f.wd ?? 0) >= 0.9 && d('y') * Math.sign(f.wd!) < 1.5) miss.push('좌우'); if ((f.run ?? 0) >= 1.2 && d('침투') < 1) miss.push('침투'); if ((f.hub ?? 0) >= 1.2 && d('터치') < 3) miss.push('관여'); }
    else { if (Math.abs(f.drop ?? 0) >= 1 && d('x') * -Math.sign(f.drop!) < 1) miss.push('높이'); if (Math.abs(f.side ?? 0) >= 1.2 && Math.abs(d('y')) < 1) miss.push('좌우'); if (Math.abs(f.press ?? 0) >= 1.4 && d('압박') * Math.sign(f.press!) < 0.7) miss.push('압박'); }
    if (miss.length) bad++;
    const z = (q: keyof typeof r, u = 0) => (d(q) >= 0 ? '+' : '') + d(q).toFixed(u);
    console.log(`  ${miss.length ? '부족(' + miss.join(',') + ')' : '확인'} ${set[k].name}: 높이 ${z('x')} 좌우 ${z('y')} 침투 ${z('침투', 1)} 슛 ${z('슛', 1)} 터치 ${z('터치')} 크로스 ${z('크로스', 1)} 압박 ${z('압박', 1)}`);
  }
}
console.log(`\n효과 부족 ${bad}개`); process.exitCode = bad ? 1 : 0;
