/** 드문 판정: 카드 취소, 골키퍼 퇴장 없음, 옛 소속 선수 */
import { expect, it } from 'vitest';
import teams from '../src/data/teams.json';
import { MANAGERS } from '../src/engine/managers.ts';
import { Match, Side, type P, type TeamData } from '../src/engine/match.ts';
import { former } from '../src/engine/special.ts';
const T = teams as unknown as TeamData[], side = (id: string) => new Side(T.find((t) => t.id === id)!, MANAGERS[id]().tactic), mk = (a = 'ars', b = 'liv', seed = 3) => new Match(side(a), side(b), seed);
type Open = { foul(o: P, p: P, t: 0 | 1, box: boolean): void; verdict(): void };
const open = (m: Match) => m as unknown as Open;

it('페널티킥이 취소되면 그 반칙의 카드와 퇴장도 거둔다', () => {
  let yellow = 0, red = 0;
  for (let s = 1; s < 4000 && (!yellow || !red); s++) {
    const m = mk('ars', 'liv', s), o = m.sides[1].ps[3], p = m.sides[0].ps[9]; m.dead = null; if (s % 2) { o.cards = 1; m.sides[1].st.yellow = 1; } const was = { ...m.sides[1].st }, cards = o.cards;
    open(m).foul(o, p, 0, true); const v = m.review; if (!v || v.keep || !v.card) continue; expect(o.off).toBe(v.card === 'red'); v.card === 'red' ? red++ : yellow++;
    open(m).verdict(); expect(o.off).toBe(false); expect(o.cards).toBe(cards); expect(m.sides[1].st).toMatchObject({ yellow: was.yellow, red: was.red, fouls: was.fouls }); expect(m.dead).toMatchObject({ kind: 'goalkick', team: 1 });
  }
  expect(yellow).toBeGreaterThan(0); expect(red).toBeGreaterThan(0);
});
it('골키퍼는 퇴장당하지 않고, 경고가 있는 선수의 다이렉트 퇴장 판독은 열리지 않는다', () => {
  for (let s = 1; s < 3000; s++) {
    const m = mk('ars', 'liv', s), k = s % 2 ? 0 : 4, o = m.sides[1].ps[k]; o.cards = 1; open(m).foul(o, m.sides[0].ps[9], 0, s % 3 === 0);
    if (!k) { expect(o.off).toBe(false); expect(o.cards).toBe(1); } expect(m.review?.what).not.toBe('red');
  }
});
it('전 소속팀 선수는 실제 지난 시즌 소속으로만 찾는다', () => {
  const names = (a: string, b: string) => former(mk(a, b), 0).map((p) => p.d.prev);
  expect(names('eve', 'cov')).toEqual([]); expect(names('bha', 'hul')).toEqual([]); expect(names('liv', 'hul').every((v) => v === 'Hull City')).toBe(true); expect(names('mci', 'che')).toContain('Chelsea FC');
});
it('도움은 인정된 골에만 남는다', () => {
  let helped = 0, undone = 0;
  for (let s = 1; s <= 14; s++) {
    const m = mk('liv', 'mci', 500 + s), all = new Set<P>(); for (let i = 0; i < 40000 && !m.over; i++) { m.step(); for (const q of m.sides) for (const p of q.ps) all.add(p); }
    const n = new Map<number, number>(); m.events.forEach((e, i) => { if (e.kind !== 'goal' || !e.a) return; const next = m.events.slice(i + 1).find((q) => q.kind === 'goal' || q.text.startsWith('골 취소') || q.text.includes('인정됩니다')); if (next?.text.startsWith('골 취소')) { undone++; return; } helped++; n.set(e.a, (n.get(e.a) ?? 0) + 1); });
    expect(m.over).toBe(true); for (const p of all) expect(p.assists, `${s} ${p.d.name}`).toBe(n.get(p.d.id) ?? 0);
  }
  expect(helped).toBeGreaterThan(5); expect(undone).toBeGreaterThan(0);
}, 60000);
