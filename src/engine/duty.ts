/** 주장과 세트피스 키커. 고르지 않으면 실제 순서(2026/27 공개 자료), 그 선수들이 없으면 능력치가 가장 좋은 선수가 맡는다 */
import type { Attr } from './attrs.ts';
import type { P, Side } from './match.ts';
export type Duty = 'cap' | 'pen' | 'fkl' | 'fkr' | 'cl' | 'cr';
export const DUTIES: Record<Duty, { name: string; attrs: [Attr, number][]; note: string }> = {
  cap: { name: '주장', attrs: [['leadership', 1], ['determination', 0.35]], note: '리더십이 높으면 실점한 뒤 동료들의 사기가 덜 떨어집니다.' },
  pen: { name: '페널티킥', attrs: [['penalties', 1], ['composure', 0.35]], note: '페널티킥과 침착성을 봅니다.' },
  fkl: { name: '왼쪽 프리킥', attrs: [['freeKicks', 1], ['technique', 0.3]], note: '골문에서 41m 안쪽 프리킥입니다. 가까우면 바로 노리고 멀면 띄워 줍니다. 왼쪽에서는 오른발이 감아 차기 좋습니다.' },
  fkr: { name: '오른쪽 프리킥', attrs: [['freeKicks', 1], ['technique', 0.3]], note: '골문에서 41m 안쪽 프리킥입니다. 가까우면 바로 노리고 멀면 띄워 줍니다. 오른쪽에서는 왼발이 감아 차기 좋습니다.' },
  cl: { name: '왼쪽 코너킥', attrs: [['corners', 1], ['crossing', 0.4]], note: '왼쪽에서 오른발로 차면 골문 쪽으로, 왼발로 차면 바깥으로 휩니다.' },
  cr: { name: '오른쪽 코너킥', attrs: [['corners', 1], ['crossing', 0.4]], note: '오른쪽에서 왼발로 차면 골문 쪽으로, 오른발로 차면 바깥으로 휩니다.' },
};
export const dutyScore = (p: P, k: Duty) => DUTIES[k].attrs.reduce((a, [q, w]) => a + p.a[q] * w, 0);
/** 지침을 빼고 정해지는 담당 */
export function usual(s: Side, k: Duty): P {
  const on = s.ps.filter((p, i) => !p.out && (i || k === 'cap')), r = s.data.duty, l = r ? (k === 'cap' ? r.cap : k === 'pen' ? r.pen : k[0] === 'f' ? r.fk : r.cor) : [];
  const val = (p: P) => dutyScore(p, k) + (k === 'pen' && ['ST', 'AM', 'LW', 'RW'].includes(p.role) ? 2 : 0), best = on.reduce((a, b) => (val(b) > val(a) ? b : a)); // 페널티킥은 비슷하면 공격수가 찬다
  // 첫 번째 키커는 그대로 따르고, 대신 차는 선수는 가장 잘 차는 선수보다 많이 떨어지면 맡기지 않는다
  for (const id of l) { const p = on.find((q) => q.d.id === id); if (p && (k === 'cap' || id === l[0] || dutyScore(p, k) > dutyScore(best, k) - 5)) return p; }
  return best;
}
/** 지금 이 일을 맡은 선수. 고른 선수가 나갔으면 다음 순서가 이어받는다 */
export function dutyOf(s: Side, k: Duty): P { const id = s.tac.duty?.[k]; return (id && s.ps.find((p, i) => p.d.id === id && !p.out && (i || k === 'cap'))) || usual(s, k); }
