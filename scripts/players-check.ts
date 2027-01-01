// 선수 색깔 검사: 최근 선발로 경기를 돌려 선수마다 슛, 드리블, 기회 창출, 크로스, 공 관여, 공 탈취를 세고 많은 순으로 보여준다. 사용: node scripts/players-check.ts [팀당 상대 수] [시작] [간격]
import { readFileSync, writeFileSync } from 'node:fs';
import { arrange, Match, Side } from '../src/engine/match.ts';
import { MANAGERS } from '../src/engine/tactics.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')) as any[], n = Number(process.argv[2] ?? 4), at = Number(process.argv[3] ?? 0), step = Number(process.argv[4] ?? 1), P = Match.prototype as any;
type C = Record<string, number>; const S = new Map<number, C>(), add = (p: any, k: string, v = 1) => { const c = S.get(p.d.id) ?? {}; c[k] = (c[k] ?? 0) + v; S.set(p.d.id, c); };
const wrap = (k: string, f: (m: any, a: any[]) => void) => { const o = P[k]; P[k] = function (...a: any[]) { f(this, a); return o.apply(this, a); }; };
wrap('shoot', (m, [p, , fixed]) => { if (fixed) return; const x = m.xg(p, m.ot, false); add(p, '슛'); add(p, 'xG', x); if (m.goalDist(m.ot, p.x, p.y) > 18) add(p, '중거리'); if (m.lastPasser && m.lastPasser !== p) add(m.lastPasser, '기회창출'); });
wrap('pass', (_m, [p, , , , , , cross]) => { add(p, '패스'); if (cross) add(p, '크로스'); });
wrap('take', (m, [p, t]) => { add(p, '터치'); if (m.poss !== t) add(p, '공탈취'); });
wrap('carry', (_m, [p]) => add(p, '운반', Math.hypot(p.vx, p.vy) * 0.2));
let games = 0; for (let i = at; i < 20; i += step) for (let d = 1; d <= n; d++) { const sd = [T[i], T[(i + d * 3) % 20]].map((t) => { const tac = MANAGERS[t.id]().tactic; return new Side(t, tac, arrange(t.xi.map((id: number) => t.players.find((p: any) => p.id === id)), tac.base)); }) as [Side, Side], m = new Match(sd[0], sd[1], 50 + i * 71 + d); games++; while (!m.over) { m.step(); if (Math.round(m.t * 5) % 10 === 0 && !m.dead) for (const t of [0, 1] as const) if (m.poss === t) for (const p of sd[t].ps) { add(p, 'n'); add(p, '깊이', m.fx(t, p.x)); add(p, '좌우', m.fy(t, p.y)); } } for (const s of sd) for (const p of s.ps) add(p, '경기'); }
if (process.argv[5]) writeFileSync(process.argv[5], JSON.stringify([...S])); else show([...S]);
export function show(all: [number, C][]) {
  const who = new Map(T.flatMap((t) => t.players.map((p: any) => [p.id, `${p.name}(${t.short})`] as const))), M = new Map<number, C>(); for (const [id, c] of all) { const q = M.get(id) ?? {}; for (const k in c) q[k] = (q[k] ?? 0) + c[k]; M.set(id, q); }
  for (const k of ['슛', 'xG', '중거리', '기회창출', '크로스', '운반', '터치', '공탈취']) console.log(`${k}: ` + [...M].filter(([, c]) => c.경기 >= 2).map(([id, c]) => [who.get(id), (c[k] ?? 0) / c.경기] as const).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([w, v]) => `${w} ${v.toFixed(k === 'xG' ? 2 : 1)}`).join(', '));
}
