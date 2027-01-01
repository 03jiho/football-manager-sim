// 사건 빈도 검사: 부상, VAR, 카드가 실제와 비슷한 빈도로 나오고 팀 대화 효과가 지나치지 않은지. 사용: node scripts/events-check.ts [경기수]
import { readFileSync } from 'node:fs';
import { Match, Side } from '../src/engine/match.ts';
import { copy, manage } from '../src/engine/ai.ts';
import { MANAGERS } from '../src/engine/tactics.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')), N = Number(process.argv[2] ?? 60), c: Record<string, number> = {}, add = (k: string, v = 1) => (c[k] = (c[k] ?? 0) + v); let sample: string[] = [];
for (let g = 0; g < N; g++) {
  const mg = [MANAGERS.ars(), MANAGERS.liv()], mem = [{ mode: 'normal' }, { mode: 'normal' }], m = new Match(new Side(T[0], copy(mg[0].tactic)), new Side(T[1], copy(mg[1].tactic)), 300 + g * 17);
  for (let n = 1; !m.over; n++) { m.step(); if (m.half === 2) { m.aiTalk(0); m.aiTalk(1); } if (n % 300 === 0) { manage(m, 0, mg[0], mem[0]); manage(m, 1, mg[1], mem[1]); } }
  m.aiTalk(0); const V = m.events.filter((e) => e.kind === 'var'), txt = m.events.map((e) => e.text).join('\n');
  add('VAR 확인', V.filter((e) => /VAR 확인 중/.test(e.text)).length); add('VAR 번복', (txt.match(/골 취소|페널티킥 취소|판정이 바뀝니다|화면을 본 주심/g) ?? []).length); add('부상', m.events.filter((e) => e.kind === 'injury' && !/떠납니다|결국 못 뜁니다/.test(e.text)).length); add('뛸 수 없는 부상', (txt.match(/더는 어려워 보이네요/g) ?? []).length);
  add('경고', m.sides[0].st.yellow + m.sides[1].st.yellow); add('퇴장', m.sides[0].st.red + m.sides[1].st.red); add('페널티킥', (txt.match(/페널티킥!|선언합니다/g) ?? []).length - (txt.match(/페널티킥 취소/g) ?? []).length); add('교체', 10 - m.sides[0].subs - m.sides[1].subs);
  for (const k of m.talks) for (const r of k.replies) add('반응 ' + r.feel); if (g < 40) sample.push(...m.events.filter((e) => ['var', 'injury', 'red', 'penalty'].includes(e.kind)).map((e) => e.text));
}
const R: [string, number, number][] = [['VAR 확인', 0.4, 1.3], ['VAR 번복', 0.15, 0.5], ['부상', 0.4, 1.4], ['뛸 수 없는 부상', 0.15, 0.6], ['경고', 3, 5.5], ['퇴장', 0.03, 0.3], ['페널티킥', 0.15, 0.45], ['교체', 6, 10]]; let bad = 0;
for (const [k, lo, hi] of R) { const v = (c[k] ?? 0) / N, ok = v >= lo && v <= hi; if (!ok) bad++; console.log(`${ok ? '통과' : '벗어남'}\t${k}\t${v.toFixed(2)}\t(${lo}~${hi})`); }
const tot = Object.entries(c).filter(([k]) => k.startsWith('반응')); const all = tot.reduce((a, b) => a + b[1], 0); console.log(tot.map(([k, v]) => `${k} ${((100 * v) / all).toFixed(0)}%`).join(', '));
if (process.argv[3]) console.log([...new Set(sample)].slice(0, 30).join('\n')); process.exitCode = bad ? 1 : 0;
