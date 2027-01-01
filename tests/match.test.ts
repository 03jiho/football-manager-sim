import { describe, expect, it } from 'vitest';
import raw from '../src/data/teams.json';
import { copy, manage } from '../src/engine/ai.ts';
import { Match, Side, type TeamData } from '../src/engine/match.ts';
import { assign, MANAGERS, SHAPES, type Shape } from '../src/engine/tactics.ts';
const T = raw as unknown as TeamData[];
const make = (seed: number) => new Match(new Side(T[0], MANAGERS.ars().tactic), new Side(T[1], MANAGERS.liv().tactic), seed);
const finish = (m: Match) => { for (let i = 0; !m.over && i < 40000; i++) m.step(); return m; };
describe('경기 엔진', () => {
  it('같은 시드는 같은 경기를 만든다', () => { const [a, b] = [finish(make(7)), finish(make(7))]; expect(a.events).toEqual(b.events); });
  it('경기가 끝나고 기록이 앞뒤가 맞는다', () => { for (let s = 1; s < 6; s++) { const m = finish(make(s)); expect(m.over).toBe(true); m.sides.forEach((x, t) => { expect(x.st.goals).toBe(m.events.filter((e) => e.kind === 'goal' && e.team === t).length - m.events.filter((e) => e.kind === 'var' && e.text.startsWith('골 취소') && e.team === t).length); expect(x.st.sot).toBeLessThanOrEqual(x.st.shots); expect(x.st.goals).toBeLessThanOrEqual(x.st.sot); expect(x.st.passOk).toBeLessThanOrEqual(x.st.passes); }); } });
  it('교체는 다섯 번까지, 나간 선수는 돌아오지 못한다', () => { const m = make(3), s = m.sides[0], first = s.ps[5].d.id; for (let i = 0; i < 5; i++) expect(m.sub(0, s.ps[i + 5].d.id, s.bench[0].id)).toBe(true); expect(m.sub(0, s.ps[4].d.id, s.bench[0].id)).toBe(false); expect(s.bench.some((p) => p.id === first)).toBe(false); });
  it('경기 중 기본 대형을 바꿔도 같은 열한 명이 뛴다', () => { const m = make(4), s = m.sides[0], ids = () => s.ps.map((p) => p.d.id).sort(); for (let i = 0; i < 3000; i++) m.step(); const before = ids(); for (const b of Object.keys(SHAPES) as Shape[]) { m.setTactic(0, { ...copy(s.tac), base: b }); expect(ids()).toEqual(before); expect(s.ps[0].d.sub).toBe('Goalkeeper'); } finish(m); expect(m.over).toBe(true); });
  it('모든 대형 배정은 열 자리를 한 번씩 쓴다', () => { const k = Object.keys(SHAPES) as Shape[]; for (const a of k) for (const b of k) expect([...assign(a, b)].sort((x, y) => x - y)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); });
  it('자리를 맞바꾸면 포지션도 바뀌고 골키퍼는 바꿀 수 없다', () => { const m = make(6), s = m.sides[0], a = s.ps[1].d.id, b = s.ps[10].d.id, [ra, rb] = [s.ps[1].role, s.ps[10].role]; expect(m.swap(0, a, b)).toBe(true); expect(s.ps[10].d.id).toBe(a); expect(s.ps[10].role).toBe(rb); expect(s.ps[1].role).toBe(ra); expect(m.swap(0, s.ps[0].d.id, b)).toBe(false); });
  it('끌어 옮긴 자리는 그 국면에만 적용된다', () => { const m = make(6), s = m.sides[0], t = copy(s.tac); t.pos.in[0] = [0.9, -0.9]; m.setTactic(0, t); expect(s.inS[0]).toEqual(['LW', 0.9, -0.9]); expect(s.outS[0][0]).toBe('LB'); finish(m); expect(m.over).toBe(true); });
  it('상대 감독은 지고 있으면 바꾼다', () => { const m = make(5), mg = MANAGERS.liv(), mem = { mode: 'normal' }; m.t = 65 * 60; m.sides[0].st.goals = 1; manage(m, 1, mg, mem); expect(mem.mode).toBe('chasing'); expect(m.sides[1].tac.in.shape).toBe('4-2-4'); expect(m.sides[1].subs).toBeLessThan(5); });
});
