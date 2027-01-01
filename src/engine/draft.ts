/**
 * 셔플 드래프트. 20명씩 든 묶음 두 개를 하나씩 들고, 동시에 한 명을 뽑은 뒤 묶음을 맞바꾼다.
 * 서버는 누가 몇 번을 골랐는지만 모으고, 묶음과 명단은 두 화면이 같은 시드로 똑같이 계산한다.
 */
import { bestEleven, type PlayerData, type TeamData } from './match.ts';
import { fit, neutral, SHAPES, suggest, type Role, type Shape, type Tactic } from './tactics.ts';
import type { Draft, Pool } from '../net/room.ts';

export const POOL_INFO: Record<Pool, { name: string; desc: string }> = {
  mix: { name: '고르게', desc: '주전부터 후보까지 리그 전체에서 섞습니다' }, star: { name: '스타', desc: '자리마다 능력이 가장 높은 선수들만 나옵니다' },
  young: { name: '유망주', desc: '만 22세 이하 위주로 나옵니다' }, old: { name: '베테랑', desc: '만 29세 이상 위주로 나옵니다' },
};
/** 골키퍼는 두 명까지만 뽑을 수 있다. 묶음마다 셋씩 들어 있어서 어느 쪽도 골키퍼를 못 구하는 일이 없다 */
export const GK_MAX = 2, SET = 20;
/** 묶음 하나에 들어가는 자리별 인원 */
const MAKE: [string[], number][] = [[['Goalkeeper'], 3], [['Centre-Back'], 3], [['Left-Back'], 2], [['Right-Back'], 2], [['Defensive Midfield', 'Central Midfield'], 3], [['Attacking Midfield', 'Second Striker'], 1], [['Left Winger', 'Left Midfield'], 2], [['Right Winger', 'Right Midfield'], 2], [['Centre-Forward'], 2]];
const isGk = (p: PlayerData) => p.sub === 'Goalkeeper';
const rng = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** 자리마다 비슷한 선수끼리 둘씩 짝지어, 그때까지 약한 묶음에 나은 쪽을 준다. 그래야 어느 묶음을 먼저 들어도 비슷하다 */
export function sets(all: TeamData[], seed: number, pool: Pool): [PlayerData[], PlayerData[]] {
  const R = rng(seed), out: [PlayerData[], PlayerData[]] = [[], []], P = all.flatMap((t) => t.players), flip = R() < 0.5 ? 0 : 1, sum = [0, 0];
  for (const [subs, n] of MAKE) {
    const need = n * 2, can = P.filter((p) => subs.includes(p.sub)).sort((a, b) => b.ca - a.ca || a.id - b.id), room = Math.max(need, Math.min(can.length, Math.ceil(need * 2.2)));
    // 나이 조건에 맞는 선수가 모자란 자리는 나이가 가까운 선수로 채운다
    const from = pool === 'mix' ? can : pool === 'star' ? can.slice(0, room) : (() => { const ok = can.filter((p) => (pool === 'young' ? p.dob > '2004-01-01' : p.dob <= '1998-01-01')); return ok.length >= room ? ok : [...can].sort((a, b) => (pool === 'young' ? (a.dob < b.dob ? 1 : -1) : a.dob < b.dob ? -1 : 1) || a.id - b.id).slice(0, room); })();
    const left = [...from], got: PlayerData[] = []; while (got.length < need) got.push(left.splice(Math.floor(R() * left.length), 1)[0]);
    got.sort((a, b) => b.ca - a.ca || a.id - b.id); for (let i = 0; i < need; i += 2) { const hi = sum[0] === sum[1] ? flip : sum[0] < sum[1] ? 0 : 1; [got[i], got[i + 1]].forEach((p, k) => { const t = k ? 1 - hi : hi; out[t].push(p); sum[t] += p.ca; }); }
  }
  return out;
}
/** 지금 뽑을 수 있는 선수인가. 마지막 차례까지 골키퍼가 없으면 골키퍼만 된다 */
export function allowed(squad: PlayerData[], p: PlayerData, size: number): boolean { const gk = squad.filter(isGk).length; return isGk(p) ? gk < GK_MAX : gk > 0 || size - squad.length > 1; }
const NEEDS: Shape[] = ['4-3-3', '4-2-3-1', '4-4-2', '3-4-3', '3-5-2'];
/** 뽑은 선수로 채울 수 있는 가장 좋은 대형 */
export function bestShape(squad: PlayerData[]): Shape {
  let top: Shape = '4-3-3', best = -1; if (squad.length < 11) return top;
  for (const s of NEEDS) { const l = bestEleven(squad, s), v = l.reduce((a, p, i) => a + p.ca * (0.35 + 0.65 * fit(p, i ? SHAPES[s][i - 1][0] : 'GK')), 0); if (v > best + 1e-9) { best = v; top = s; } } return top;
}
/** 이 선수가 지금 명단에 얼마나 도움이 되나. 이미 찬 자리면 낮다 */
export function worth(squad: PlayerData[], p: PlayerData, size: number): number {
  if (isGk(p)) return squad.some(isGk) ? p.ca * 0.35 : p.ca * (0.8 + 0.35 * (squad.length / size));
  const cap: [Role[], number][] = [[['CB'], 3], [['LB'], 1], [['RB'], 1], [['DM', 'CM'], 3], [['AM', 'LW', 'RW'], 3], [['ST'], 2]]; let v = 0;
  for (const [rs, n] of cap) { const g = (q: PlayerData) => Math.max(...rs.map((r) => fit(q, r))), have = squad.filter((q) => !isGk(q) && g(q) >= 0.85).length; v = Math.max(v, p.ca * g(p) * (have < n ? 1.12 : have === n ? 0.85 : 0.68)); } return v;
}
export const suggestPick = (set: PlayerData[], squad: PlayerData[], size: number) => set.filter((p) => allowed(squad, p, size)).sort((a, b) => worth(squad, b, size) - worth(squad, a, size) || a.id - b.id)[0];

