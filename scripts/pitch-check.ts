// 경기장 안 움직임 점검: 뛴 거리와 속도, 급가속, 떨림, 겹침, 공의 움직임, 팀 간격, 멈춤 시간
// 사용: node scripts/pitch-check.ts [경기 수]
import { readFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { DT, H, K, Match, Side, W } from '../src/engine/match.ts';
import { MANAGERS } from '../src/engine/managers.ts';

type C = Record<string, number>;
const add = (c: C, k: string, v = 1) => { c[k] = (c[k] ?? 0) + v; };
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8'));
const GROUP: Record<string, string> = { GK: 'GK', CB: 'CB', RB: 'FB', LB: 'FB', RWB: 'FB', LWB: 'FB', DM: 'DM', CM: 'CM', AM: 'AM', RM: 'WG', LM: 'WG', RW: 'WG', LW: 'WG', ST: 'ST' };

function play(k: number) {
  const c: C = {}, a = T[k % 20], b = T[(k * 7 + 3) % 20 === k % 20 ? (k + 1) % 20 : (k * 7 + 3) % 20], m = new Match(new Side(a, MANAGERS[a.id]().tactic), new Side(b, MANAGERS[b.id]().tactic), 4100 + k * 37), notes: string[] = [];
  const note = (s: string) => { if (notes.length < 14) notes.push(`${a.id}-${b.id} ${Math.floor(m.t / 60)}:${String(Math.floor(m.t % 60)).padStart(2, '0')} ${s}`); };
  type S = { x: number; y: number; vx: number; vy: number; path: number[]; spot: number[][]; top: number }; const st = new Map<number, S>();
  let bx = m.ball.x, by = m.ball.y, bv = [0, 0], free = 0, kind = '', dt0 = 0, hold = 0, holder = -1, lastDead = false, lastHalf = 1;
  while (!m.over) {
    const t0 = m.t; m.step(); const live = !m.dead, both = live && !lastDead && m.half === lastHalf, el = m.t - t0;
    if (live) add(c, 'live', DT);
    for (const s of m.sides) s.ps.forEach((p, i) => {
      if (p.off || p.out) { st.delete(p.d.id); return; } let q = st.get(p.d.id); const v = Math.hypot(p.vx, p.vy), g = i === 0 ? 'GK' : GROUP[p.role] ?? p.role;
      if (!q) { st.set(p.d.id, { x: p.x, y: p.y, vx: p.vx, vy: p.vy, path: [], spot: [], top: 0 }); return; }
      const d = Math.hypot(p.x - q.x, p.y - q.y), u = Math.hypot(q.vx, q.vy), acc = Math.hypot(p.vx - q.vx, p.vy - q.vy) / DT, kmh = (d / DT) * 3.6, who = i === 0 ? 'GK' : 'OUT';
      if (d > 2.4) { add(c, live ? 'jump' : 'jumpDead'); if (both) note(`${p.d.name} ${d.toFixed(1)}m 순간이동`); }
      else { add(c, `km.${who}`, d); add(c, `min.${who}`, DT); if (live) { add(c, `kl.${g}`, d); add(c, `tl.${g}`, DT); } if (kmh > 19.8) add(c, `hsr.${who}`, d); if (kmh > 25.2) add(c, `spr.${who}`, d); if (kmh < 7) add(c, `slow.${who}`, DT); q.top = Math.max(q.top, kmh); }
      if (both) {
        add(c, 'pt'); if (acc > 8) { add(c, 'acc8'); if (acc > 14) { add(c, 'acc14'); note(`${p.d.name} 가속 ${acc.toFixed(0)}`); } }
        if (v > 3.5 && u > 3.5 && (p.vx * q.vx + p.vy * q.vy) / (u * v) < 0) { add(c, 'flip'); note(`${p.d.name} 전력 중 반전`); }
        q.path.push(d); q.spot.push([p.x, p.y]); if (q.path.length > 10) { q.path.shift(); q.spot.shift(); const L = q.path.reduce((z, e) => z + e, 0), D = Math.hypot(p.x - q.spot[0][0], p.y - q.spot[0][1]); if (L > 4 && D < 0.9) { add(c, 'dither'); if (L > 6) note(`${p.d.name} 제자리 왕복 ${L.toFixed(1)}m`); } }
        if (p.x < -1.5 || p.x > W + 1.5 || p.y < -1.5 || p.y > H + 1.5) add(c, 'outside');
      } else { q.path = []; q.spot = []; }
      if (d <= 2.4 && kmh > (c.top ?? 0)) c.top = kmh; q.x = p.x; q.y = p.y; q.vx = p.vx; q.vy = p.vy;
    });
    const all = m.sides.flatMap((s) => s.ps.filter((p) => !p.off && !p.out));
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y) < 0.7) { add(c, live ? 'over' : 'overDead'); if (m.sides[0].ps.includes(all[i]) === m.sides[0].ps.includes(all[j])) add(c, live ? 'mate' : 'mateDead'); }
    if (!live) add(c, 'deadTicks'); else add(c, 'liveTicks');
    const nx = m.ball.x - bx, ny = m.ball.y - by, sp = Math.hypot(nx, ny) / DT, was = Math.hypot(bv[0], bv[1]) / DT, near = Math.min(...all.map((p) => Math.hypot(p.x - m.ball.x, p.y - m.ball.y))), near0 = Math.min(...all.map((p) => Math.hypot(p.x - bx, p.y - by)));
    if (both) {
      c.ball = Math.max(c.ball ?? 0, sp); if (sp > 38) { add(c, 'fast'); note(`공 ${(sp * 3.6).toFixed(0)}km/h`); }
      if (!m.owner && near > 2.5 && near0 > 2.5) { if (sp > was + 3) { add(c, 'push'); note(`아무도 없는데 공이 빨라짐 ${was.toFixed(0)}→${sp.toFixed(0)}`); } if (was > 4 && sp > 2 && (nx * bv[0] + ny * bv[1]) / (sp * was * DT * DT) < 0.5) { add(c, 'bend'); note('아무도 없는데 공이 꺾임'); } }
      if (!m.owner) { free += DT; if (free > 6) { add(c, 'loose'); if (free < 6.3) note(`주인 없는 공 ${free.toFixed(0)}초`); } } else { if (free) { add(c, 'freeN'); add(c, 'freeS', free); } free = 0; }
      const id = m.owner?.d.id ?? -1; if (id >= 0 && id === holder) { hold += DT; if (hold > 8 && m.owner !== m.sides[0].ps[0] && m.owner !== m.sides[1].ps[0]) { add(c, 'holdLong', DT); if (hold < 8.3) { add(c, 'holdN'); add(c, `hold.${m.owner!.role}`); note(`${m.owner!.d.name} 혼자 ${hold.toFixed(0)}초`); } } } else { hold = 0; if (id >= 0) holder = id; }
      m.sides.forEach((s, t) => { const o = s.ps.filter((p, i) => i && !p.off && !p.out), xs = o.map((p) => p.x).sort((x, y) => x - y), ys = o.map((p) => p.y).sort((x, y) => x - y), w = m.poss === t ? 'in' : 'out'; add(c, `len.${w}`, xs.at(-1)! - xs[0]); add(c, `wid.${w}`, ys.at(-1)! - ys[0]); add(c, `n.${w}`); });
    } else { free = 0; hold = 0; }
    if (m.dead && (!lastDead || m.dead.kind !== kind)) { if (lastDead && kind) { add(c, `dN.${kind}`); add(c, `dS.${kind}`, dt0); } kind = m.dead.kind; dt0 = 0; } if (m.dead) dt0 += DT; else if (lastDead && kind) { add(c, `dN.${kind}`); add(c, `dS.${kind}`, dt0); kind = ''; } if (m.dead) add(c, `clk.${m.dead.kind}`, el);
    bv = [nx, ny]; bx = m.ball.x; by = m.ball.y; lastDead = !live; lastHalf = m.half;
  }
  c.matches = 1; return { c, notes };
}

