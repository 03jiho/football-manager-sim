/** 경기 중 수석코치의 조언. 경기를 읽기만 하고 난수를 쓰지 않으므로 어느 화면에서 불러도 경기에 영향이 없다 */
import { copy } from './ai.ts';
import { H, type Match, type P } from './match.ts';
import { shortName as name } from './names.ts';
import { fit, noIns, slotsOf, type Level, type Tactic } from './tactics.ts';

export interface Tip { key: string; text: string; label: string; /** 급한 정도. 클수록 먼저 */ w: number; tac?: Tactic; sub?: { o: number; i: number } }
interface Mark { t: number; left: number; right: number; oppHigh: number; shots: number; oppXg: number; xg: number }
const up = (v: Level, d: number) => Math.max(1, Math.min(5, v + d)) as Level;
/** 받침에 맞는 조사 */
const j = (w: string, a: string, b: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c % 28 ? a : b); };

export class Coach {
  private log: Mark[] = []; private said = new Map<string, number>(); private last = -999; private seen = -99;
  private me: 0 | 1;
  constructor(me: 0 | 1) { this.me = me; }
  private mark(m: Match): Mark {
    const A = m.sides[this.me], B = m.sides[1 - this.me]; let left = 0, right = 0;
    // 상대 기준 오른쪽이 우리 왼쪽이다
    for (const g of B.segs) for (const p of g.passes) if (p.ok && p.tx > 74) { if (p.ty > H - 20) left++; else if (p.ty < 20) right++; }
    return { t: m.t, left, right, oppHigh: B.st.high, shots: A.st.shots, oppXg: B.st.xg, xg: A.st.xg };
  }
  /** 지금 할 말. 없으면 null. 같은 말은 부상이 아니면 한 번만 하고, 어떤 말이든 6분은 쉰다 */
  look(m: Match): Tip | null {
    if (m.over || m.t < 300 || m.t - this.seen < 10 && m.t >= this.seen) return null; this.seen = m.t; const now = this.mark(m), prev = this.log.at(-1); if (!prev || now.t - prev.t >= 60) this.log.push(now);
    const tips = this.tips(m, now).filter((k) => m.t - (this.said.get(k.key) ?? -9999) > (k.w >= 10 ? 240 : 9000)).sort((a, b) => b.w - a.w), k = tips[0]; if (!k || (m.t - this.last < 360 && k.w < 9)) return null;
    this.said.set(k.key, m.t); this.last = m.t; return k;
  }
  private tips(m: Match, now: Mark): Tip[] {
    const A = m.sides[this.me], B = m.sides[1 - this.me], T = A.tac, out: Tip[] = [], min = m.t / 60, diff = A.st.goals - B.st.goals, on = A.ps.filter((p) => !p.off), old = [...this.log].reverse().find((q) => now.t - q.t >= 840) ?? this.log[0] ?? now, span = now.t - old.t;
    const tac = (f: (t: Tactic) => void) => { const t = copy(T); f(t); return t; };
    const swap = (p: P) => { const gk = p === A.ps[0], b = [...A.bench].filter((d) => !A.wait.some((q) => q.i === d.id) && (d.sub === 'Goalkeeper') === gk).sort((x, y) => y.ca * fit(y, p.role) - x.ca * fit(x, p.role))[0]; return b && m.canSub(A) && !A.wait.some((q) => q.o === p.d.id) && fit(b, p.role) > 0.6 ? b : null; };
    const change = (key: string, w: number, p: P, why: string) => { const b = swap(p); if (b) out.push({ key, w, text: `${why} ${j(name(b), '으로', '로').replace(/([가-힣])으로$/, (q, c: string) => ((c.charCodeAt(0) - 0xac00) % 28 === 8 ? c + '로' : q))} 바꾸시죠.`, label: `${name(b)} 투입`, sub: { o: p.d.id, i: b.id } }); };
    for (const p of on) if (p.hurt === 2) change('hurt' + p.d.id, 10, p, `${j(name(p.d), '이', '가')} 더 뛸 수 없습니다.`); else if (p.hurt === 1) change('hurt' + p.d.id, 6, p, `${j(name(p.d), '이', '가')} 다리를 절뚝거립니다.`);
    if (min > 54) { const tired = on.filter((p) => p !== A.ps[0] && p.energy < 64).sort((a, b) => a.energy - b.energy)[0]; if (tired) change('tired' + tired.d.id, 4 + (64 - tired.energy) * 0.1, tired, `${j(name(tired.d), '이', '가')} 발이 무거워졌습니다.`); }
    const risky = on.find((p) => p.cards === 1 && p.rating < 6.6 && T.out.tackle >= 4); if (risky && min < 80) out.push({ key: 'card', w: 5, text: `${name(risky.d)}에게 경고가 있습니다. 퇴장당하지 않도록 태클을 줄이게 하시죠.`, label: '태클 줄이기', tac: tac((t) => { t.out.tackle = 2; }) });
    if (B.ps.some((p) => p.off) && diff <= 0 && T.mentality < 4) out.push({ key: 'man', w: 8, text: '상대가 한 명 적습니다. 경기장을 넓게 쓰면서 밀어붙이시죠.', label: '넓게 밀어붙이기', tac: tac((t) => { t.mentality = up(t.mentality, 1); t.in.width = 5; }) });
    if (span >= 600) {
      const L = now.left - old.left, R = now.right - old.right, side = L >= 9 && L > R * 1.6 ? -1 : R >= 9 && R > L * 1.6 ? 1 : 0;
      if (side) { // 그쪽에서 가장 높은 측면 선수를 내린다
        const S = slotsOf(T, 'out'), i = S.map((q, k) => [q, k] as const).filter(([q, k]) => /^[LR]W$/.test(q[0]) && Math.sign(q[2]) === side && !A.ps[k + 1].off)[0]?.[1], w = side < 0 ? '왼쪽' : '오른쪽';
        if (i !== undefined && T.players[A.ps[i + 1].d.id]?.outRole !== 'tw') { const p = A.ps[i + 1]; out.push({ key: 'flank' + side, w: 6, text: `${w} 측면이 자꾸 뚫립니다. ${j(name(p.d), '을', '를')} 내려서 수비에 가담시키시죠.`, label: `${name(p.d)} 수비 가담`, tac: tac((t) => { (t.players[p.d.id] ??= noIns()).outRole = 'tw'; }) }); }
        else if (T.out.width < 5) out.push({ key: 'wide' + side, w: 5, text: `상대가 ${w}으로 계속 공격합니다. 수비 폭을 조금 넓히시죠.`, label: '수비 폭 넓히기', tac: tac((t) => { t.out.width = up(t.out.width, 1); }) });
      }
      if (now.oppHigh - old.oppHigh >= 5 && T.in.direct < 5) out.push({ key: 'press', w: 6, text: '후방 빌드업이 자꾸 끊깁니다. 길게 때려서 압박을 넘기시죠.', label: '더 길게 패스하기', tac: tac((t) => { t.in.direct = up(t.in.direct, 1); if (t.in.keeper === 'short') t.in.keeper = 'auto'; }) });
      if (now.oppXg - old.oppXg > 0.7 && T.out.line >= 4) out.push({ key: 'line', w: 7, text: '뒷공간이 계속 열립니다. 수비 라인을 한 단계 내리시죠.', label: '수비 라인 내리기', tac: tac((t) => { t.out.line = up(t.out.line, -1); }) });
      const pos = A.st.poss / (A.st.poss + B.st.poss || 1); if (pos > 0.55 && now.shots - old.shots <= 1 && diff <= 0) out.push(T.in.width < 5 ? { key: 'stuck', w: 4.5, text: '최근 들어 슛이 뜸합니다. 공은 우리가 쥐고 있으니 더 넓게 벌려 공간을 만드시죠.', label: '공격 폭 넓히기', tac: tac((t) => { t.in.width = 5; }) } : { key: 'stuck2', w: 4.5, text: '상대가 완전히 내려앉았습니다. 중거리 슛으로 끌어내시죠.', label: '슛 늘리기', tac: tac((t) => { t.in.shoot = up(t.in.shoot, 1); }) });
      if (now.oppXg - old.oppXg < 0.15 && now.xg - old.xg > 0.6 && diff <= 0) out.push({ key: 'good', w: 3.5, text: '흐름은 우리 쪽입니다. 침투를 늘려 골로 마무리하시죠.', label: '침투 늘리기', tac: tac((t) => { t.in.runs = up(t.in.runs, 1); }) });
    }
    if (diff < 0 && min > 62 && T.mentality < 5) out.push({ key: min > 80 ? 'last' : 'chase', w: min > 80 ? 8 : 5.5, text: min > 80 ? '시간이 없습니다. 라인 다 올리고 총공세로 가시죠.' : '이대로면 집니다. 이제 더 공격적으로 나가시죠.', label: min > 80 ? '총공세' : '더 공격적으로', tac: tac((t) => { t.mentality = min > 80 ? 5 : up(t.mentality, 1); t.in.waste = false; }) });
    if (diff === 1 && min > 78 && T.mentality > 2) out.push({ key: 'hold', w: 6.5, text: '한 골 차 리드입니다. 라인을 내리고 지키는 쪽으로 가시죠.', label: '점수 지키기', tac: tac((t) => { t.mentality = 2; t.in.waste = true; t.trans.win = 'hold'; }) });
    return out;
  }
}
