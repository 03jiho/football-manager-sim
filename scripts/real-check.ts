// 경기 안의 수치를 공개된 실측 자료와 견준다. 사용: node scripts/real-check.ts [경기 수] [계수 JSON]
import { readFileSync } from 'node:fs';
import { DT, H, K, Match, Side, W } from '../src/engine/match.ts';
import { MANAGERS } from '../src/engine/managers.ts';
import type { TeamData } from '../src/engine/match.ts';
const T: TeamData[] = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')), N = Number(process.argv[2] ?? 12); if (process.argv[3]) Object.assign(K, JSON.parse(process.argv[3]));
const c: Record<string, number> = {}, add = (k: string, v = 1) => { c[k] = (c[k] ?? 0) + v; }; const hold: number[] = [], shotD: number[] = [], gaps: number[] = [];
for (let n = 0; n < N; n++) {
  const a = T[(n * 7) % 20], b = T[(n * 7 + 1 + (n % 18)) % 20], m = new Match(new Side(a, MANAGERS[a.id]().tactic), new Side(b, MANAGERS[b.id]().tactic), 3000 + n); // eslint-disable-line
  const fx = (t: number, x: number) => (t ? W - x : x); let own: unknown = null, ot = -1, since = 0, seq = { t: -1, at: 0, x: 0, n: 0, end: 0 }, was: unknown = null, shots = 0;
  const close = (t: number) => { if (seq.t < 0) return; const d = t - seq.at; if (seq.n >= 1) { add('seq'); add('seqT', d); add('seqP', seq.n); add('seqX', seq.end - seq.x); if (seq.n >= 9) add('ten'); } seq.t = -1; };
  while (!m.over) {
    m.step(); const o = m.owner as { x: number; y: number } | null, f = m.flight as { team: number; x0: number; y0: number; tx: number; ty: number; len: number; speed: number; air: boolean; shot: unknown; to: number } | null;
    if (m.dead) { close(m.t); own = null; was = null; continue; } add('live', DT);
    if (o !== own) { if (own && since > 0) hold.push(since); own = o; since = 0; } if (o) { since += DT; ot = m.ot; if (seq.t !== ot) { close(m.t); seq = { t: ot, at: m.t, x: fx(ot, o.x), n: 0, end: 0 }; } seq.end = fx(ot, o.x); }
    if (f && f !== was) { const d = Math.hypot(f.tx - f.x0, f.ty - f.y0); if (f.shot) { shots++; shotD.push(Math.hypot(W - fx(f.team, f.x0), f.y0 - H / 2)); if (W - fx(f.team, f.x0) > 16.5 || Math.abs(f.y0 - H / 2) > 20.16) add('far'); } else if (f.to >= 0) { add('pass'); if (d < 15) add('short'); else if (d < 30) add('mid'); else add('long'); if (fx(f.team, f.tx) > fx(f.team, f.x0) + 2) add('fwd'); else if (fx(f.team, f.tx) < fx(f.team, f.x0) - 2) add('back'); if (!f.air) { add('gs', f.speed); add('gn'); } seq.n++; } } was = f;
    if (m.tickN % 5 === 0) { const x = fx(m.poss, m.ball.x); add('third'); if (x > 70) add('t3'); else if (x < 35) add('t1'); for (const t of [0, 1]) { const ps = m.sides[t].ps.slice(1).filter((p) => !p.out), xs = ps.map((p) => fx(t, p.x)).sort((p, q) => p - q), ys = ps.map((p) => p.y); const io = t === m.poss ? 'in' : 'out'; add('n' + io); add('len' + io, xs.at(-1)! - xs[0]); add('wid' + io, Math.max(...ys) - Math.min(...ys)); add('line' + io, xs[0]); if (io === 'out') gaps.push(Math.min(...ps.map((p) => Math.hypot(p.x - m.ball.x, p.y - m.ball.y)))); } }
  }
  add('shots', shots);
}
const row = (k: string, v: number, lo: number, hi: number, note: string) => console.log(`${v >= lo && v <= hi ? '통과' : '벗어남'}\t${k}\t${v.toFixed(2)}\t(${lo}~${hi}) ${note}`), med = (l: number[]) => l.sort((p, q) => p - q)[l.length >> 1];
row('공격 한 번의 길이(초)', c.seqT / c.seq, 8, 12.5, '[자료 9.6~10.4, Opta 24/25~25/26]'); row('공격 한 번에 나아간 거리 m', c.seqX / c.seq, 8, 17, '[자료 12.6, Opta 24/25]'); row('앞으로 나가는 속도 m/s', c.seqX / c.seqT, 0.9, 2.1, '[자료 1.46~2.02, Opta]'); row('공격 한 번의 패스 수', c.seqP / c.seq, 2.6, 4.8, '[추정]'); row('패스 열 번 넘는 공격(팀당)', c.ten / N / 2, 5, 18, '[추정]');
row('짧은 패스%(15m 미만)', (100 * c.short) / c.pass, 40, 62, '[추정]'); row('중간 패스%(15~30m)', (100 * c.mid) / c.pass, 28, 46, '[추정]'); row('긴 패스%(30m 이상)', (100 * c.long) / c.pass, 7, 15, '[추정]'); row('앞으로 가는 패스%', (100 * c.fwd) / c.pass, 30, 50, '[추정]'); row('뒤로 가는 패스%', (100 * c.back) / c.pass, 15, 38, '[추정]'); row('땅볼 패스 속도 m/s', c.gs / c.gn, 10, 17, '[추정]');
row('공 잡고 있는 시간 중앙값(초)', med(hold), 0.8, 2.6, '[추정]'); row('공 잡고 있는 시간 상위 5%(초)', hold.sort((p, q) => p - q)[Math.floor(hold.length * 0.95)], 2.5, 7, '[추정]'); row('공 가진 선수와 가장 가까운 수비 m', med(gaps), 2, 6, '[추정]');
row('슛 거리 중앙값 m', med(shotD), 12.5, 18.5, '[추정]'); row('박스 밖 슛%', (100 * c.far) / c.shots, 28, 42, '[추정]'); row('상대 진영 1/3에 있던 시간%', (100 * c.t3) / c.third, 20, 36, '[추정]'); row('자기 진영 1/3에 있던 시간%', (100 * c.t1) / c.third, 20, 38, '[추정]');
row('공격 팀 길이 m', c.lenin / c.nin, 32, 48, '[자료 38 안팎, 한 팀 12경기]'); row('공격 팀 폭 m', c.widin / c.nin, 42, 56, '[자료 43 안팎, 공격 때 더 넓음]'); row('수비 팀 길이 m', c.lenout / c.nout, 26, 40, '[추정]'); row('수비 팀 폭 m', c.widout / c.nout, 34, 46, '[추정]'); row('수비 라인 높이 m', c.lineout / c.nout, 22, 40, '[추정]');
