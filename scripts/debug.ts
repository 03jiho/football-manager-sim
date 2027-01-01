// 한 전술이 왜 막히는지: 중립 팀이 상대 전술을 만났을 때 어디서 어떻게 공을 잃고 어디까지 가는지. 사용: node scripts/debug.ts gegen
import { readFileSync } from 'node:fs';
import { Match, Side } from '../src/engine/match.ts';
import { MANAGERS, neutral, STYLES } from '../src/engine/tactics.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')), N = 10, P = Match.prototype as any;
for (const key of process.argv.slice(2)) {
  const c: Record<string, [number, number]> = {}, add = (k: string, t: number, v = 1) => ((c[k] ??= [0, 0])[t] += v);
  const w = (n: string, f: (m: any, a: any[]) => void) => { const o = P[n].orig ?? P[n]; P[n] = function (...a: any[]) { f(this, a); return o.apply(this, a); }; P[n].orig = o; };
  w('take', (m, [p, t]) => { if (m.poss !== t) { const x = m.fx(m.poss, p.x), z = x < 35 ? '자기진영' : x < 70 ? '중원' : '상대진영', f = m.flight; add('잃음 ' + z, m.poss); add('잃음 ' + (f ? (f.cross ? '크로스' : f.air ? '긴패스' : '짧은패스차단') : m.owner ? '태클' : '흘린공'), m.poss); } });
  w('pass', (m, [p, t, to, tx, , air]) => { const x = m.fx(t, tx), off = 105 - m.lines[1 - t]; if (to >= 0 && x > off + 1 && x > 52) add('뒷공간 패스', t); if (air) add('띄운 패스', t); });
  w('receive', (m, [q, t]) => { if (m.fx(t, q.x) > 105 - m.lines[1 - t] && m.fx(t, q.x) > 52) add('뒷공간 받음', t); });
  w('shoot', (m, [p, , a1]) => { const x = m.fx(m.ot, p.x); add(m.since < 8 ? '슛 전환' : m.t - m.setT < 14 ? '슛 세트' : '슛 지공', m.ot); if (x > 88) add('슛 박스', m.ot); add('xG ' + (m.since < 8 ? '전환' : m.t - m.setT < 14 ? '세트' : '지공'), m.ot, a1 ?? m.xg(p, m.ot, false)); });
  for (let i = 0; i < N; i++) { let t = neutral(); STYLES[key]?.set(t); if (MANAGERS[key]) t = MANAGERS[key]().tactic; const m = new Match(new Side(T[i & 1], neutral()), new Side(T[i & 1], t), 11 + i * 77) as any; while (!m.over) { m.step(); if (m.over) for (const s of [0, 1]) { add('평균체력', s, m.sides[s].ps.reduce((a: number, p: any) => a + p.energy, 0) / 11); } if (!m.dead) { add('초 ' + (m.fx(m.poss, m.ball.x) < 35 ? '자기진영' : m.fx(m.poss, m.ball.x) < 70 ? '중원' : '상대진영'), m.poss, 0.2); add('상대 오프사이드선', m.poss, (105 - m.lines[1 - m.poss]) * 0.2); add('_', m.poss, 0.2); } } for (const s of [0, 1]) add('xG', s, m.sides[s].st.xg); }
  console.log(`\n중립 vs ${key} (경기당)`); for (const k of Object.keys(c).sort()) if (k !== '_') console.log(k.padEnd(12), (k.startsWith('상대 오') ? c[k].map((v, i) => v / c._[i]) : c[k].map((v) => v / N)).map((v) => v.toFixed(1).padStart(7)).join(''));
}
