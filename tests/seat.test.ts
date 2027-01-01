import { expect, test } from 'vitest';
import TEAMS from '../src/engine/../data/teams.json';
import { seat, type PlayerData } from '../src/engine/match.ts';
import { MANAGERS, rolesOf, SHAPES, type Shape } from '../src/engine/tactics.ts';
import { starOf } from '../src/engine/stars.ts';
test('어느 팀이 어떤 대형으로 바꿔도 11명이 그대로 있고, 센터백이 공격에 서거나 공격수가 수비에 서지 않는다', () => {
  for (const t of TEAMS as any[]) for (const base of Object.keys(SHAPES) as Shape[]) {
    const l: PlayerData[] = t.xi.map((i: number) => t.players.find((p: PlayerData) => p.id === i)), o = seat(l, { ...MANAGERS[t.id]().tactic, base }), R = rolesOf(base);
    expect(new Set(o.map((p) => p.id))).toEqual(new Set(t.xi)); expect(o[0].sub).toBe('Goalkeeper');
    o.forEach((p, i) => { if (p.sub === 'Centre-Back') expect(['ST', 'LW', 'RW', 'AM'], `${t.id} ${base} ${p.name}`).not.toContain(R[i]); if (p.sub === 'Centre-Forward') expect(['CB', 'LB', 'RB', 'DM'], `${t.id} ${base} ${p.name}`).not.toContain(R[i]); });
  }
});
test('핵심 선수는 모두 그 팀의 선발 명단에 있다', () => { for (const t of TEAMS as any[]) { const on = t.players.filter((p: PlayerData) => t.xi.includes(p.id)), s = starOf(t, on); expect(s && t.xi.includes(s.id)).toBe(true); } });
