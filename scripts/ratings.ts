// 능력치는 전부 추정값: 몸값, 나이, 출전, 키와 포지션 틀로 바탕을 잡고, 실제 기록(evidence.ts)과 직접 적은 특징(known.ts)을 얹는다
import { GKS, MENTAL, PHYS, TECH, type Attr, type Attrs } from '../src/engine/attrs.ts';
import type { Evidence } from './evidence.ts';
export interface RawPlayer { id: number; sub: string; foot: string; h: number; dob: string; mv: number; hmv: number; caps: number; min: number; g: number; a: number; y: number }

type T = Partial<Record<Attr, number>>;
const CB: T = { heading: 4, marking: 4, tackling: 4, positioning: 4, strength: 4, jumping: 4, bravery: 3, anticipation: 2, concentration: 2, aggression: 2, finishing: -7, crossing: -6, dribbling: -4, longShots: -5, flair: -5, offTheBall: -5, corners: -8, freeKicks: -7, penalties: -6, vision: -2, technique: -2 };
const FB: T = { crossing: 2, tackling: 2, marking: 1, stamina: 4, pace: 3, acceleration: 3, workRate: 3, positioning: 1, finishing: -6, heading: -3, longShots: -4, jumping: -2, strength: -1, freeKicks: -5, penalties: -6, flair: -2 };
const DM: T = { tackling: 3, passing: 3, positioning: 3, anticipation: 3, decisions: 3, teamwork: 3, stamina: 2, concentration: 2, marking: 1, finishing: -6, crossing: -4, pace: -2, corners: -4, penalties: -4, heading: -1 };
const CM: T = { passing: 3, decisions: 2, stamina: 3, workRate: 3, teamwork: 2, firstTouch: 2, technique: 1, vision: 2, finishing: -3, heading: -4, marking: -2, corners: -2, jumping: -3 };
const AM: T = { passing: 3, vision: 4, technique: 3, firstTouch: 3, dribbling: 2, flair: 3, offTheBall: 2, composure: 1, longShots: 1, tackling: -6, marking: -7, heading: -5, positioning: -5, strength: -3, jumping: -4, bravery: -3 };
const WG: T = { dribbling: 4, pace: 4, acceleration: 4, crossing: 2, technique: 2, flair: 3, offTheBall: 2, agility: 3, finishing: 1, tackling: -6, marking: -7, heading: -5, positioning: -6, strength: -3, jumping: -4, bravery: -2 };
const ST: T = { finishing: 5, offTheBall: 4, composure: 3, heading: 2, strength: 2, anticipation: 2, firstTouch: 1, penalties: 3, tackling: -8, marking: -9, positioning: -8, crossing: -4, corners: -6, freeKicks: -3, passing: -2, vision: -1 };
const GK: T = { positioning: 3, concentration: 3, anticipation: 1, decisions: 1, agility: 3, finishing: -12, dribbling: -10, crossing: -11, heading: -11, tackling: -11, marking: -10, longShots: -11, offTheBall: -11, corners: -11, freeKicks: -9, longThrows: -8, penalties: -8, stamina: -5, pace: -4, technique: -5, flair: -5, workRate: -4, passing: -3, firstTouch: -3 };
const TPL: Record<string, T> = { 'Centre-Back': CB, 'Left-Back': FB, 'Right-Back': FB, 'Defensive Midfield': DM, 'Central Midfield': CM, 'Left Midfield': WG, 'Right Midfield': WG, 'Attacking Midfield': AM, 'Second Striker': AM, 'Left Winger': WG, 'Right Winger': WG, 'Centre-Forward': ST, Goalkeeper: GK };

const mean = (l: number[]) => l.reduce((a, v) => a + v, 0) / l.length;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** 선수·항목마다 늘 같은 -1..1 값 (개성) */
const hash = (id: number, k: string) => { let h = id ^ 0x9e3779b9; for (const c of k) h = Math.imul(h ^ c.charCodeAt(0), 0x5bd1e995); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return ((h >>> 0) / 2 ** 32) * 2 - 1; };

