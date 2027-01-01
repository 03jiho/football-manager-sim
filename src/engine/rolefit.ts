/** 역할마다 중요한 능력치. 이 선수가 그 역할에 얼마나 어울리는지 별로 보여줄 때 쓴다 (추정) */
import type { Attr } from './attrs.ts';
import type { PlayerData } from './match.ts';
import { fit, groupOf, IN_ROLES, OUT_ROLES, type Role } from './tactics.ts';
const A: Record<string, string> = {
  'in.gk': 'reflexes handling command', 'in.bpgk': 'kicking passing composure reflexes', 'in.ngk': 'handling aerial kicking',
  'in.cb': 'marking tackling positioning heading', 'in.bpd': 'passing composure vision tackling', 'in.libero': 'dribbling passing composure pace', 'in.wcb': 'passing pace positioning composure', 'in.ncb': 'heading strength concentration tackling', 'in.ocb': 'pace stamina crossing dribbling',
  'in.fb': 'positioning stamina passing tackling', 'in.wb': 'stamina crossing pace offTheBall', 'in.ifb': 'passing decisions composure technique', 'in.nfb': 'positioning tackling concentration marking', 'in.inf2': 'positioning passing strength composure', 'in.awb': 'pace stamina crossing dribbling', 'in.pwb': 'passing vision technique crossing',
  'in.cm': 'passing decisions workRate firstTouch', 'in.anchor': 'positioning concentration decisions tackling', 'in.dlp': 'passing vision composure firstTouch', 'in.b2b': 'stamina workRate offTheBall longShots', 'in.chan': 'offTheBall stamina passing acceleration', 'in.hb': 'positioning passing composure strength', 'in.mpm': 'passing vision technique decisions', 'in.bbp': 'stamina passing dribbling vision',
  'in.am': 'technique passing offTheBall decisions', 'in.ap': 'passing vision technique firstTouch', 'in.ss': 'offTheBall finishing acceleration anticipation', 'in.free': 'flair technique dribbling vision',
  'in.w': 'pace dribbling crossing technique', 'in.tw': 'pace dribbling crossing acceleration', 'in.inf': 'dribbling finishing offTheBall acceleration', 'in.wp': 'passing vision technique dribbling', 'in.hsw': 'technique passing firstTouch dribbling', 'in.wf': 'pace offTheBall finishing acceleration',
  'in.st': 'finishing offTheBall composure firstTouch', 'in.af': 'pace offTheBall finishing acceleration', 'in.tm': 'strength heading jumping firstTouch', 'in.f9': 'technique passing vision firstTouch', 'in.poach': 'finishing anticipation offTheBall composure', 'in.dlf': 'firstTouch passing strength technique', 'in.sst': 'offTheBall finishing acceleration technique',
  'out.gk': 'positioning reflexes command', 'out.swk': 'rushing oneOnOnes acceleration anticipation', 'out.lhk': 'reflexes handling aerial', 'out.cb': 'marking positioning tackling heading', 'out.stop': 'tackling aggression anticipation bravery', 'out.cover': 'pace anticipation concentration positioning', 'out.wcov': 'pace positioning tackling stamina',
  'out.fb': 'positioning tackling concentration stamina', 'out.pfb': 'aggression tackling pace stamina', 'out.hfb': 'positioning concentration marking', 'out.tuck': 'marking positioning heading strength', 'out.cm': 'positioning workRate tackling teamwork', 'out.bwm': 'tackling aggression workRate stamina', 'out.screen': 'positioning anticipation concentration tackling', 'out.dropm': 'marking positioning heading tackling', 'out.wcm': 'stamina workRate tackling pace',
  'out.am': 'workRate teamwork positioning', 'out.pam': 'workRate aggression stamina acceleration', 'out.tam': 'workRate teamwork stamina positioning', 'out.outam': 'acceleration offTheBall technique', 'out.w': 'workRate teamwork stamina', 'out.pw': 'workRate aggression acceleration stamina', 'out.tw': 'stamina workRate teamwork tackling', 'out.out': 'pace acceleration offTheBall', 'out.iout': 'pace offTheBall acceleration finishing',
  'out.st': 'workRate anticipation teamwork', 'out.pf': 'workRate aggression stamina acceleration', 'out.tf': 'workRate stamina teamwork strength', 'out.sout': 'pace acceleration offTheBall',
};
const raw = (d: PlayerData, k: string) => { const l = A[k].split(' ') as Attr[]; return l.reduce((a, q) => a + d.attrs[q], 0) / l.length; };
/** 같은 자리의 다른 역할에 견준 능력치 차이. 어울리는 역할을 맡기면 경기에서도 조금 더 잘한다 */
export const suits = (d: PlayerData, ph: 'in' | 'out', slot: Role, key: string) => { const g = Object.keys((ph === 'in' ? IN_ROLES : OUT_ROLES)[groupOf(slot)]).map((k) => `${ph}.${k}`).filter((k) => A[k]); return A[`${ph}.${key}`] ? raw(d, `${ph}.${key}`) - g.reduce((a, k) => a + raw(d, k), 0) / g.length : 0; };
/** 별 반 개 단위 1..10. 같은 자리의 다른 역할보다 얼마나 맞는지를 먼저 보고, 실력과 원래 포지션을 더한다 */
export function roleFit(d: PlayerData, ph: 'in' | 'out', slot: Role, key: string): number {
  const all = Object.keys((ph === 'in' ? IN_ROLES : OUT_ROLES)[groupOf(slot)]).map((k) => `${ph}.${k}`).filter((k) => A[k]), m = all.reduce((a, k) => a + raw(d, k), 0) / (all.length || 1), v = A[`${ph}.${key}`] ? raw(d, `${ph}.${key}`) : m;
  return Math.max(1, Math.min(10, Math.round((6.6 + (v - m) * 1.15 + (d.ca - 135) * 0.022) * (0.5 + 0.5 * fit(d, slot)))));
}
export const roleKeys = () => Object.keys(A);
