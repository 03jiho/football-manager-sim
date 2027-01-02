import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { clean } from '../src/engine/clean.ts';
import { DUTIES, dutyOf, usual, type Duty } from '../src/engine/duty.ts';
import { Match, Side } from '../src/engine/match.ts';
import { MANAGERS } from '../src/engine/tactics.ts';
import { clone } from '../src/engine/scout.ts';
const T = JSON.parse(readFileSync('src/data/teams.json', 'utf8')), mk = (seed = 3) => new Match(new Side(T[0], MANAGERS.ars().tactic), new Side(T[1], MANAGERS.liv().tactic), seed);
const taker = (m: Match, kind: 'corner' | 'penalty', y: number) => { const M = m as any; let who = -1; const take = M.take; M.take = function (p: any, ...a: any[]) { if (who < 0) who = p.d.id; return take.call(this, p, ...a); }; M.dead = { kind, team: 0, x: kind === 'penalty' ? 94 : 105, y, t: 0 }; M.restart(); return who; };

test('고른 키커가 실제로 차고, 나가면 다음 순서가 이어받는다', () => {
  for (const [kind, y, k] of [['penalty', 34, 'pen'], ['corner', 0, 'cl'], ['corner', 68, 'cr']] as const) {
    const m = mk(), s = m.sides[0], pick = s.ps[2].d.id; expect(pick).not.toBe(usual(s, k).d.id);
    s.tac.duty = { [k]: pick }; expect(taker(m, kind, y)).toBe(pick);
    s.ps[2].off = s.ps[2].out = true; expect(dutyOf(s, k).d.id).toBe(usual(s, k).d.id); expect(dutyOf(s, k).off).toBe(false);
  }
});
test('실제 주장이 뛰면 주장을 맡고, 받은 전술에서는 아는 선수만 남긴다', () => {
  const m = mk(); expect(dutyOf(m.sides[1], 'cap').d.id).toBe(139208);
  const ids = new Set<number>(T[0].players.map((p: { id: number }) => p.id)), ok = m.sides[0].ps[3].d.id;
  const t = clean({ duty: { pen: ok, cap: 'x', cl: 999999999, zz: ok } }, ids, new Set()); expect(t.duty).toEqual({ pen: ok }); expect(clean({}, ids, new Set()).duty).toBeUndefined();
  for (const k of Object.keys(DUTIES) as Duty[]) expect(dutyOf(m.sides[0], k).off).toBe(false);
});
test('교체 기회는 세 번, 한 번에 여럿은 한 번으로 친다', () => {
  const m = mk(), s = m.sides[0], out = (i: number) => m.sub(0, s.ps[i].d.id, s.bench.find((d) => d.sub !== 'Goalkeeper')!.id), M = m as any;
  M.t = 600; expect([out(3), out(4)]).toEqual([true, true]); expect([s.subs, s.wins]).toEqual([3, 2]);
  M.t = 1200; expect(out(5)).toBe(true); expect(clone(m).sides[0].wins).toBe(1); M.t = 1800; expect(out(6)).toBe(true); M.t = 2400; expect([s.subs, s.wins]).toEqual([1, 0]); expect(out(7)).toBe(false);
});
