// 선수별 추정 특성 보기
import { readFileSync } from 'node:fs';
import { TRAITS, traitsOf } from '../src/engine/traits.ts';
for (const t of JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8'))) console.log(t.name + '\n' + t.players.map((p: any) => `${p.name}(${p.sub},${p.foot}): ${traitsOf(p).map((k) => TRAITS[k].name).join(', ') || '없음'}`).join('\n'));
