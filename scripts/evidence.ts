// 실제 기록에서 능력치 근거를 뽑는다: 득점 방식, 도움 방식, 페널티와 승부차기, 주장 출전, 이번 시즌 공식 기록
import type { Attr } from '../src/engine/attrs.ts';
import type { El } from './official.ts';
export interface Who { id: number; sub: string }
/** add: 같은 자리 선수들과 견준 가감, set: 기록으로 바로 정한 값 */
export interface Evidence { add: Partial<Record<Attr, number>>; set: Partial<Record<Attr, number>> }
const FROM = '2023-07-01';
const GROUP = (s: string) => (s === 'Goalkeeper' ? 'GK' : s === 'Centre-Back' ? 'CB' : /Back/.test(s) ? 'FB' : /Defensive|Central/.test(s) ? 'MF' : s === 'Centre-Forward' ? 'ST' : 'AT');

export async function evidence(who: Who[], fpl: Map<number, El>, rows: (q: string) => Promise<any[]>) {
  const ids = who.map((w) => w.id).join(','), n = (c: string, w = '1') => `coalesce(sum(case when ${c} then ${w} else 0 end),0)::double`, d = 'e.description', old = `case when e.date>='${FROM}' then 1 else 0.6 end`, rec = `e.date>='${FROM}'`;
  const by = (l: any[]) => new Map<number, any>(l.map((r) => [r.id, r]));
  const min = by(await rows(`select player_id::int id, sum(minutes_played)::int min, count(*)::int n from appearances where date>='${FROM}' and player_id in (${ids}) group by 1`));
  const cap = by(await rows(`select player_id::int id, count(*)::int n from game_lineups where date>='${FROM}' and team_captain::varchar in ('1','true') and player_id in (${ids}) group by 1`));
  const goal = by(await rows(`select e.player_id::int id, ${n(`e.type='Goals' and ${d} like '%, Penalty,%'`, old)} pen, ${n(`e.type='Shootout' and ${d} like '%Scored%'`)} so, ${n(`e.type='Shootout' and (${d} like '%Saved%' or ${d} like '%Missed%')`)} sx, ${n(`e.type='Goals' and ${d} like '%Direct free kick%'`, old)} fk,
    ${n(`e.type='Goals' and ${d} like '%Long distance%' and ${rec}`)} lng, ${n(`e.type='Goals' and ${d} like ', Header,%' and ${rec}`)} hd, ${n(`e.type='Goals' and ${d} not like '%, Penalty,%' and ${d} not like '%Own-goal%' and ${rec}`)} np from game_events e where e.player_id in (${ids}) group by 1`));
  const ast = by(await rows(`select e.player_assist_id::int id, ${n(`${d} like '%Assist: , Corner%'`, old)} cor, ${n(`${d} like '%Assist: , Cross%' and ${rec}`)} crs, ${n(`${d} like '%Assist: , Pass%' and ${rec}`)} pas from game_events e where e.type='Goals' and e.player_assist_id in (${ids}) group by 1`));

  const out = new Map<number, Evidence>(who.map((w) => [w.id, { add: {}, set: {} }]));
  const groups = new Map<string, Who[]>(); for (const w of who) { const g = GROUP(w.sub); groups.set(g, [...(groups.get(g) ?? []), w]); }
  /** 같은 자리 안에서 비율을 견준다. 적게 뛴 선수는 평균으로 당긴다 */
  const z = (g: string, val: (id: number) => [amount: number, minutes: number] | null, pull: number, to: Partial<Record<Attr, number>>) => {
    const l = (groups.get(g) ?? []).map((w) => ({ id: w.id, v: val(w.id) })).filter((x) => x.v && x.v[1] > 0) as { id: number; v: [number, number] }[]; const M = l.reduce((a, x) => a + x.v[1], 0); if (!M) return;
    const m = l.reduce((a, x) => a + x.v[0], 0) / M, s = l.map((x) => ({ id: x.id, r: (x.v[0] + m * pull) / (x.v[1] + pull) - m })), big = l.filter((x) => x.v[1] > pull).length > 5 ? s.filter((_, i) => l[i].v[1] > pull) : s, sd = Math.sqrt(big.reduce((a, x) => a + x.r * x.r, 0) / big.length) || 1;
    for (const x of s) { const e = out.get(x.id)!.add, q = Math.max(-1.8, Math.min(2.3, x.r / sd)); for (const [k, w] of Object.entries(to) as [Attr, number][]) e[k] = (e[k] ?? 0) + q * w; }
  };
  const tm = (f: (id: number) => number) => (id: number): [number, number] | null => (min.has(id) ? [f(id), min.get(id).min] : null), G = (k: string) => (id: number) => goal.get(id)?.[k] ?? 0, A = (k: string) => (id: number) => ast.get(id)?.[k] ?? 0;
  const fp = (f: (e: El) => number) => (id: number): [number, number] | null => { const e = fpl.get(id); return e?.minutes ? [f(e), e.minutes] : null; };
  for (const g of ['CB', 'FB', 'MF', 'AT', 'ST']) {
    const fwd = g === 'ST' || g === 'AT' ? 1 : 0.6;
    z(g, tm(G('np')), 1500, { finishing: 1.3 * fwd, offTheBall: 0.8 * fwd, composure: 0.4 }); z(g, fp((e) => e.goals_scored - Number(e.expected_goals)), 1200, { finishing: 0.5 }); z(g, fp((e) => Number(e.expected_goals)), 700, { offTheBall: 0.7 });
    z(g, tm(G('hd')), 1800, { heading: 1.2, jumping: 0.5 }); z(g, tm((i) => G('lng')(i) + G('fk')(i) * 0.4), 2500, { longShots: 1.3 });
    z(g, tm(A('crs')), 1500, { crossing: 1.3 }); z(g, tm(A('pas')), 1500, { vision: 1, passing: 0.7 }); z(g, fp((e) => Number(e.expected_assists)), 700, { vision: 0.7, passing: 0.3, crossing: 0.4 });
    z(g, fp((e) => e.tackles), 600, { tackling: 1.2, aggression: 0.4 }); z(g, fp((e) => e.clearances_blocks_interceptions), 600, { marking: 0.7, positioning: 0.7, heading: 0.3 }); z(g, fp((e) => e.recoveries), 600, { anticipation: 0.8, workRate: 0.4 });
  }
  z('GK', fp((e) => Number(e.expected_goals_conceded) - e.goals_conceded), 900, { reflexes: 0.9, oneOnOnes: 0.8, handling: 0.6, positioning: 0.4 }); z('GK', fp((e) => e.saves), 900, { reflexes: 0.3 });
  const lg2 = Math.log2;
  for (const w of who) {
    const e = out.get(w.id)!, g = goal.get(w.id), a = ast.get(w.id), f = fpl.get(w.id), m = min.get(w.id), at = (v: number | null | undefined) => v ?? 99;
    if (m) { const s = Math.max(-1.6, Math.min(1.8, (m.min / 3 - 2100) / 700)); e.add.stamina = s * 0.8; e.add.naturalFitness = s * 1.3; }
    if (w.sub !== 'Goalkeeper') {
      // 페널티: 넣은 수와 승부차기, 이번 시즌 순번. 한 번도 찬 적이 없으면 높을 근거가 없다
      const s = (g?.pen ?? 0) + (g?.so ?? 0) * 0.5, x = (g?.sx ?? 0) + (f?.penalties_missed ?? 0) * 1.3;
      let p = s > 0 ? 11.8 + 1.35 * lg2(1 + s) - x * 0.7 : x ? 9.5 : NaN; const o = at(f?.penalties_order); if (o === 1) p = Math.max(p || 0, 15 - x * 0.5); else if (o === 2) p = Math.max(p || 0, 13); if (p) e.set.penalties = Math.min(19, p); else e.set.penalties = -12; // 음수는 '이 값을 넘지 않는다'
      let k = g?.fk ? 11.6 + 1.7 * lg2(1 + g.fk) : NaN; const fo = at(f?.direct_freekicks_order); if (fo === 1) k = Math.max(k || 0, 14.5); else if (fo === 2) k = Math.max(k || 0, 13); e.set.freeKicks = k ? Math.min(19, k) : -12;
      let c = a?.cor ? 11 + 1.15 * lg2(1 + a.cor) : NaN; const co = at(f?.corners_and_indirect_freekicks_order); if (co === 1) c = Math.max(c || 0, 14.5); else if (co <= 3) c = Math.max(c || 0, 13); e.set.corners = c ? Math.min(19, c) : -11;
    }
    const cs = cap.get(w.id)?.n ?? 0; if (cs) e.add.leadership = Math.min(4, 0.6 + lg2(1 + cs) * 0.55);
  }
  return out;
}
