/** 선수 특성. 공개된 믿을 만한 자료가 없어 포지션, 주발, 키, 능력치로 추정한다. 역할보다 약하게 움직임을 바꾼다 */
import type { PlayerData } from './match.ts';
import type { Fx, Group, Role } from './tactics.ts';
interface Trait { name: string; desc: string; fx: Fx; /** 이 자리에서만 효과가 있다 */ side?: 'inv' | 'nat'; score: (d: PlayerData, g: Group) => number }
const wide = (d: PlayerData) => /Winger|Back$|Midfield/.test(d.sub) && /Left|Right/.test(d.sub), inv = (d: PlayerData) => d.foot === 'both' || (/Left/.test(d.sub) ? d.foot === 'right' : /Right/.test(d.sub) && d.foot === 'left');
/** 기준을 넘긴 정도의 합. 하나라도 못 미치면 탈락 */
const over = (...p: [number, number][]) => (p.every(([v, m]) => v >= m) ? 1 + p.reduce((a, [v, m]) => a + v - m, 0) / p.length : 0);
export const TRAITS: Record<string, Trait> = {
  cutin: { name: '안으로 파고들기', desc: '반대발로 측면에 서면 중앙으로 꺾어 들어온다.', fx: { wd: -0.8, sh: 0.4, dr: 0.3 }, side: 'inv', score: (d, g) => (g === 'W' && inv(d) ? 1 + over([d.attrs.dribbling, 13]) : 0) },
  line: { name: '라인 따라 돌파', desc: '바깥으로 벌려 달리고 크로스한다.', fx: { wd: 0.6, cr: 0.8, dr: 0.3 }, side: 'nat', score: (d, g) => ((g === 'W' || g === 'FB') && wide(d) && !inv(d) ? over([d.attrs.pace, 14], [d.attrs.crossing, 12]) : 0) },
  behind: { name: '뒷공간 침투', desc: '수비 뒤로 자주 뛴다.', fx: { run: 0.9 }, score: (d, g) => (g === 'ST' || g === 'W' || g === 'AM' ? over([d.attrs.offTheBall, 14], [d.attrs.pace, 14]) : 0) },
  late: { name: '박스로 늦게 침투', desc: '뒤에서 박스로 뛰어든다.', fx: { run: 0.9, fw: 0.5 }, score: (d, g) => (g === 'MF' ? over([d.attrs.offTheBall, 12], [d.attrs.stamina, 14]) : 0) },
  comes: { name: '내려와서 받기', desc: '공을 받으러 내려온다.', fx: { come: 1.1 }, score: (d, g) => (g === 'ST' || g === 'AM' ? over([d.attrs.passing, 13], [d.attrs.vision, 13]) : 0) },
  dictate: { name: '경기 조율', desc: '공을 많이 받아 속도를 정한다.', fx: { hub: 1, come: 0.3 }, score: (d, g) => (g === 'MF' || g === 'AM' ? over([d.attrs.passing, 15], [d.attrs.decisions, 13]) : 0) },
  killer: { name: '과감한 전진 패스', desc: '위험을 감수하고 앞으로 찌른다.', fx: { rk: 0.9 }, score: (d, g) => (g === 'CB' ? 0 : over([d.attrs.vision, 15], [d.attrs.technique, 14])) },
  safe: { name: '쉬운 패스 선호', desc: '무리하지 않고 가까운 동료에게 준다.', fx: { rk: -0.8 }, score: (d, g) => ((g === 'CB' || g === 'MF') && d.attrs.vision <= 10 && d.sub !== 'Goalkeeper' ? 1 + (10 - d.attrs.vision) * 0.4 : 0) },
  runner: { name: '공 몰고 전진', desc: '패스보다 드리블을 먼저 고른다.', fx: { dr: 0.9 }, score: (d) => over([d.attrs.dribbling, 15]) },
  shooter: { name: '중거리 슛', desc: '멀어도 각이 보이면 때린다.', fx: { sh: 0.8 }, score: (d, g) => (g === 'CB' ? 0 : over([d.attrs.longShots, 14])) },
  fox: { name: '골문 앞 집중', desc: '박스에 머물며 마무리를 노린다.', fx: { sh: 1.8, run: 0.35, hub: 1.3 }, score: (d, g) => (g === 'ST' ? over([d.attrs.finishing, 15]) : 0) },
  hold: { name: '등지고 버티기', desc: '긴 공을 받아 지켜 낸다.', fx: { aim: 1.4, come: 0.15 }, score: (d, g) => (g === 'ST' && d.h >= 185 ? over([d.attrs.strength, 13], [d.attrs.jumping, 12]) : 0) },
  brings: { name: '공 몰고 올라오기', desc: '뒤에서 직접 공을 끌고 나온다.', fx: { fw: 0.5, dr: 0.6 }, score: (d, g) => (g === 'CB' ? over([d.attrs.passing, 13], [d.attrs.dribbling, 9]) : 0) },
  overlap: { name: '오버래핑', desc: '기회만 나면 앞으로 올라간다.', fx: { fw: 0.9, cr: 0.4 }, score: (d, g) => (g === 'FB' ? over([d.attrs.stamina, 14], [d.attrs.pace, 13]) : 0) },
  steps: { name: '앞으로 나가 끊기', desc: '기다리지 않고 먼저 달려든다.', fx: { press: 1 }, score: (d, g) => ((g === 'CB' || g === 'MF') && d.sub !== 'Goalkeeper' ? over([d.attrs.aggression, 13], [d.attrs.anticipation, 13]) : 0) },
  hound: { name: '끈질긴 압박', desc: '공 가진 상대를 계속 쫓는다.', fx: { press: 0.9 }, score: (d, g) => (g !== 'CB' && g !== 'FB' ? over([d.attrs.workRate, 15]) : 0) },
  idle: { name: '수비 가담 적음', desc: '공을 잃으면 앞에 남는 편이다.', fx: { drop: -0.8, press: -0.7 }, score: (d, g) => ((g === 'W' || g === 'ST' || g === 'AM') && d.attrs.workRate <= 10 ? 1 + (10 - d.attrs.workRate) * 0.4 : 0) },
};
const HOME: [RegExp, Group][] = [[/Goalkeeper|Centre-Back/, 'CB'], [/-Back/, 'FB'], [/Attacking/, 'AM'], [/Defensive|Central Mid/, 'MF'], [/Winger|Left Mid|Right Mid/, 'W']];
const memo = new Map<string, string[]>();
export function traitsOf(d: PlayerData): string[] {
  if (d.traits) return d.traits; const key = d.id + ':' + d.ca; let t = memo.get(key); if (t) return t;
  const g = HOME.find(([r]) => r.test(d.sub))?.[1] ?? 'ST';
  t = d.sub === 'Goalkeeper' ? [] : Object.entries(TRAITS).map(([k, v]) => [k, v.score(d, g)] as const).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 3).map((x) => x[0]);
  memo.set(key, t); return t;
}
/** 지금 선 자리에서 효과가 나는 특성만 더한다 */
export function traitFx(d: PlayerData, slot: Role): Fx {
  const o: Record<string, number> = {};
  for (const k of traitsOf(d)) { const t = TRAITS[k]; if (t.side) { if (!/^[LR]/.test(slot)) continue; const opp = d.foot === 'both' ? null : (slot[0] === 'L') === (d.foot === 'right'); if (opp !== null && opp !== (t.side === 'inv')) continue; } for (const f in t.fx) o[f] = (o[f] ?? 0) + t.fx[f as keyof Fx]!; }
  return o as Fx;
}
