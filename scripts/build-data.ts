// 26/27 선수단(위키백과) + 선수 기록(transfermarkt-datasets) → src/data/teams.json
import { DuckDBInstance } from '@duckdb/node-api';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { CLUBS } from '../src/engine/clubs.ts';
import { KO } from './ko-names.ts';
import { LINEUPS } from './lineups.ts';
import { norm } from './norm.ts';
import { rate, type RawPlayer } from './ratings.ts';

const wiki = async (p: Record<string, string>) => {
  const u = 'https://en.wikipedia.org/w/api.php?' + new URLSearchParams({ format: 'json', formatversion: '2', ...p });
  // 하루 안에 받은 것은 다시 받지 않는다
  const f = `data/raw/wiki/${createHash('md5').update(u).digest('hex')}.json`; if (existsSync(f) && Date.now() - statSync(f).mtimeMs < 864e5) return JSON.parse(readFileSync(f, 'utf8'));
  for (let i = 0; i < 6; i++) {
    const r = await fetch(u, { headers: { 'User-Agent': 'squad-builder/0.1 (personal hobby script)' } }).catch(() => null);
    if (r?.ok) { const j = (await r.json()) as any; mkdirSync('data/raw/wiki', { recursive: true }); writeFileSync(f, JSON.stringify(j)); return j; }
    await new Promise((f) => setTimeout(f, Math.min(30, Number(r?.headers.get('retry-after')) || 5) * 1000));
  }
  throw new Error('위키백과 응답 없음');
};
/** 두 출처의 표기가 다른 선수 (위키 이름 → 기록 데이터 이름) */
const ALIAS: Record<string, string> = { 'Gabriel Magalhães': 'Gabriel', 'Alisson Becker': 'Alisson', 'Kostas Tsimikas': 'Konstantinos Tsimikas',
  'Đorđe Petrović': 'Djordje Petrovic', 'Eli Junior Kroupi': 'Junior Kroupi', 'Yehor Yarmolyuk': 'Yegor Yarmolyuk', 'Kim Ji-soo': 'Ji-soo Kim', 'Dan Bentley': 'Daniel Bentley', 'Charly Alcaraz': 'Carlos Alcaraz', 'Florentino Luís': 'Florentino', 'Andy Robertson': 'Andrew Robertson', 'Mykhailo Mudryk': 'Mykhaylo Mudryk', 'Sávio': 'Savinho' };
/** 기록 데이터에 없는 선수(주로 2부에서 올라온 선수). 신상과 사진은 위키백과, 몸값(백만 유로)과 주발은 직접 적은 추정값 */
const EXTRA: Record<string, [number, string, string]> = {
  'Femi Azeez': [12, 'Right Winger', 'left'], 'Jack Rudoni': [12, 'Attacking Midfield', 'right'], 'Matt Grimes': [5, 'Defensive Midfield', 'left'], 'Ephron Mason-Clark': [9, 'Left Winger', 'right'], 'Ben Wilson': [0.4, 'Goalkeeper', 'right'], 'Jake Bidwell': [0.5, 'Left-Back', 'left'], 'Josh Eccles': [4, 'Central Midfield', 'right'],
  'Hayden Hackney': [22, 'Central Midfield', 'right'], 'Lewie Coyle': [1.5, 'Right-Back', 'right'], 'Charlie Hughes': [9, 'Centre-Back', 'right'], 'Óscar Zambrano': [4, 'Defensive Midfield', 'right'], 'Matt Crooks': [1.5, 'Attacking Midfield', 'right'], 'Regan Slater': [4, 'Central Midfield', 'right'], 'Darnell Furlong': [2, 'Right-Back', 'right'], 'David Button': [0.2, 'Goalkeeper', 'right'],
  'Ewen Jaouen': [8, 'Goalkeeper', 'right'], 'Alan Browne': [1.5, 'Central Midfield', 'right'], 'Timur Tutierov': [4, 'Left Winger', 'right'], 'Alex Borto': [0.4, 'Goalkeeper', 'right'],
};
export { norm };

const con = await (await DuckDBInstance.create('data/raw/transfermarkt-datasets.duckdb', { access_mode: 'READ_ONLY' })).connect();
const rows = async (q: string) => (await con.runAndReadAll(q)).getRowObjectsJson() as any[];
const all = await rows(`select player_id::int id, name, sub_position sub, position pos, foot, height_in_cm h, date_of_birth::date::varchar dob,
  image_url img, market_value_in_eur mv, highest_market_value_in_eur hmv, last_season::int ls, current_club_name club, international_caps caps from players where last_season::int>=2021`);