if (!isMainThread) Object.assign(K, workerData.k);
if (!isMainThread) parentPort!.on('message', (k: number) => parentPort!.postMessage(play(k)));
else {
  const N = Number(process.argv[2] ?? 24), c: C = {}, all: string[] = []; let next = 0;
  await Promise.all([0, 1, 2].map(() => new Promise<void>((ok) => { const w = new Worker(new URL(import.meta.url), { workerData: { k: JSON.parse(process.argv[3] ?? '{}') } }), give = () => { if (next < N) w.postMessage(next++); else { void w.terminate(); ok(); } }; w.on('message', (r: { c: C; notes: string[] }) => { for (const k in r.c) if (k === 'top' || k === 'ball') c[k] = Math.max(c[k] ?? 0, r.c[k]); else add(c, k, r.c[k]); all.push(...r.notes); give(); }); w.on('error', (e) => { console.log(e); ok(); }); give(); })));
  const mins = c.live / 60, row = (n: string, v: number, lo: number, hi: number, src = '') => console.log(`${v >= lo && v <= hi ? '통과' : '벗어남'}\t${n}\t${v.toFixed(2)}\t(${lo}~${hi}) ${src}`), f = 1 / N;
  console.log(`${N}경기, 공이 살아 있는 시간 ${(mins / N).toFixed(1)}분`);
  row('필드 선수 뛴 거리 km', (c['km.OUT'] / 1000) * f / 20, 9.5, 12); row('골키퍼 뛴 거리 km', (c['km.GK'] / 1000) * f / 2, 4, 6.5); row('고속 질주 m(19.8km/h 이상)', c['hsr.OUT'] * f / 20, 800, 1490, '[자료 1151±337, Barnes 2014]'); row('전력 질주 m(25.2km/h 이상)', c['spr.OUT'] * f / 20, 210, 490, '[자료 350±139, Barnes 2014]'); row('최고 속도 km/h(골키퍼가 몸을 날린 순간 포함)', c.top, 30, 46); row('걷거나 서 있는 시간 %', (100 * c['slow.OUT']) / c['min.OUT'], 35, 70, '[멈춘 시간을 줄여 보여 주므로 실제보다 낮다]');
  row('분당 급가속(8m/s² 초과)', (c.acc8 ?? 0) / mins, 0, 30); row('분당 불가능한 가속(14m/s² 초과)', (c.acc14 ?? 0) / mins, 0, 1); row('분당 전력 중 반전', (c.flip ?? 0) / mins, 0, 0.3); row('분당 제자리 왕복(틱)', (c.dither ?? 0) / mins, 0, 15); row('경기당 순간이동', (c.jump ?? 0) * f, 0, 0.5); row('경기당 멈춘 동안 순간이동', (c.jumpDead ?? 0) * f, 0, 25);
  row('겹친 쌍(경기 중)', (c.over ?? 0) / c.liveTicks, 0, 0.25); row('같은 팀끼리 겹침(경기 중)', (c.mate ?? 0) / c.liveTicks, 0, 0.03); row('같은 팀끼리 겹침(멈춤)', (c.mateDead ?? 0) / c.deadTicks, 0, 0.08); row('경기장 밖 선수(틱/분)', (c.outside ?? 0) / mins, 0, 6);
  row('공 최고 속도 m/s', c.ball, 26, 38); row('경기당 저절로 빨라지는 공', (c.push ?? 0) * f, 0, 0.3); row('경기당 저절로 꺾이는 공', (c.bend ?? 0) * f, 0, 0.5); row('경기당 오래 방치된 공(초)', (c.loose ?? 0) * DT * f, 0, 6); row('경기당 혼자 8초 넘게 끄는 시간', (c.holdLong ?? 0) * f, 0, 25);
  row('공격 팀 길이 m', c['len.in'] / c['n.in'], 30, 50); row('공격 팀 폭 m', c['wid.in'] / c['n.in'], 40, 58); row('수비 팀 길이 m', c['len.out'] / c['n.out'], 24, 42); row('수비 팀 폭 m', c['wid.out'] / c['n.out'], 32, 48);
  console.log('자리별 분당 뛴 거리 m:', Object.keys(c).filter((k) => k.startsWith('kl.')).map((k) => `${k.slice(3)} ${((c[k] / c['tl.' + k.slice(3)]) * 60).toFixed(0)}`).join(', '));
  console.log('멈춤(화면에서 보이는 초 / 경기 시계 초):', Object.keys(c).filter((k) => k.startsWith('dN.')).map((k) => { const q = k.slice(3); return `${q} ${(c[k] * f).toFixed(1)}회 ${(c['dS.' + q] / c[k]).toFixed(1)}/${((c['clk.' + q] ?? 0) / c[k]).toFixed(0)}`; }).join(', '));
  const key = (s: string) => s.replace(/^\S+ \S+ /, '').replace(/[\d.→]+/g, '#').replace(/^\S.*? (?=(#m 순|가속|전력|제자리|혼자))/, ''); const g = new Map<string, string[]>(); for (const s of all) { const k = key(s); g.set(k, [...(g.get(k) ?? []), s]); } for (const [k, v] of g) console.log(`- ${k} ${v.length}건: ${v.slice(0, 4).join(' | ')}`);
}
