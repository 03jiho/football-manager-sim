/** 홈 화면의 재료: 팀 전력과 이 기기에 남은 내 기록 */
import { CLUBS } from '../engine/clubs.ts';
import type { PlayerData, TeamData } from '../engine/match.ts';

const MID = ['Defensive Midfield', 'Central Midfield'];
/**
 * 별점에 더하는 보정 [공격, 중원, 수비]. 2027-01-01에 세 자료를 같은 잣대로 맞춰 섞었다. 섞는 비율은 직접 정한 값이다.
 * 절반은 베스트 11의 FM 능력치, 4분의 1은 FC 27 팀 능력치(fifauteam.com/best-teams-fc-27),
 * 4분의 1은 18라운드까지의 기대 득점과 기대 실점(fpldave.com/premier-league/table). 경기 계산에는 쓰지 않는다
 */
const SEEN: Record<string, [number, number, number]> = { ars: [-2, -3, -2], liv: [3, 1, -1], avl: [5, -2, 0], bou: [3, 1, 3], bre: [6, 3, -2], bha: [9, 4, 3], che: [-5, 0, -1], cov: [-3, 0, 0], cry: [-2, -5, -5], eve: [-3, 0, -1], ful: [-4, -1, -5], hul: [-2, 0, 2], ips: [-7, -10, -2], lee: [1, 5, 4], mci: [0, 4, 0], mun: [-2, 0, -4], new: [0, 4, 0], nfo: [2, 1, 5], sun: [1, -2, 2], tot: [-2, -1, 6] };
/** 베스트 11을 세 줄로 나눈 평균 능력. 골키퍼는 수비에 넣는다 */
export function power(t: TeamData): [string, number][] {
  const l = (t.xi ?? []).map((id) => t.players.find((p) => p.id === id)).filter((p): p is PlayerData => !!p), back = (p: PlayerData) => p.sub.includes('Back') || p.sub === 'Goalkeeper', mid = (p: PlayerData) => MID.includes(p.sub);
  const [a, m, d] = SEEN[t.id] ?? [0, 0, 0], av = (f: (p: PlayerData) => boolean) => { const q = l.filter(f); return q.length ? q.reduce((s, p) => s + p.ca, 0) / q.length : 0; };
  return [['공격', av((p) => !back(p) && !mid(p)) + a], ['중원', av(mid) + m], ['수비', av(back) + d]];
}

/** 끝난 경기 하나. gf가 내 골 */
export interface Past { k: number; at: number; me: string; foe: string; gf: number; ga: number; /** 친구 이름. 혼자 한 경기는 비어 있다 */ who?: string; draft?: boolean }
const KEY = 'tl-log', ok = (p: Past) => p && [p.k, p.at, p.gf, p.ga].every(Number.isFinite) && CLUBS.some((c) => c.id === p.me) && CLUBS.some((c) => c.id === p.foe);
export function pasts(): Past[] { try { const l = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(l) ? l.filter(ok) : []; } catch { return []; } }
/** 새로고침으로 같은 경기를 두 번 지나가도 한 번만 적는다 */
export function keep(p: Past) { const l = pasts(); if (l.some((q) => q.k === p.k && q.who === p.who)) return; try { localStorage.setItem(KEY, JSON.stringify([p, ...l].slice(0, 60))); } catch { /* 저장이 막힌 브라우저 */ } }
export const mark3 = (p: Past) => (p.gf > p.ga ? '승' : p.gf < p.ga ? '패' : '무');
export const tally = (l: Past[]) => { const n = { 승: 0, 무: 0, 패: 0 }; for (const p of l) n[mark3(p)]++; return [n.승 && `${n.승}승`, n.무 && `${n.무}무`, n.패 && `${n.패}패`].filter(Boolean).join(' '); };
