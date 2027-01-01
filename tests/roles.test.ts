import { expect, test } from 'vitest';
import { clean } from '../src/engine/clean.ts';
import { groupOf, IN_ROLES, MANAGERS, neutral, OUT_ROLES, roleIn, SHAPES, slotsOf, suggest, type Shape, type Tactic } from '../src/engine/tactics.ts';
const set = (t: Tactic, ph: 'in' | 'out', i: number) => (ph === 'in' ? IN_ROLES : OUT_ROLES)[i ? groupOf(slotsOf(t, ph)[i - 1][0]) : 'GK'];
test('감독이 정한 역할은 모두 그 자리에서 쓸 수 있고, 팀마다 다르며, 기본값투성이가 아니다', () => {
  const seen = new Set<string>();
  for (const id in MANAGERS) { const t = MANAGERS[id]().tactic; for (const ph of ['in', 'out'] as const) { expect(t.roles![ph].length).toBe(11); let plain = 0; t.roles![ph].forEach((k, i) => { const s = set(t, ph, i); expect(Object.keys(s), `${id} ${ph} ${i}`).toContain(k); if (k === Object.keys(s)[0]) plain++; }); expect(plain, `${id} ${ph}`).toBeLessThan(5); } seen.add(JSON.stringify(t.roles)); }
  expect(seen.size).toBe(20);
});
test('어떤 대형으로 바꿔도 자리에 맞는 역할이 나온다', () => {
  for (const sh of Object.keys(SHAPES) as Shape[]) for (const id in MANAGERS) { const t = MANAGERS[id]().tactic; t.base = t.in.shape = t.out.shape = sh; for (const ph of ['in', 'out'] as const) { const s = suggest(t, ph); for (let i = 0; i < 11; i++) { expect(Object.keys(set(t, ph, i)), `${sh} ${ph} ${s[i]}`).toContain(s[i]); expect(set(t, ph, i)).toHaveProperty(roleIn(t, ph, i, 1)[0]); } } }
});
test('역할은 주고받아도 그대로고, 모르는 값은 버린다', () => {
  const t = MANAGERS.hul().tactic, c = clean(JSON.parse(JSON.stringify(t)), new Set(), new Set()); expect(c.roles).toEqual(t.roles);
  expect(clean({ ...t, roles: { in: ['constructor', 5], out: 'x' } }, new Set(), new Set()).roles).toEqual({ in: Array(11).fill(''), out: Array(11).fill('') }); expect(neutral().roles).toBeUndefined();
});
