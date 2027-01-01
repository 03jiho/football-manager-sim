/** 중계와 화면에서 부르는 이름 */
const NICK: Record<string, string> = { '알리송 베커': '알리송', '가브리엘 마갈량이스': '가브리엘', '에스테방 윌리앙': '에스테방', '엔소 페르난데스': '엔소', '브루노 페르난데스': '브루노', '압둘 파타우 이사하쿠': '파타우', '에밀 스미스 로': '스미스 로', '예르겐 스트란드 라르센': '스트란드 라르센', '에릭 다 실바 모레이라': '모레이라', '헤이닐두 만다바': '헤이닐두' };
/** 성 앞에 붙는 말. 떼지 않고 함께 부른다 */
const PART = /^(판|반|덴|더|데|디|르|타|마크|루이스|발레)$/;
let same = new Set<string>();
/** 이 경기(또는 드래프트)에 짧은 이름이 같은 선수가 둘 이상이면 그 선수들은 이름을 다 부른다. 예: 디오구 달로와 칼 달로 */
export const tellApart = (l: { name: string; nat?: string }[]) => { const seen = new Map<string, string>(); same = new Set(); for (const p of l) { const s = brief(p); if (seen.has(s) && seen.get(s) !== p.name) same.add(s); seen.set(s, p.name); } };
export const shortName = (p: { name: string; nat?: string }) => { const s = brief(p); return same.has(s) ? p.name : s; };
const brief = (p: { name: string; nat?: string }) => {
  if (NICK[p.name]) return NICK[p.name]; const w = p.name.split(' ');
  if (w.length === 2 && p.nat === 'JPN') return w[0]; // 성을 먼저 쓰는 이름
  let i = w.length - 1; while (i > 1 && PART.test(w[i - 1])) i--; return w.slice(i).join(' ');
};
