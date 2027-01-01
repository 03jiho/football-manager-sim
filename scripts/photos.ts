// 선수 사진을 프리미어리그 공식 프로필로 맞춘다. 같은 규격, 투명 배경이라 화면이 통일된다. `npm run data` 다음에 돌린다
// node scripts/photos.ts [--dry]   --dry는 바꾸지 않고 결과만 보여준다
import { readFileSync, writeFileSync } from 'node:fs';
import type { TeamData } from '../src/engine/match.ts';
import { official } from './official.ts';
const url = (code: number) => `https://resources.premierleague.com/premierleague25/photos/players/110x140/${code}.png`;
const F = 'src/data/teams.json', T = JSON.parse(readFileSync(F, 'utf8')) as TeamData[], { got, miss, doubt } = await official(T);
// 실제로 사진이 올라와 있는지 확인한다. 없는 선수는 쓰던 사진을 그대로 둔다
const all = T.flatMap((t) => t.players.map((p) => ({ t, p }))).filter(({ p }) => got.has(p.id)), none: string[] = [], when: Record<string, number> = {}; let i = 0;
await Promise.all(Array.from({ length: 10 }, async () => { while (i < all.length) { const { t, p } = all[i++], u = url(got.get(p.id)!.code), r = await fetch(u, { method: 'HEAD' }).catch(() => null); if (!r?.ok) { none.push(`${t.id} ${p.name}`); continue; } p.img = u; const m = new Date(r.headers.get('last-modified') ?? 0).toISOString().slice(0, 7); when[m] = (when[m] ?? 0) + 1; } }));
console.log(`선수 ${T.reduce((a, t) => a + t.players.length, 0)}명, 공식 사진 ${all.length - none.length}명\n갱신된 달`, when, `\n짝 없음 ${miss.length}:`, miss.join(', '), `\n사진 없음 ${none.length}:`, none.join(', '), `\n생일이 다른 짝 ${doubt.length}:\n` + doubt.join('\n'));
if (!process.argv.includes('--dry')) writeFileSync(F, JSON.stringify(T));
