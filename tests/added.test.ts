import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { clockOf, Match, Side } from '../src/engine/match.ts';
import { shortName, tellApart } from '../src/engine/names.ts';
import { partying } from '../src/engine/party.ts';
import { MANAGERS } from '../src/engine/tactics.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')), team = (id: string) => T.find((t: { id: string }) => t.id === id);
const mk = (a: string, b: string, seed: number) => new Match(new Side(team(a), MANAGERS[a]().tactic), new Side(team(b), MANAGERS[b]().tactic), seed);

test('경기 시각은 45분과 90분을 넘기면 45+n, 90+n으로 적는다', () => {
  expect([clockOf(0, 1), clockOf(1500, 1), clockOf(2700, 1), clockOf(2701, 1), clockOf(2700, 2), clockOf(2761, 2), clockOf(5400, 2), clockOf(5601, 2)]).toEqual(['1', '25', '45', '45+1', '45', '47', '90', '90+4']);
});

test('추가시간은 전후반 한 번씩 알리고, 세레머니 도중이나 평점 10을 넘겨 끝나지 않는다', () => {
  for (const seed of [11, 12, 13, 14]) {
    const m = mk('liv', 'hul', seed); let half = m.half, party = false, top = 0;
    while (!m.over) { party = !!partying(m); m.step(); for (const s of m.sides) for (const p of s.ps) top = Math.max(top, p.rating); if (m.half !== half || m.over) { expect(party).toBe(false); half = m.half; } }
    expect(top).toBeLessThanOrEqual(10.2); const e = m.events.filter((x) => x.kind === 'added'); expect(e.map((x) => x.h)).toEqual([1, 2]); for (const x of e) expect(Number(x.text.match(/(\d+)분/)![1])).toBeLessThanOrEqual(8);
  }
});

test('짧은 이름이 같은 선수는 이름을 다 부른다', () => {
  const m = mk('mun', 'liv', 3), all = m.sides.flatMap((s) => s.data.players), names = all.map(shortName); expect(new Set(names).size).toBe(all.length); expect(names).toContain('디오구 달로'); tellApart([]);
});
