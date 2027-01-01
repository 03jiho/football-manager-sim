import teams from '../src/data/teams.json' with { type: 'json' };
import { Match, Side, type TeamData } from '../src/engine/match.ts';
import { MANAGERS } from '../src/engine/tactics.ts';
import { copy, manage } from '../src/engine/ai.ts';
const T = teams as unknown as TeamData[]; const seed = Number(process.argv[2] ?? 1);
const mg = [MANAGERS.ars(), MANAGERS.liv()], mem = [{ mode: 'normal' }, { mode: 'normal' }];
const t0 = performance.now(), m = new Match(new Side(T[0], copy(mg[0].tactic)), new Side(T[1], copy(mg[1].tactic)), seed);
for (const s of m.sides) console.log(s.data.name, s.ps.map((p) => p.role + ':' + p.d.name).join(' '));
let n = 0; while (!m.over) { m.step(); if (++n % 300 === 0) for (const t of [0, 1] as const) manage(m, t, mg[t], mem[t]); }
console.log((performance.now() - t0).toFixed(0) + 'ms');
for (const e of m.events) if (['goal', 'red', 'penalty', 'tactic', 'sub', 'half', 'full'].includes(e.kind)) console.log(Math.ceil(e.t / 60) + "'", e.text);
for (const s of m.sides) { const r = Object.fromEntries(Object.entries(s.st).map(([k, v]) => [k, +v.toFixed(2)])); r.poss = Math.round(100 * r.poss / (m.sides[0].st.poss + m.sides[1].st.poss)); r.run = +(r.run / 11000).toFixed(1); console.log(s.data.short, JSON.stringify(r), 'energy', Math.round(s.ps.slice(1).reduce((a, p) => a + p.energy, 0) / 10)); }
