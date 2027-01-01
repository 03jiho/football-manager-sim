// 프리미어리그 공식 판타지 목록(이번 시즌 기록, 키커 순번, 프로필 번호)과 우리 선수를 짝짓는다
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import type { TeamData } from '../src/engine/match.ts';
import { norm } from './norm.ts';
export interface El { code: number; first_name: string; second_name: string; web_name: string; known_name: string; birth_date: string | null; team: number; minutes: number; goals_scored: number; assists: number; expected_goals: string; expected_assists: string; expected_goals_conceded: string; goals_conceded: number; tackles: number; clearances_blocks_interceptions: number; recoveries: number; saves: number; penalties_missed: number; penalties_order: number | null; direct_freekicks_order: number | null; corners_and_indirect_freekicks_order: number | null }
/** 우리 구단 → 공식 목록의 구단 이름 */
const CLUB: Record<string, string> = { ars: 'Arsenal', liv: 'Liverpool', avl: 'Aston Villa', bou: 'Bournemouth', bre: 'Brentford', bha: 'Brighton', che: 'Chelsea', cov: 'Coventry City', cry: 'Crystal Palace', eve: 'Everton', ful: 'Fulham', hul: 'Hull City', ips: 'Ipswich Town', lee: 'Leeds', mci: 'Man City', mun: 'Man Utd', new: 'Newcastle', nfo: "Nott'm Forest", sun: 'Sunderland', tot: 'Spurs' };
export async function official(T: TeamData[]) {
  // 하루 안에 받은 것은 다시 받지 않는다
  const f = 'data/raw/fpl.json'; if (!existsSync(f) || Date.now() - statSync(f).mtimeMs > 864e5) { const r = await fetch('https://fantasy.premierleague.com/api/bootstrap-static/'); if (!r.ok) throw new Error('공식 목록 응답 ' + r.status); mkdirSync('data/raw', { recursive: true }); writeFileSync(f, await r.text()); }
  const list = JSON.parse(readFileSync(f, 'utf8')) as { elements: El[]; teams: { id: number; name: string }[] };
  const words = (s: string) => s.split(/[\s-]+/).map(norm).filter((w) => w.length > 1);
  /** 이름에서 겹치는 낱말 수 */
  const same = (en: string, e: El) => { const b = new Set([e.first_name, e.second_name, e.web_name, e.known_name ?? ''].flatMap(words)), full = norm(en); return words(en).filter((w) => b.has(w)).length + ([norm(e.web_name), norm(e.first_name + e.second_name), norm(e.known_name ?? '')].includes(full) ? 3 : 0); };
  const got = new Map<number, El>(), miss: string[] = [], doubt: string[] = [];
  for (const t of T) { const team = list.teams.find((x) => x.name === CLUB[t.id])!.id; for (const p of t.players) {
    // 같은 구단 안에서 생일과 이름을 함께 본다. 다른 구단이면 생일과 이름이 모두 맞는 선수만 받는다
    const b = list.elements.map((e) => ({ e, n: same(p.en, e), d: !!e.birth_date && e.birth_date === p.dob, t: e.team === team })).filter((x) => (x.t ? x.n > 0 || x.d : x.n > 0 && x.d)).map((x) => ({ ...x, s: x.n + (x.d ? 4 : 0) + (x.t ? 1 : 0) })).sort((a, b) => b.s - a.s)[0];
    if (!b || (!b.d && b.n < 2)) { miss.push(`${t.id} ${p.name} (${p.en})`); continue; } // 생일이 다르면 이름과 성이 모두 맞아야 한다
    if (!b.d) doubt.push(`${t.id} ${p.name} (${p.en}, ${p.dob}) = ${b.e.first_name} ${b.e.second_name} ${b.e.birth_date}`); got.set(p.id, b.e);
  } }
  return { got, miss, doubt };
}