/** 공개된 다른 게임의 수치. ca/pa: FM27 전체 능력과 잠재력, top: 전체 능력의 상한, fc: FC 27의 여섯 항목, one: FC 27 한 항목 */
/** FM27에 없는 선수는 우리 추정치가 평균 8점쯤 후하므로 같은 만큼 낮춘다(rate 안) */
export interface Ref { ca?: number; pa?: number; top?: number; fc?: number[]; one?: Partial<Attrs> }
/** FC 27(1~99)을 우리 척도(1~20)로: 50→8.5, 70→13.5, 90→18.5 */
const from99 = (v: number) => clamp(8.5 + (v - 50) * 0.25, 1, 20);
const SIX: Attr[][] = [['pace', 'acceleration'], ['finishing', 'longShots', 'composure'], ['passing', 'vision', 'crossing'], ['dribbling', 'technique', 'firstTouch', 'balance'], ['tackling', 'marking', 'positioning'], ['strength', 'stamina', 'jumping']], SIX_GK: Attr[][] = [['oneOnOnes'], ['handling'], ['kicking'], ['reflexes'], ['pace'], ['positioning']];
export function rate(r: RawPlayer, ev?: Evidence, known?: Partial<Attrs>, fix = 0, ref: Ref = {}) {
  const age = (Date.parse('2026-12-30') - Date.parse(r.dob)) / 31557600000;
  const gk = r.sub === 'Goalkeeper';
  // 몸값은 나이가 들수록 실력보다 빨리 떨어진다
  const old = Math.max(0, age - (gk ? 29 : 27));
  const young = Math.max(0, 23 - age);
  const adj = Math.max(r.mv * Math.exp(old * 0.24) * Math.exp(-young * 0.16), r.hmv * Math.exp(-old * 0.12) * (age > 27 ? 0.55 : 0.4)) * (gk ? 2.2 : 1);
  const play = clamp((r.min - 1500) / 2500, -0.6, 0.6) * 5;
  const raw0 = 92 + 38 * Math.log10(adj / 1e6) + play, own = Math.round(clamp(raw0 < 152 ? 152 - (152 - raw0) * 0.6 : raw0, 60, 192)) + fix, ca = ref.ca ?? Math.min(ref.top ?? 200, own - Math.round(clamp((own - 100) * 0.25, 0, 9))); // 몸값이 낮은 쪽은 실력보다 값이 더 가파르게 떨어진다. 1부에서 뛰는 선수들의 차이로 좁힌다
  const room = age < 24 ? (24 - age) * 6 + 6 : age < 27 ? (27 - age) * 2.5 : 0;
  const paMin = ref.pa ? Math.max(ca, ref.pa - (age < 20 ? 8 : 2)) : Math.round(clamp(ca + room * 0.5, ca, 197)), paMax = ref.pa ? Math.min(199, ref.pa + (age < 20 ? 8 : 2)) : Math.round(clamp(ca + room * 1.3, ca, 199));
  const base = 4.6 + (ca - 60) * 0.082; // CA 60→4.6, 180→14.4
  const t = TPL[r.sub] ?? CM;
  const p90 = r.min > 600 ? 90 / r.min : 0;
  const a = {} as Attrs;
  for (const k of [...TECH, ...MENTAL, ...PHYS]) a[k] = base + (t[k] ?? 0) + (ev?.add[k] ?? 0) + hash(r.id, k) * (!ev ? 2.1 : ev.add[k] !== undefined ? 1 : 1.5); // 근거가 있는 항목은 개성을 줄인다
  if (p90 && !gk && !ev) {
    const exp = r.sub === 'Centre-Forward' ? 0.42 : /Winger|Attacking|Second/.test(r.sub) ? 0.25 : /Midfield/.test(r.sub) ? 0.1 : 0.04;
    const g = clamp((r.g * p90 - exp) * 7, -2.5, 3.5), as = clamp((r.a * p90 - 0.15) * 7, -1.2, 3);
    a.finishing += g; a.offTheBall += g * 0.6; a.composure += g * 0.4; a.vision += as; a.passing += as * 0.5; a.crossing += as * 0.7;
  }
  const dh = r.h - 182;
  a.jumping += dh * 0.22; a.heading += dh * 0.18; a.strength += dh * 0.14; a.agility -= dh * 0.1; a.balance -= dh * 0.1; a.acceleration -= dh * 0.05;
  const slow = Math.max(0, age - 30);
  a.pace -= slow * 0.7; a.acceleration -= slow * 0.7; a.stamina -= slow * 0.4; a.decisions += Math.min(3, Math.max(0, age - 25) * 0.3); a.leadership += clamp((age - 26) * 0.6, -4, 4) + Math.min(2, r.caps / 40);
  if (r.min) a.aggression += clamp((r.y * 90 / Math.max(r.min, 600) - 0.18) * 8, -2, 3);
  for (const k of GKS) a[k] = gk ? base + 2.4 + hash(r.id, k) * (ev ? 1.3 : 2) + (ev?.add[k] ?? 0) : 1 + Math.abs(hash(r.id, k)) * 2;
  if (gk) a.aerial += dh * 0.12 - 1;
  if (ev) for (const [k, v] of Object.entries(ev.set) as [Attr, number][]) a[k] = v < 0 ? Math.min(a[k], -v) : v + hash(r.id, k) * 0.5;
  if (ev) {
    // 하위 리그 기록이 섞여 있으므로, 최고 수준의 기술과 판단은 전체 능력이 받쳐 줄 때만 나온다
    const top = 15.4 + (ca - 140) * 0.09; for (const k of [...TECH, ...MENTAL]) if (ev.set[k] === undefined && !['leadership', 'workRate', 'bravery', 'aggression', 'determination', 'longThrows'].includes(k)) a[k] = Math.min(a[k], top + (k === 'heading' ? 1.2 : 0));
    a.leadership = Math.min(a.leadership, 17); a.longThrows = 11 + (t === FB ? 1.5 : 0) + hash(r.id, 'longThrows') * 2.6 - (gk ? 4 : 0); // 긴 스로인은 실력과 상관이 적다
  }
  // 직접 적은 값은 우리가 계산한 전체 능력(own)을 두고 정한 것이라, FM27과 다르면 기술과 판단을 그만큼 옮긴다
  const lean = clamp((ca - own) * 0.05, -1.6, 1); Object.assign(a, known); if (known) for (const k of [...TECH, ...MENTAL, ...(gk ? GKS : [])]) if (known[k] !== undefined && !['leadership', 'workRate', 'bravery', 'aggression', 'determination', 'longThrows', 'penalties', 'freeKicks', 'corners'].includes(k)) a[k] += lean;
  // 같은 묶음의 평균을 FC 27 쪽으로 옮긴다. 묶음 안의 차이(개성)는 그대로 둔다
  if (ref.fc) (gk ? SIX_GK : SIX).forEach((l, i) => { const d = (from99(ref.fc![i]) - mean(l.map((k) => a[k]))) * 0.6; for (const k of l) a[k] += d; });
  if (ref.one) for (const [k, v] of Object.entries(ref.one) as [Attr, number][]) { a[k] = a[k] * 0.35 + from99(v) * 0.65; if (k === 'pace') a.acceleration = Math.max(a.acceleration, a.pace - 1); }
  for (const k of Object.keys(a) as Attr[]) a[k] = Math.round(clamp(a[k], 1, 20));
  const hidden = Object.fromEntries(['professionalism', 'ambition', 'consistency', 'bigMatches', 'injuryProne'].map((k) => [k, Math.round(11 + hash(r.id, k) * 7)]));
  return { ca, paMin, paMax, pa: Math.round((paMin + paMax) / 2), attrs: a, hidden };
}
