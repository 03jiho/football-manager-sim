import { readFileSync } from 'node:fs';
import { beforeEach, expect, test } from 'vitest';
import type { Ev, Shot } from '../src/engine/match.ts';
import { keep, pasts, power, tally, type Past } from '../src/ui/home.ts';
import { orders } from '../src/ui/orders.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8'));
const box = new Map<string, string>();
beforeEach(() => { box.clear(); (globalThis as unknown as { localStorage: unknown }).localStorage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) }; });
const past = (k: number, gf: number, ga: number, who?: string): Past => ({ k, at: k, me: 'ars', foe: 'liv', gf, ga, ...(who ? { who } : {}) });

test('모든 팀에 공격, 중원, 수비 전력이 있다', () => {
  for (const t of T) for (const [, v] of power(t)) { expect(v).toBeGreaterThan(90); expect(v).toBeLessThan(200); }
});
test('같은 경기는 한 번만 적고, 망가진 기록은 버린다', () => {
  keep(past(1, 2, 0)); keep(past(1, 2, 0)); keep(past(2, 1, 1, '민수')); keep(past(3, 0, 3)); expect(pasts().length).toBe(3); expect(tally(pasts())).toBe('1승 1무 1패');
  box.set('tl-log', '{'); expect(pasts()).toEqual([]); box.set('tl-log', JSON.stringify([{ me: 'xxx' }, null, past(4, 1, 0)])); expect(pasts().length).toBe(1);
});
const ev = (t: number, h: number, kind: Ev['kind'], team: 0 | 1 = 0, text = '압박 강도: 강하게') => ({ t, h, kind, team, text }) as Ev, shot = (team: 0 | 1, t: number, h: number, xg: number, end: Shot['end'] = 'miss') => ({ team, h, p: 1, t, x: 90, y: 34, xg, end }) as Shot;
test('지시 앞뒤의 기회를 10분당으로 견주고, 상대 지시는 빼고, 가까운 지시는 묶는다', () => {
  const [o, ...rest] = orders([ev(1200, 1, 'tactic'), ev(1260, 1, 'sub'), ev(1500, 1, 'tactic', 1)], [shot(1, 600, 1, 0.4), shot(0, 1800, 1, 0.4, 'goal')], 0, 2400, 1);
  expect(rest).toEqual([]); expect(o.more).toBe(1); expect(o.was).toEqual([0, 0.2]); expect(o.now[0]).toBeCloseTo(0.2); expect(o.goals).toEqual([1, 0]); expect(o.dir).toEqual(['up', 'down']);
});
test('짧은 구간은 판단하지 않고, 취소된 골은 세지 않으며, 전반 추가시간을 잇는다', () => {
  expect(orders([ev(1200, 1, 'tactic')], [], 0, 1400, 1)[0].dir).toBeNull();
  const [o] = orders([ev(2880, 1, 'half'), ev(3300, 2, 'tactic')], [shot(0, 3600, 2, 0.5, 'off')], 0, 4500, 2); expect(o.min).toBeCloseTo(20); expect(o.now[0]).toBe(0); expect(o.goals).toEqual([0, 0]);
});