export interface Board { /** 지금 각자 들고 있는 묶음 */ sets: [PlayerData[], PlayerData[]]; squads: [PlayerData[], PlayerData[]]; round: number; /** 시간이 지나 자동으로 뽑힌 차례 */ auto: [boolean, boolean][]; done: boolean }
/** 지금까지의 지명을 처음부터 다시 계산한다. 자리는 드래프트를 시작할 때의 홈, 원정 순서다 */
export function replay(all: TeamData[], d: Pick<Draft, 'seed' | 'pool' | 'size' | 'picks'>): Board {
  const S = sets(all, d.seed, d.pool), squads: [PlayerData[], PlayerData[]] = [[], []], n = Math.min(d.size, d.picks[0].length, d.picks[1].length), auto: [boolean, boolean][] = [];
  for (let r = 0; r < n; r++) auto.push([0, 1].map((t) => {
    const set = S[(r + t) % 2], own = squads[t], want = set.find((p) => p.id === d.picks[t][r]), ok = !!want && allowed(own, want, d.size), p = ok ? want : suggestPick(set, own, d.size);
    own.push(p); set.splice(set.indexOf(p), 1); return !ok;
  }) as [boolean, boolean]);
  return { sets: [S[n % 2], S[(n + 1) % 2]], squads, round: n, auto, done: n >= d.size };
}
/** 등번호가 겹치면 뒤에 뽑힌 선수가 비어 있는 번호를 받는다 */
export function numbered(squad: PlayerData[]): PlayerData[] {
  const used = new Set<number>(); return squad.map((p) => { let no = p.no; if (!no || used.has(no)) for (no = 12; used.has(no) || squad.some((q) => q.no === no); no++); used.add(no); return { ...p, no, prev: undefined }; });
}
/** 뽑은 선수로 만든 팀. 구단에서는 유니폼과 문장만 빌린다 */
export const draftTeam = (club: TeamData, squad: PlayerData[], name: string): TeamData => ({ id: club.id, name, short: name.replace(/ 팀$/, '').slice(0, 6), players: numbered(squad), draft: true });
/** 특정 감독의 색이 없는 기본 전술을 명단에 맞는 대형으로. 세기는 스무 감독의 평균에 맞춘다. 중립값 그대로 두면 슛과 골이 구단 경기의 절반으로 준다 */
export function draftTactic(squad: PlayerData[]): Tactic {
  const t = neutral(), s = bestShape(squad); t.base = s; t.in.shape = s; t.out.shape = ({ '4-3-3': '4-1-4-1', '4-2-3-1': '4-4-2', '4-4-2': '4-4-2', '3-4-3': '5-4-1', '3-5-2': '5-3-2' } as Partial<Record<Shape, Shape>>)[s] ?? s; Object.assign(t.in, { tempo: 4, width: 4, runs: 4 }); Object.assign(t.out, { line: 4, pressLine: 4, intensity: 4 }); t.trans = { win: 'counter', loss: 'press' };
  t.roles = { in: suggest(t, 'in'), out: suggest(t, 'out') }; return t;
}
/** 11명을 짜기에 아직 모자란 자리 */
export function missing(squad: PlayerData[]): string[] {
  const n = (...r: Role[]) => squad.filter((p) => r.some((k) => fit(p, k) >= 0.85)).length, out: string[] = [];
  if (!n('GK')) out.push('골키퍼'); if (n('CB') < 2) out.push('센터백'); if (!n('LB')) out.push('왼쪽 풀백'); if (!n('RB')) out.push('오른쪽 풀백'); if (n('DM', 'CM') < 2) out.push('중앙 미드필더'); if (!n('LW', 'RW')) out.push('윙어'); if (!n('ST')) out.push('스트라이커'); return out;
}
/** 명단이 어디까지 찼는지: 골키퍼, 수비, 미드필더, 공격 */
export const LINES = ['골키퍼', '수비수', '미드필더', '공격수'] as const;
export const lineOfPlayer = (p: PlayerData) => (isGk(p) ? 0 : /Back/.test(p.sub) ? 1 : /Midfield/.test(p.sub) && !/Left|Right/.test(p.sub) ? 2 : 3);
