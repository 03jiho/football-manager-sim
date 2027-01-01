// 공이 실제로 살아 있는 시간과 멈추는 이유별 횟수, 시간
import { readFileSync } from 'node:fs';
import { DT, Match, Side } from '../src/engine/match.ts';
import { MANAGERS } from '../src/engine/tactics.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')), N = Number(process.argv[2] ?? 12), n: Record<string, number> = {}, s: Record<string, number> = {}; let live = 0;
for (let g = 0; g < N; g++) { const m = new Match(new Side(T[0], MANAGERS.ars().tactic), new Side(T[1], MANAGERS.liv().tactic), 50 + g * 31); let was = ''; while (!m.over) { m.step(); const k = m.dead?.kind ?? ''; if (k) { s[k] = (s[k] ?? 0) + DT; if (k !== was) n[k] = (n[k] ?? 0) + 1; } else live += DT; was = k; } }
console.log(`공이 산 시간 ${(live / N / 60).toFixed(1)}분`); for (const k in n) console.log(k, (n[k] / N).toFixed(1) + '회', (s[k] / n[k]).toFixed(1) + '초');
