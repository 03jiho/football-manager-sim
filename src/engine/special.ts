/** 그 경기에만 나오는 팀 대화: 라이벌전, 전 소속팀을 만난 선수, 전력 차가 큰 경기, 퇴장. 난수를 쓰지 않아 어느 화면에서 불러도 같다 */
import type { Match } from './match.ts';
import { shortName as last } from './names.ts';
import { PREV } from './clubs.ts';
import type { Tone, When } from './talk.ts';
export interface Special { tone: Tone; tag: string; lines: string[]; /** 특별히 반응할 선수 */ who?: number; answer?: string }
const LONDON = ['ars', 'tot', 'che', 'ful', 'bre', 'cry'];
const DERBY: [string, string, string][] = [['ars', 'tot', '북런던 더비'], ['mci', 'mun', '맨체스터 더비'], ['eve', 'liv', '머지사이드 더비'], ['liv', 'mun', '노스웨스트 더비'], ['new', 'sun', '타인 위어 더비'], ['bha', 'cry', 'M23 더비'], ['che', 'ful', '서런던 더비'], ['bre', 'ful', '서런던 더비'], ['bre', 'che', '서런던 더비'], ['lee', 'mun', '장미 더비'], ['avl', 'cov', '웨스트 미들랜즈 더비']];
export function derby(a: string, b: string): string { return DERBY.find(([x, y]) => (x === a && y === b) || (x === b && y === a))?.[2] ?? (LONDON.includes(a) && LONDON.includes(b) ? '런던 더비' : ''); }
/** 상대 팀에서 옮겨 온 우리 선수 */
export function former(m: Match, team: 0 | 1) { const club = m.sides[1 - team].data.draft || m.sides[team].data.draft ? '' : PREV[m.sides[1 - team].data.id]; return club ? m.sides[team].ps.filter((p) => !p.off && p.d.prev === club).sort((a, b) => b.d.ca - a.d.ca || a.d.id - b.d.id) : []; }
export function specials(m: Match, team: 0 | 1, when: When): Special[] {
  const S = m.sides[team], O = m.sides[1 - team], out: Special[] = [], d = S.st.goals - O.st.goals, name = S.data.draft ? '' : derby(S.data.id, O.data.id), opp = O.data.name, g = d > 0 ? 0 : d === 0 ? 1 : 2;
  if (name) out.push(when === 'pre'
    ? { tone: 'fire', tag: name, lines: [`오늘은 ${name}다. 얼마나 중요한 경기인지 다들 알지?`, `${opp}한테만큼은 절대 지고 싶지 않다. 나가서 이기자!`] }
    : when === 'half' ? { tone: g ? 'fire' : 'demand', tag: name, lines: [['더비에서 한 골 차는 안심할 수 없어. 한 골 더 넣자.', '더비를 비긴 채로 끝낼 순 없어. 후반에 이기자!', `${name}에서 이대로 질 거야? 응원하는 팬들을 생각해!`][g]] }
    : { tone: g === 0 ? 'praise' : g === 1 ? 'calm' : 'trust', tag: name, lines: [[`${name}의 승자는 우리다! 오늘 밤은 마음껏 즐겨!`, '더비는 비겼지만 고생했어. 다음엔 꼭 이기자.', '더비에서 져서 나도 마음이 아프다. 이 기분 잊지 말고 다음에 갚자.'][g]] });
  const ex = former(m, team)[0];
  if (ex) { const n = last(ex.d); if (when === 'pre') out.push({ tone: 'trust', tag: `${n}의 전 소속팀`, who: ex.d.id, answer: '(잠깐 생각하다가) 잘 아는 팀이에요. 맡겨 주세요.', lines: [`${n}, 상대 팀은 네가 제일 잘 알잖아. 오늘 네 활약을 기대한다.`] });
    else if (when === 'full' && ex.goals) out.push({ tone: 'praise', tag: `${n}, 전 소속팀 상대로 득점`, who: ex.d.id, answer: '(멋쩍게 웃는다) 기분이 묘하네요.', lines: [`${n}, 옛 동료들 앞에서 정말 잘했어. 다들 박수!`] });
    else if (when === 'half' && !ex.goals && ex.role !== 'GK') out.push({ tone: 'demand', tag: `${n}의 전 소속팀`, who: ex.d.id, answer: '후반에 꼭 보여드리겠습니다.', lines: [`${n}, 상대 수비의 약점은 네가 잘 알지? 동료들한테 알려 주고 직접 노려 봐.`] }); }
  const lost = S.ps.filter((p) => p.off).length, gone = O.ps.filter((p) => p.off).length;
  if (when === 'half' && lost > gone) out.push({ tone: 'trust', tag: '한 명 적은 상황', lines: ['한 명이 없어도 괜찮아. 서로 한 발씩만 더 뛰어 주자.'] });
  else if (when === 'half' && gone > lost) out.push({ tone: 'demand', tag: '한 명 많은 상황', lines: ['상대는 한 명이 없어. 공을 넓게 돌리면 반드시 비는 선수가 나온다.'] });
  if (when !== 'half') { const q = (s: typeof S) => s.ps.reduce((a, p) => a + p.d.ca, 0) / 11, gap = q(S) - q(O); if (gap < -12 && when === 'pre') out.push({ tone: 'trust', tag: '이변 노리기', lines: [`우리가 ${opp}전에서 이길 거라고 아무도 생각 안 해. 오늘 그 생각을 바꿔 주자.`] }); else if (gap < -12 && d > 0) out.push({ tone: 'praise', tag: '이변의 승리', lines: [`${opp}전에서 해냈다! 오늘 경기는 오래 기억될 거야!`] }); }
  return out.slice(0, 3);
}
