import { describe, expect, it } from 'vitest';
import teams from '../src/data/teams.json';
import { Match, Side, type TeamData } from '../src/engine/match.ts';
import { partyText, type Party } from '../src/engine/party.ts';
import { MANAGERS } from '../src/engine/tactics.ts';
const T = teams as unknown as TeamData[];
/** 경기를 끝까지 돌리며 세레머니를 모은다. 공을 들고 뛴 골은 공이 중앙에 얼마나 가까이 갔는지도 잰다 */
const watch = (a: number, b: number, seed: number) => { const m = new Match(new Side(T[a], MANAGERS[T[a].id]().tactic), new Side(T[b], MANAGERS[T[b].id]().tactic), seed); const out: { g: Party; text: string; end: number }[] = []; let g: Party | null = null; for (let i = 0; !m.over && i < 40000; i++) { m.step(); if (m.party && m.party !== g) { g = m.party; out.push({ g, text: partyText(m, g), end: 99 }); } if (g && m.party === g) out[out.length - 1].end = Math.hypot(m.ball.x - 52.5, m.ball.y - 34); } return { m, out }; };
describe('골 세레머니', () => {
  const all = [...Array(24).keys()].map((i) => watch(i % 20, (i + 7) % 20, 40 + i));
  it('취소되지 않은 골마다 하나씩 있다', () => { for (const { m, out } of all) expect(out.length).toBeGreaterThanOrEqual(m.sides[0].st.goals + m.sides[1].st.goals - 1); });
  it('지고 있을 때는 공을 들고 뛰거나 웃지 않는다', () => { for (const { out } of all) for (const { g } of out) if (g.gap < 0) expect(['grab', 'quiet']).toContain(g.kind); });
  it('공을 집어 든 골은 다시 시작하기 전에 공이 중앙에 있다', () => { const L = all.flatMap((x) => x.out).filter((x) => x.g.kind === 'grab' && x.end < 99); expect(L.length).toBeGreaterThan(2); for (const x of L) { expect(x.g.got).toBe(true); expect(x.end).toBeLessThan(3); } });
  it('여러 가지가 나오고 말이 비지 않는다', () => { const L = all.flatMap((x) => x.out), n: Record<string, number> = {}; for (const x of L) { n[x.g.kind] = (n[x.g.kind] ?? 0) + 1; expect(x.text).not.toMatch(/undefined|^, /); } expect(Object.keys(n).length).toBeGreaterThan(6); });
  it('같은 경기는 같은 세레머니로 끝난다', () => { const a = watch(3, 9, 5), b = watch(3, 9, 5); expect(a.out.map((x) => x.g.kind)).toEqual(b.out.map((x) => x.g.kind)); expect(a.m.sum()).toBe(b.m.sum()); });
});
