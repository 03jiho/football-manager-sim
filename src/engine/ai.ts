import type { Match } from './match.ts';
import { fit, type Manager, type Tactic } from './tactics.ts';
export const copy = (t: Tactic): Tactic => structuredClone(t);
/** 상대 감독: 점수와 시간에 따라 전술을 바꾸고 지친 선수를 교체한다. 1분에 한 번 부른다 */
export function manage(m: Match, team: 0 | 1, mg: Manager, mem: { mode: string }) {
  const s = m.sides[team], diff = s.st.goals - m.sides[1 - team].st.goals, min = m.t / 60;
  const mode = min > 60 && diff < 0 && diff > -3 ? 'chasing' : min > 72 && diff > 0 ? 'leading' : 'normal';
  if (mode !== mem.mode) {
    mem.mode = mode; const t = copy(mg.tactic); t.players = s.tac.players; t.duty = s.tac.duty;
    if (mode === 'chasing') mg.chasing(t); if (mode === 'leading') mg.leading(t);
    m.setTactic(team, t, `${mg.name} 감독, ${mode === 'chasing' ? '공격적으로 바꿉니다.' : mode === 'leading' ? '지키기로 들어갑니다.' : '원래 전술로 돌아갑니다.'}`);
  }
  relieve(m, team);
  const quota = min > 78 ? (mode === 'chasing' ? 5 : 4) : min > 68 ? 3 : min > 58 ? 1 : 0;
  const busy = (id: number) => s.wait.some((q) => q.o === id || q.i === id);
  while (5 - s.subs + s.wait.length < quota && m.canSub(s)) {
    const tired = s.ps.slice(1).filter((p) => !p.off && !busy(p.d.id)).sort((a, b) => a.energy - b.energy);
    let done = false;
    for (const p of tired.slice(0, 5)) {
      const c = s.bench.filter((b) => !busy(b.id) && fit(b, p.role) >= 0.8 && b.ca > p.d.ca - 40).sort((a, b) => b.ca * fit(b, p.role) - a.ca * fit(a, p.role))[0];
      if (c && m.sub(team, p.d.id, c.id)) { done = true; break; }
    }
    if (!done) break;
  }
}
/** 크게 다친 선수를 바로 바꾼다. 치료가 끝날 즈음 부른다 */
export function relieve(m: Match, team: 0 | 1) { const s = m.sides[team];
  for (const p of s.ps) if (p.hurt === 2 && !p.off && m.canSub(s) && !s.wait.some((q) => q.o === p.d.id)) { const gk = p === s.ps[0], c = s.bench.filter((b) => !s.wait.some((q) => q.i === b.id) && (b.sub === 'Goalkeeper') === gk).sort((a, b) => b.ca * fit(b, p.role) - a.ca * fit(a, p.role))[0]; if (c) m.sub(team, p.d.id, c.id); }
}