const forms = new Map<number, { min: number; g: number; a: number; y: number }>((await rows(`select player_id::int id, coalesce(sum(minutes_played),0)::int min, coalesce(sum(goals),0)::int g, coalesce(sum(assists),0)::int a, coalesce(sum(yellow_cards),0)::int y from appearances where date>='2025-07-01' group by player_id`)).map(({ id, ...v }) => [id, v]));
const byName = new Map<string, any[]>();
for (const r of all) (byName.get(norm(r.name)) ?? byName.set(norm(r.name), []).get(norm(r.name))!).push(r);

/** 2026-27 공식 라인업(1~18라운드)에서 실제로 선발로 선 자리와 횟수: 팀 → 선수 → 자리 */
const PLAYED = JSON.parse(readFileSync('scripts/played.json', 'utf8')) as Record<string, Record<string, Record<string, number>>>;
/** 네 번 넘게 섰으면 제 자리, 두세 번이면 거의 익숙한 자리. 수비형과 중앙 미드필더는 같은 줄로 본다 */
const at = (q?: Record<string, number>) => { const n: Record<string, number> = { ...q }; if (n.DM || n.CM) n.DM = n.CM = (n.DM ?? 0) + (n.CM ?? 0); const l = Object.entries(n).filter(([, v]) => v > 1).map(([k, v]) => [k, v > 3 ? 1 : 0.9]); return l.length ? Object.fromEntries(l) : undefined; };
const out: any[] = [];
for (const c of CLUBS) {
  const page = (await wiki({ action: 'query', prop: 'revisions', rvprop: 'content|timestamp', rvslots: 'main', titles: c.wiki })).query.pages[0].revisions[0];
  const block = page.slots.main.content.match(/\{\{\s*fs\s*start[\s\S]*?\{\{\s*fs\s*end/i)[0] as string;
  const squad = [...block.matchAll(/\{\{\s*(?:fs|football squad) player([^\n]*)/gi)].map((m) => {
    const link = m[1].match(/name\s*=\s*\[\[([^\]|]+)(?:\|([^\]]+))?/);
    return { no: Number(m[1].match(/no\s*=\s*(\d+)/)?.[1] ?? 0), nat: m[1].match(/nat\s*=\s*(\w+)/)?.[1] ?? '', wpos: m[1].match(/pos\s*=\s*(\w+)/)?.[1] ?? '',
      title: link?.[1] ?? '', name: (link?.[2] ?? link?.[1] ?? m[1].match(/name\s*=\s*([^|}]+)/)?.[1] ?? '').replace(/\(.*?\)/g, '').trim() };
  });
  const ko = new Map<string, string>();
  const titles = squad.map((s) => s.title).filter(Boolean);
  for (let i = 0; i < titles.length; i += 50) {
    const q = (await wiki({ action: 'query', prop: 'langlinks', lllang: 'ko', lllimit: '500', redirects: '1', titles: titles.slice(i, i + 50).join('|') })).query;
    const back = new Map<string, string>((q.redirects ?? []).map((r: any) => [r.to, r.from]));
    for (const g of q.pages) if (g.langlinks) { ko.set(g.title, g.langlinks[0].title); if (back.has(g.title)) ko.set(back.get(g.title)!, g.langlinks[0].title); }
  }
  // 위키백과의 생년월일로 동명이인을 가리고, 기록이 없는 선수의 신상을 얻는다
  const info = new Map<string, { dob: string; h: number; img: string | null }>();
  await Promise.all(Array.from({ length: Math.ceil(titles.length / 25) }, (_, i) => titles.slice(i * 25, i * 25 + 25)).map(async (part) => {
    const q = (await wiki({ action: 'query', prop: 'revisions|pageimages', rvprop: 'content', rvslots: 'main', rvsection: '0', piprop: 'thumbnail', pithumbsize: '200', pilimit: '50', redirects: '1', titles: part.join('|') })).query, back = new Map<string, string>((q.redirects ?? []).map((r: any) => [r.to, r.from]));
    for (const g of q.pages) {
      const t: string = g.revisions?.[0].slots.main.content ?? '', b = t.match(/birth date[^|}]*\|([^}]*)\}/i)?.[1].split('|').filter((x) => /^\s*\d+\s*$/.test(x)).map(Number), hv = t.match(/\|\s*height\s*=\s*([^\n]*)/i)?.[1] ?? '';
      const h = Number(hv.match(/([12]\.\d+)\s*\|?\s*m/)?.[1] ?? 0) * 100 || Number(hv.match(/(1[5-9]\d|20\d)\s*\|?\s*cm/)?.[1] ?? 0) || (/ft\s*=\s*(\d)/.test(hv) ? Number(hv.match(/ft\s*=\s*(\d)/)![1]) * 30.48 + Number(hv.match(/in\s*=\s*(\d+)/)?.[1] ?? 0) * 2.54 : 0);
      if (b && b.length >= 3) { const v = { dob: `${b[0]}-${String(b[1]).padStart(2, '0')}-${String(b[2]).padStart(2, '0')}`, h: Math.round(h), img: (g.thumbnail?.source as string | undefined)?.split('?')[0] ?? null }; info.set(g.title, v); if (back.has(g.title)) info.set(back.get(g.title)!, v); }
    }
  }));
  const players: any[] = [], odd: string[] = [];
  const missing: string[] = [];
  const group: Record<string, string> = { GK: 'Goalkeeper', DF: 'Defender', MF: 'Midfield', FW: 'Attack' };
  for (const s of squad) {
    const w = info.get(s.title), wd = w?.dob;
    let cand = (byName.get(norm(ALIAS[s.name] ?? s.name)) ?? byName.get(norm(s.title)) ?? []).slice()
      .sort((a, b) => Number(b.dob === wd) - Number(a.dob === wd) || Number(b.pos === group[s.wpos]) - Number(a.pos === group[s.wpos]) || (b.mv ?? 0) - (a.mv ?? 0));
    // 표기가 달라 못 찾으면 생년월일과 성으로 찾는다
    if (wd && !cand.some((r) => r.dob === wd)) { const last = norm(s.name.split(' ').at(-1)!), more = all.filter((r) => r.dob === wd && norm(r.name).includes(last)); if (more.length) cand = more; }
    const ex = EXTRA[s.name];
    if (ex && !(cand[0] && cand[0].dob === wd)) cand = w ? [{ id: 90000000 + (Math.abs([...s.name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) % 1000000), name: s.name, sub: ex[1], pos: group[s.wpos], foot: ex[2], h: w.h || 180, dob: w.dob, img: w.img ?? 'default', mv: ex[0] * 1e6, hmv: ex[0] * 1e6, caps: 0, club: '위키백과' }] : [];
    if (!cand.length) { missing.push(s.name); continue; }
    const r = cand[0]; if (wd && r.dob !== wd) odd.push(`${s.name}(${wd} / ${r.name} ${r.dob} ${r.club})`);
    const f = forms.get(r.id) ?? { min: 0, g: 0, a: 0, y: 0 };
    const raw: RawPlayer = { id: r.id, sub: r.sub, foot: r.foot ?? 'right', h: r.h ?? 182, dob: r.dob, mv: r.mv ?? 500000, hmv: r.hmv ?? r.mv ?? 500000, caps: r.caps ?? 0, ...f };
    const kn = ko.get(s.title)?.replace(/\(.*?\)/g, '').trim();
    players.push({ id: r.id, no: s.no, name: KO[s.name] ?? kn ?? s.name, en: s.name, nat: s.nat, sub: r.sub, at: at(PLAYED[c.id]?.[s.name]), foot: raw.foot, h: raw.h, dob: r.dob, mv: r.mv,
      img: /default/.test(r.img) ? (w?.img ?? null) : r.img, prev: r.club, form: f, ...rate(raw), dupes: cand.length > 1 ? cand.length : undefined });
  }
  const L = LINEUPS[c.id], pick = (txt: string) => txt.split(', ').map((n) => { const k = norm(n), f = players.filter((p) => norm(p.en).endsWith(k)).concat(players.filter((p) => norm(p.en).includes(k))); if (!f.length) odd.push('명단에 없음: ' + n); return f[0]?.id as number | undefined; }).filter((x): x is number => !!x);
  const [cap, pen, fk, cor, xi] = L.map(pick);
  out.push({ id: c.id, name: c.name, short: c.short, asOf: page.timestamp, duty: { cap, pen, fk, cor }, xi: new Set(xi).size === 11 ? xi : undefined, players });
  if (new Set(xi).size !== 11) odd.push('최근 선발 ' + new Set(xi).size + '명');
  console.log(`\n${c.name} ${page.timestamp} ${players.length}/${squad.length}명 연결, 미연결: ${missing.join(', ') || '없음'}, 사진 없음: ${players.filter((p) => !p.img).map((p) => p.en).join(', ') || '없음'}${odd.length ? '\n  확인할 것: ' + odd.join(' / ') : ''}`);
  for (const p of players) console.log(`${String(p.no).padStart(2)} ${p.name} | ${p.sub} | ${p.dob} ${p.prev} | CA${p.ca} PA${p.pa} | ${p.form.min}분 ${p.form.g}골 ${p.form.a}도움${p.dupes ? ' [동명 ' + p.dupes + ']' : ''}`);
}
mkdirSync('src/data', { recursive: true });
writeFileSync('src/data/teams.json', JSON.stringify(out));
