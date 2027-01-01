// 명단은 그대로 두고 능력치만 다시 계산한다. `npm run data` 다음에 photos.ts와 함께 돌린다
// node scripts/rate.ts [--dry]
import { DuckDBInstance } from '@duckdb/node-api';
import { readFileSync, writeFileSync } from 'node:fs';
import type { TeamData } from '../src/engine/match.ts';
import { evidence } from './evidence.ts';
import { CA_FIX, FC, FC_ONE, FM, FM_REST, KNOWN } from './known.ts';
import { official } from './official.ts';
import { rate, type RawPlayer } from './ratings.ts';
const con = await (await DuckDBInstance.create('data/raw/transfermarkt-datasets.duckdb', { access_mode: 'READ_ONLY' })).connect(), rows = async (q: string) => (await con.runAndReadAll(q)).getRowObjectsJson() as any[];
// FM27 능력(200점 척도). footballmanagerblog.org/database/fm27 의 100점 표기를, 기사로 원래 수치를 아는 선수 26명에 맞춰 환산했다. 환산값이라 1~3점은 다를 수 있다
const BLOG = JSON.parse(readFileSync('scripts/fm27.json', 'utf8')) as Record<string, [number, number]>;
const F = 'src/data/teams.json', T = JSON.parse(readFileSync(F, 'utf8')) as TeamData[], P = T.flatMap((t) => t.players) as any[];
const base = new Map<number, any>((await rows(`select player_id::int id, market_value_in_eur mv, highest_market_value_in_eur hmv, international_caps caps from players where player_id in (${P.map((p) => p.id).join(',')})`)).map((r) => [r.id, r]));
const { got } = await official(T), ev = await evidence(P, got, rows); const move: string[] = [];
for (const t of T) for (const p of t.players as any[]) {
  const b = base.get(p.id), mv = p.mv ?? 500000, raw: RawPlayer = { id: p.id, sub: p.sub, foot: p.foot, h: p.h, dob: p.dob, mv, hmv: b?.hmv ?? mv, caps: b?.caps ?? 0, ...p.form };
  const n = rate(raw, ev.get(p.id), KNOWN[p.en], CA_FIX[p.en] ?? 0, { ca: (FM[p.en] ?? BLOG[p.en])?.[0], pa: (FM[p.en] ?? BLOG[p.en])?.[1], top: FM_REST, fc: FC[p.en], one: FC_ONE[p.en] }); if (Math.abs(n.ca - p.ca) > 0) move.push(`${p.en} ${p.ca}→${n.ca}`); Object.assign(p, n);
}
console.log(`${P.length}명, 전체 능력이 바뀐 선수 ${move.length}:`, move.join(', '));
if (!process.argv.includes('--dry')) writeFileSync(F, JSON.stringify(T));
