import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { Coach } from '../src/engine/coach.ts';
import { Match, Side } from '../src/engine/match.ts';
import { codeOf, groupOf, IN_ROLES, MANAGERS, noIns, OUT_ROLES } from '../src/engine/tactics.ts';
const T = JSON.parse(readFileSync('src/data/teams.json', 'utf8')), make = (seed: number, f?: (t: ReturnType<typeof MANAGERS.ars>['tactic'], gk: number) => void) => { const t = MANAGERS.ars().tactic; f?.(t, T[0].players.find((p: { sub: string }) => p.sub === 'Goalkeeper').id); return new Match(new Side(T[0], t), new Side(T[1], MANAGERS.liv().tactic), seed); };

test('코치 조언은 경기를 바꾸지 않고, 부상 말고는 되풀이하지 않는다', () => {
  const a = make(5), b = make(5), c = new Coach(0), said: string[] = []; let n = 0;
  while (!a.over) { a.step(); b.step(); if (n++ % 10 === 0) { const k = c.look(a); if (k) { expect(k.text.length).toBeGreaterThan(5); expect(!!k.tac !== !!k.sub).toBe(true); if (!k.key.startsWith('hurt')) said.push(k.key); } } }
  expect(b.over).toBe(true); expect(a.sum()).toBe(b.sum()); expect(new Set(said).size).toBe(said.length); expect(said.length).toBeLessThan(12);
}, 30000);

test('골키퍼 역할이 서는 자리를 바꾼다', () => {
  const depth = (role: string) => { let x = 0, n = 0; for (const seed of [9, 10, 11, 12]) { const m = make(seed, (t) => { for (const p of T[0].players) if (p.sub === 'Goalkeeper') (t.players[p.id] ??= noIns()).outRole = role; }); while (m.t < 1500 && !m.over) { m.step(); if (m.poss === 1 && !m.dead) { x += m.fx(0, m.sides[0].ps[0].x); n++; } } } return x / n; };
  const line = depth('lhk'), base = depth('gk'), sweep = depth('swk'); expect(base).toBeGreaterThan(line + 0.3); expect(sweep).toBeGreaterThan(base + 0.3);
}, 30000);

test('모든 역할에 약자가 있고 같은 포지션 안에서 겹치지 않는다', () => {
  for (const [ph, R] of [['in', IN_ROLES], ['out', OUT_ROLES]] as const) for (const g of Object.keys(R) as (keyof typeof R)[]) { const c = Object.keys(R[g]).map((k) => codeOf(ph, k, 'CM')); expect(new Set(c).size).toBe(c.length); c.forEach((q) => expect(q.length).toBeLessThanOrEqual(4)); }
  expect(groupOf('GK')).toBe('GK');
});
