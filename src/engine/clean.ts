/** 상대가 보낸 전술을 그대로 믿지 않고 아는 값만 골라 담는다. 두 화면이 같은 결과를 내야 하므로 순수 함수다 */
import { DUTIES, type Duty } from './duty.ts';
import { FOE_MAX, FOES, IN_ROLES, neutral, noIns, OUT_ROLES, SHAPES, type Shape, type Tactic } from './tactics.ts';
const has = (o: object, k: unknown): k is string => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const roles = (sets: Record<string, Record<string, unknown>>) => new Set(Object.values(sets).flatMap((s) => Object.keys(s))), INR = roles(IN_ROLES), OUTR = roles(OUT_ROLES);
export function clean(raw: unknown, ids: Set<number>, foes: Set<number>): Tactic {
  const t = neutral(), r = (raw && typeof raw === 'object' ? raw : {}) as any;
  const pick = (to: any, from: any, k: string) => { const v = from?.[k], d = to[k]; if (typeof d === 'number') { if (Number.isInteger(v) && v >= 1 && v <= 5) to[k] = v; } else if (typeof d === 'boolean' && typeof v === 'boolean') to[k] = v; };
  const one = (to: any, from: any, k: string, opts: string[]) => { if (opts.includes(from?.[k])) to[k] = from[k]; };
  const shape = (v: unknown, d: Shape): Shape => (has(SHAPES, v) ? (v as Shape) : d);
  t.base = shape(r.base, t.base); pick(t, r, 'mentality'); t.in.shape = shape(r.in?.shape, t.base); t.out.shape = shape(r.out?.shape, t.base);
  for (const k of ['direct', 'tempo', 'width', 'runs', 'cross', 'shoot', 'dribble', 'waste']) pick(t.in, r.in, k);
  for (const k of ['line', 'pressLine', 'intensity', 'width', 'tackle', 'trap']) pick(t.out, r.out, k);
  one(t.in, r.in, 'keeper', ['short', 'auto', 'long']); one(t.in, r.in, 'focus', ['none', 'left', 'center', 'right']); one(t.in, r.in, 'ball', ['low', 'mix', 'high']); one(t.out, r.out, 'marking', ['zone', 'man']);
  one(t.trans, r.trans, 'win', ['counter', 'balanced', 'hold']); one(t.trans, r.trans, 'loss', ['press', 'balanced', 'regroup']);
  for (const ph of ['in', 'out'] as const) for (let i = 0; i < 10; i++) { const p = r.pos?.[ph]?.[i]; if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) t.pos[ph][i] = [Math.max(0, Math.min(1, p[0])), Math.max(-1, Math.min(1, p[1]))]; }
  const tri = (v: unknown) => (v === -1 || v === 1 ? v : 0) as -1 | 0 | 1;
  for (const id of ids) {
    const p = r.players?.[id]; if (!p || typeof p !== 'object') continue; const n = noIns();
    for (const k of ['forward', 'wide', 'dribble', 'shoot', 'risk'] as const) n.in[k] = tri(p.in?.[k]);
    for (const k of ['press', 'drop'] as const) n.out[k] = tri(p.out?.[k]);
    if (foes.has(p.out?.mark)) n.out.mark = p.out.mark; if (INR.has(p.inRole)) n.inRole = p.inRole; if (OUTR.has(p.outRole)) n.outRole = p.outRole; t.players[id] = n;
  }
  if (r.roles && typeof r.roles === 'object') { const list = (v: unknown, ok: Set<string>) => Array.from({ length: 11 }, (_, i) => { const k = Array.isArray(v) ? v[i] : ''; return ok.has(k) ? (k as string) : ''; }); t.roles = { in: list(r.roles.in, INR), out: list(r.roles.out, OUTR) }; }
  if (r.foes && typeof r.foes === 'object') { const o: NonNullable<Tactic['foes']> = {}; for (const id of [...foes].sort((a, b) => a - b)) { const f = r.foes[id]; if (!f || typeof f !== 'object' || Object.keys(o).length >= FOE_MAX) continue; const g: Record<string, boolean> = {}; for (const k in FOES) if (f[k] === true) g[k] = true; if (Object.keys(g).length) o[id] = g; } if (Object.keys(o).length) t.foes = o; }
  const duty: Partial<Record<Duty, number>> = {}; for (const k of Object.keys(DUTIES) as Duty[]) if (ids.has(r.duty?.[k])) duty[k] = r.duty[k]; if (Object.keys(duty).length) t.duty = duty;
  return t;
}
