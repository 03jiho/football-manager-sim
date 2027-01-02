import './ui/style.css';
import './ui/desk.css';
import raw from './data/teams.json';
import { partyRest, partyText } from './engine/party.ts';
import { KO, GKS, MENTAL, PHYS, TECH } from './engine/attrs.ts';
import { copy, manage, relieve } from './engine/ai.ts';
import { arrange, bend, bestEleven, clockOf, condition, CONDS, condName, DT, H, lineAt, Match, seat, Side, W, type Ev, type P, type PlayerData, type Segment, type TeamData } from './engine/match.ts';
import { codeOf, effOf, fit, groupOf, IN_ROLES, MANAGERS, FOE_MAX, FOES, noIns, OUT_ROLES, roleAt, roleIn, SHAPES, slotsOf, STYLES, suggest, type Foe, type Role, type Shape, type Tactic } from './engine/tactics.ts';
import { clean } from './engine/clean.ts';
import { MODES, Scout, minutes, type Mode } from './engine/scout.ts';
import { Coach, type Tip } from './engine/coach.ts';
import { DUTIES, dutyOf, dutyScore, usual, type Duty } from './engine/duty.ts';
import { FEELS, advise, lineOf, ONES, SPECIAL, TONES, type One, type Tone, type When } from './engine/talk.ts';
import { TRAITS, traitsOf } from './engine/traits.ts';
import { Link, newCode } from './net/link.ts';
import { PAUSES, POOLS, SECS, SIZES, type Cmd, type DraftCfg, type Frame, type Plan, type Seat, type State } from './net/room.ts';
import { bestShape, draftTactic, draftTeam, POOL_INFO, replay } from './engine/draft.ts';
import { DraftView } from './ui/draft-view.ts';
import { CLUBS, clubOf, type Kit } from './engine/clubs.ts';
import { kitsOf } from './ui/kits.ts';
import { starOf } from './engine/stars.ts';
import faces from './data/faces.json';
import { Pitch, shortName, snap, type Clip, type View } from './ui/pitch.ts';
import { Crowd, VOLS } from './ui/sound.ts';
import { roleFit } from './engine/rolefit.ts';
import { derby, specials } from './engine/special.ts';
import { labelOf, pic, tile, TILES, valOf, type Val } from './ui/tiles.ts';
import { STYLE_INFO, summary } from './ui/style-info.ts';
import { mark, word } from './ui/logo.ts';
import { keep, mark3, pasts, power, tally as sumUp } from './ui/home.ts';
import { orders } from './ui/orders.ts';
import { resultCard } from './ui/card.ts';
import { heat, network, passMap, shotMap, Track } from './ui/charts.ts';

const ALL = raw as unknown as TeamData[], app = document.getElementById('app')!;
const $ = <T extends HTMLElement>(q: string) => app.querySelector(q) as T;
const POS: Record<string, string> = { Goalkeeper: '골키퍼', 'Centre-Back': '센터백', 'Left-Back': '왼쪽 풀백', 'Right-Back': '오른쪽 풀백', 'Defensive Midfield': '수비형 미드필더', 'Central Midfield': '중앙 미드필더', 'Attacking Midfield': '공격형 미드필더', 'Left Winger': '왼쪽 윙어', 'Right Winger': '오른쪽 윙어', 'Left Midfield': '왼쪽 미드필더', 'Right Midfield': '오른쪽 미드필더', 'Centre-Forward': '스트라이커', 'Second Striker': '세컨드 스트라이커' };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** 공개용으로 빌드하면(VITE_PUBLIC=1) 선수 사진과 구단 문장을 쓰지 않고 직접 그린 그림으로 바꾼다 */
const PUBLIC = import.meta.env.VITE_PUBLIC === '1', uri = (svg: string) => 'data:image/svg+xml,' + encodeURIComponent(svg);
const BLANK = uri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><path fill="#c9c6bb" d="M0 0h100v120H0z"/><path fill="#8d8b83" d="M50 22c13 0 21 10 21 24S62 74 50 74 29 60 29 46s8-24 21-24zM10 120c2-26 17-38 40-38s38 12 40 38z"/></svg>');
const badge = (id: string) => { const c = clubOf(id); return uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 139 181"><path d="M8 8h123v92c0 40-30 62-61.500 73C38 162 8 140 8 100z" fill="${c.home[0]}" stroke="${c.home[1]}" stroke-width="7"/><text x="69.500" y="98" font-family="sans-serif" font-weight="700" font-size="40" text-anchor="middle" fill="${c.home[1]}">${c.short}</text></svg>`); };
const pairOf = (ids: readonly string[]) => ids.map((id) => ALL.find((t) => t.id === id)!) as [TeamData, TeamData];
const drafted = (q: State | null | undefined) => !!q?.draft && q.draft.picks[0].length >= q.draft.size;
/** 두 팀과 감독. 드래프트를 마쳤으면 뽑은 선수로 만든 팀이고, 구단에서는 유니폼과 문장만 빌린다 */
function crew(ids: readonly string[], q?: State | null): { teams: [TeamData, TeamData]; mg: ReturnType<(typeof MANAGERS)[string]>[] } {
  const T = pairOf(ids); if (!drafted(q)) return { teams: T, mg: T.map((t) => MANAGERS[t.id]()) }; const d = q!.draft!, B = replay(ALL, d), n = [0, 1].map((t) => (q!.seats[t]?.name ?? '').replace(/[&<>"'`]/g, '').trim() || '감독'), same = n[0] === n[1];
  const S = [0, 1].map((t) => B.squads[d.swap ? 1 - t : t]); return { teams: T.map((c, t) => draftTeam(c, S[t], `${n[t]}${same ? (t ? ' 원정' : ' 홈') : ''} 팀`)) as [TeamData, TeamData], mg: S.map((s, t) => ({ ...MANAGERS[T[t].id](), name: n[t], blurb: `뽑은 선수들에게 가장 잘 맞는 ${bestShape(s)} 대형과 균형 잡힌 지침입니다. 원하는 대로 바꿔 보세요.`, tactic: draftTactic(s) })) };
}
/** 원래 포지션을 짧게 */
const CODE: Record<string, Role> = { Goalkeeper: 'GK', 'Right-Back': 'RB', 'Centre-Back': 'CB', 'Left-Back': 'LB', 'Defensive Midfield': 'DM', 'Central Midfield': 'CM', 'Right Midfield': 'RW', 'Attacking Midfield': 'AM', 'Left Midfield': 'LW', 'Right Winger': 'RW', 'Left Winger': 'LW', 'Second Striker': 'ST', 'Centre-Forward': 'ST' };
/** 문장마다 원본의 여백과 모양이 달라 같은 높이로 두면 둥근 것이 작아 보인다. 칠해진 넓이와 바깥 크기를 재서 비슷해 보이게 맞춘 배율 */
const FIT: Record<string, number> = { ars: 1.05, liv: 1.18, bre: 1.19, bha: 1.19, che: 1.22, cry: 1.07, eve: 1.19, ips: 1.02, lee: 1.04, mci: 1.19, mun: 1.21, new: 1.21, nfo: 1.05, sun: 1.23, tot: 1.15 };
const crest = (id: string, n = 34) => `<img class="crest${!PUBLIC && id === 'tot' ? ' wh' : ''}" src="${PUBLIC ? badge(id) : `https://tmssl.akamaized.net/images/wappen/head/${clubOf(id).tm}.png`}" alt="" referrerpolicy="no-referrer" style="height:${n}px;scale:${PUBLIC ? 1 : FIT[id] ?? 1}">`;
const MENT = ['아주 수비적', '수비적', '균형', '공격적', '아주 공격적'], MDESC = ['박스 앞을 걸어 잠그고 멀리 걷어냅니다.', '뒷공간을 비우지 않고 안정적으로 갑니다.', '공격과 수비의 균형을 맞춥니다.', '더 많은 선수가 공격에 가담합니다.', '뒷공간을 감수하고 총공세로 나섭니다.'];
/** 경기 중 '지시' 메뉴에서 한 단계씩 바꾸는 것 */
const STEPS: [string, string, string[]][] = [['out.line', '수비 라인', ['아주 낮게', '낮게', '보통', '높게', '아주 높게']], ['out.pressLine', '압박 시작', ['자기 진영', '낮은 곳', '중원', '높은 곳', '상대 박스']], ['out.intensity', '압박 강도', ['자리 지킴', '약하게', '보통', '강하게', '전력']], ['in.tempo', '템포', ['느리게', '차분히', '보통', '빠르게', '숨가쁘게']], ['in.direct', '패스 길이', ['아주 짧게', '짧게', '보통', '길게', '직선적']], ['in.width', '공격 폭', ['좁게', '약간 좁게', '보통', '넓게', '최대한']], ['in.runs', '침투', ['거의 안 함', '적게', '보통', '자주', '계속']]];
/** 유니폼 뒷면. 몸판과 소매, 소맷단, 깃, 옆 그늘을 따로 그린다 */
const shirt = (no: number, [a, ink, b]: Kit) => `<svg class="kit" viewBox="0 0 48 42" aria-hidden="true"><path class="o" d="M17 2.6 12.5 4.6C8.6 6.2 6.6 8.4 5.1 12L1.4 21l8.2 3.6 2.9-6.4L13 40q11 2.4 22 0l.5-21.800 2.900 6.400L46.600 21 42.900 12C41.400 8.400 39.400 6.200 35.500 4.600L31 2.600C28.800 6 19.200 6 17 2.600z"/><path fill="${a}" d="M17 2.600 12.400 4.700 12.500 18 13 40q11 2.400 22 0l.5-22 .1-13.300L31 2.600C28.800 6 19.200 6 17 2.600z"/><path fill="${b}" d="M12.500 4.600C8.600 6.200 6.600 8.400 5.100 12L1.400 21l8.200 3.600 2.900-6.400zM35.500 4.600c3.900 1.600 5.900 3.800 7.400 7.400l3.700 9-8.200 3.600-2.900-6.400z"/><path fill="${ink}" fill-opacity=".85" d="M2.200 19.100l8.200 3.600-.8 1.900L1.400 21zM45.800 19.100l-8.200 3.600.8 1.900 8.200-3.600z"/><path fill="${ink}" fill-opacity=".85" d="M17 2.600l1.500-.6c2 2.700 9 2.700 11 0l1.500.6C28.400 7.400 19.600 7.400 17 2.600z"/><path fill="#000" fill-opacity=".14" d="M35.600 4.700 35.500 18 35 40q-2.400.5-4.800.8C32.800 31 33.600 17 32 6zM12.500 18.200 10.800 22l1.900 0zM35.500 18.200l1.700 3.800-1.800 0z"/><text x="24" y="31" style="fill:${ink}">${no || ''}</text></svg>`;
/** 별 다섯 개의 윤곽. n은 반 개 단위이고, 홀수면 마지막 별은 왼쪽 절반만 그린다 */
const starPath = (n: number) => { let d = ''; for (let i = 0; i * 2 < n; i++) { const x = 6 + i * 12, p = (k: number) => { const r = k & 1 ? 2.35 : 5.4, t = (k * Math.PI) / 5; return `${(x + r * Math.sin(t)).toFixed(2)} ${(6.4 - r * Math.cos(t)).toFixed(2)}`; }; d += `M${(n - i * 2 === 1 ? [0, 9, 8, 7, 6, 5] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).map(p).join('L')}z`; } return d; };
/** 별 다섯 개를 어둡게 깔고 점수만큼 채운다. 반 개는 왼쪽 절반만 채운다. c가 ftc면 역할과 어울리는 정도(초록) */
const star = (v: number) => stars(Math.max(1, Math.min(10, Math.round((v - 70) / 11)))), stars = (n: number, c = '') => `<svg class="stars ${c}" viewBox="0 0 60 12" role="img" aria-label="별 다섯 개 중 ${n / 2}개"><path class="e" d="${starPath(10)}"/><path d="${starPath(n)}"/></svg>`;
/** 공식 프로필(투명 배경, 상반신)은 얼굴 쪽을 확대해 크기를 맞춘다 */
const shots = new Map<number, HTMLImageElement>();
/** 공식 사진마다 얼굴 크기와 자리가 달라서, 미리 잰 값(배율, 얼굴 가운데, 위로 당길 양)으로 맞춘다 */
const face = (id: number | string) => { const v = (faces as Record<string, number[]>)[id]; return v ? ` style="--f:${v[0]};--c:${v[1]};--t:${v[2]}"` : ''; };
const img = (p: PlayerData) => `<img${!PUBLIC && p.img?.includes('premierleague.com') ? ` class="fc"${face(p.id)}` : !PUBLIC && p.img ? ' class="tm"' : ''} src="${(!PUBLIC && p.img) || BLANK}" alt="" referrerpolicy="no-referrer" ${shots.has(p.id) ? 'decoding="sync"' : 'loading="lazy"'}>`;

const TITLE = document.title;
const store = (k: string, v?: string) => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k) ?? ''; } catch { return ''; } };
/** 구단 고르기 칸 */
const clubGrid = (now: readonly string[], mine = '') => `<div class="clubs">${[...CLUBS].sort((a, b) => a.name.localeCompare(b.name, 'ko')).map((c) => `<button data-cl="${c.id}" class="${now.includes(c.id) ? (mine && c.id !== mine ? 'in foe' : 'in') : ''}">${crest(c.id, 34)}<span>${c.name}</span>${mine && now.includes(c.id) ? `<em>${c.id === mine ? '내 팀' : '상대'}</em>` : ''}</button>`).join('')}</div>`;
/** 두 팀의 실제 선발이 감독의 대형으로 마주 선 경기장 */
function faceOff(T: [TeamData, TeamData], kits: ReturnType<typeof kitsOf>): string {
  const dots = T.map((t, i) => {
    const q = MANAGERS[t.id]().tactic, l = (t.xi ?? []).map((id) => t.players.find((p) => p.id === id)).filter((p): p is PlayerData => !!p), sl = slotsOf(q, 'in');
    return (l.length === 11 ? l : bestEleven(t.players, q.base)).map((p, n) => { const [, d, y] = n ? sl[n - 1] : ['GK', -0.2, 0] as const, x = n ? 12 + d * 35 : 4.5, k = kits[n ? i : i + 2], X = i ? W - x : x, Y = i ? H / 2 - y * 30 : H / 2 + y * 30; return `<g transform="translate(${X.toFixed(1)} ${Y.toFixed(1)})"><circle r="2.500" fill="${k[0]}" stroke="${k[1]}" stroke-width=".35"/><text y=".95" class="n" style="fill:${k[1]}">${p.no || ''}</text><text y="${(n ? shortName(p).length > 5 && d > 0.2 : sl.some((c) => Math.abs(c[2]) < 0.2 && c[1] < 0.2)) ? -3.3 : 5}" class="m">${esc(shortName(p))}</text></g>`; }).join('');
  }).join('');
  const box = (x: number, s: number) => `M${x} 13.840h${16.5 * s}v40.320h${-16.5 * s}M${x} 24.840h${5.5 * s}v18.320h${-5.5 * s}M${x + 16.5 * s} 26.700a9.150 9.150 0 0 ${s > 0 ? 1 : 0} 0 14.600`;
  return `<svg class="fo" viewBox="-3 -3 ${W + 6} ${H + 6}" role="img" aria-label="${T[0].name}과 ${T[1].name}의 선발 대형">${Array.from({ length: 10 }, (_, i) => `<path fill="${i % 2 ? '#3c8a4e' : '#36804a'}" d="M${i ? i * 10.5 : -3} -3h${i % 9 ? 10.500 : 13.500}v${H + 6}h${i % 9 ? -10.500 : -13.500}z"/>`).join('')}<path fill="none" stroke="#e9efe4" stroke-width=".32" d="M0 0h105v68H0zM52.500 0v68M61.650 34a9.150 9.150 0 1 0-18.300 0a9.150 9.150 0 1 0 18.300 0${box(0, 1)}${box(105, -1)}"/>${dots}</svg>`;
}
function start(note = '') {
  const code = /^#([a-z0-9]{6,12})$/.exec(location.hash)?.[1], saved = store('tl-pair').split(','), pair: [string, string] = saved.length === 2 && saved[0] !== saved[1] && saved.every((id) => CLUBS.some((c) => c.id === id)) ? [saved[0], saved[1]] : ['ars', 'liv']; let team: 0 | 1 = store('tl-side') === '1' ? 1 : 0, slot: 0 | 1 = team;
  const name = `<label class="nick">감독 이름 <input id="nk" maxlength="12" value="${esc(store('tl-name'))}" placeholder="안 적어도 됩니다"></label>`;
  app.innerHTML = `<header class="mast">${mark(38)}${word(24)}<p>전술 짜서 한 판</p></header><main class="start${code ? ' join' : ' wide'}">${note ? `<p class="warn">${esc(note)}</p>` : ''}${code ? `<h1>친구가 초대한 경기</h1><p>이름을 적고 들어가면 대기실로 갑니다. 팀이나 선수를 고르고 전술을 짠 뒤, 둘 다 준비를 마치면 경기가 시작됩니다.</p>${name}<div class="go"><button id="jo" class="on">들어가기</button><button id="no">혼자 하기로 돌아가기</button></div>`
    : `<div class="duel" id="pk"></div><div class="mid2"><p id="hint"></p><button id="sw">홈과 원정 바꾸기</button><button id="rd2">상대 무작위로</button></div><div id="cg"></div><div class="hnf"><p id="rec" hidden></p><p class="note">2026/27 프리미어리그 20개 팀, 부상 선수까지 넣은 베스트 11과 지금 감독의 전술로 시작합니다. 능력치와 세부 전술은 공개된 자료를 보고 추정했습니다.</p></div><div class="go">${name}<div class="gob"><p id="vsb"></p><button id="dr"><b>친구와 드래프트</b><small>선수를 번갈아 뽑기</small></button><button id="fr"><b>친구와 하기</b><small>링크 하나로 1 대 1</small></button><button id="so" class="on"><b>혼자 하기</b><small>컴퓨터 감독과 바로</small></button></div></div>`}</main>`;
  const nick = () => { const v = ($('#nk') as HTMLInputElement).value.trim(); store('tl-name', v); return v || (code ? '친구' : '방장'); };
  if (code && Link.known(code) && !note) { const c = code, link = new Link(c, store('tl-name') || (Link.known(c) === 'host' ? '방장' : '친구')); app.innerHTML = '<main class="start"><h1>방으로 돌아가는 중</h1><p>잠시만 기다려 주세요.</p></main>'; link.on = (s) => { if (s.k === 'state') game(s.you, s.teams, link, s); else if (s.k === 'err') { history.replaceState(null, '', location.pathname); start(s.text); } }; return; }
  const enter = (c: string, t?: 0 | 1, dr = false) => { const link = new Link(c, nick(), t, t === undefined ? undefined : pair); app.innerHTML = '<main class="start"><h1>방에 들어가는 중</h1><p>잠시만 기다려 주세요.</p></main>'; link.on = (s) => { if (s.k === 'state') { game(s.you, s.teams, link, s); if (dr) link.send({ k: 'set', draft: { size: 14, sec: 30, pool: 'mix' } }); } else if (s.k === 'err') { history.replaceState(null, '', location.pathname); start(s.text); } }; };
  if (code) { $('#jo').onclick = () => enter(code); $('#no').onclick = () => { history.replaceState(null, '', location.pathname); start(); }; return; }
  const nameOf = (id: string) => CLUBS.find((c) => c.id === id)!.name;
  const P = pasts(); if (P.length) { const el = $('#rec'), l = P[0]; el.hidden = false; el.innerHTML = `<b>내 기록</b> ${sumUp(P)}<span>지난 경기 ${nameOf(l.me)} ${l.gf} : ${l.ga} ${nameOf(l.foe)}, ${mark3(l)}</span>`; }
  const draw = () => {
    store('tl-pair', pair.join()); store('tl-side', String(team));
    const T = pairOf(pair), kits = kitsOf(pair[0], pair[1]);
    $('#pk').innerHTML = T.map((t, i) => { const g = MANAGERS[t.id](), best = starOf(t, t.players.filter((p) => !t.xi || t.xi.includes(p.id))); return `<button data-t="${i}" class="sidec${i === slot ? ' sel' : ''}"><small>${i === team ? '내 팀' : '상대'}, ${i ? '원정' : '홈'}</small><div class="ph">${crest(t.id, 70)}<b>${t.name}</b></div><p>${g.blurb}</p><ul class="pw">${power(t).map(([n, v]) => `<li><span>${n}</span>${star(v)}</li>`).join('')}</ul><dl><dt>감독</dt><dd>${g.name}</dd><dt>대형</dt><dd>${g.tactic.base}</dd><dt>핵심 선수</dt><dd>${esc(best.name)}</dd></dl></button>`; }).join('') + faceOff(T, kits);
    $('#hint').innerHTML = `<b>${slot === team ? '내 팀' : '상대'}</b>을 고르는 중입니다. ${slot === team ? '상대' : '내 팀'}를 바꾸려면 위의 ${T[1 - slot].name} 칸을 누르세요.`.replace('<b>상대</b>을', '<b>상대</b>를').replace('내 팀를', '내 팀을'); $('#cg').innerHTML = clubGrid(pair, pair[team]); const dn = derby(pair[0], pair[1]); $('#vsb').innerHTML = `${T[0].name} 대 ${T[1].name}${dn ? `<small>${dn}</small>` : ''}`;
    app.querySelectorAll<HTMLButtonElement>('[data-t]').forEach((b) => (b.onclick = () => { slot = Number(b.dataset.t) as 0 | 1; draw(); }));
    app.querySelectorAll<HTMLButtonElement>('[data-cl]').forEach((b) => (b.onclick = () => { const id = b.dataset.cl!; if (pair[1 - slot] === id) pair.reverse(); else pair[slot] = id; draw(); }));
  };
  $('#sw').onclick = () => { pair.reverse(); team = (1 - team) as 0 | 1; slot = (1 - slot) as 0 | 1; draw(); };
  $('#rd2').onclick = () => { const l = CLUBS.filter((c) => !pair.includes(c.id)); pair[1 - team] = l[Math.floor(Math.random() * l.length)].id; draw(); };
  $('#so').onclick = () => { nick(); game(team, pair, null); }; for (const k of ['#fr', '#dr']) $(k).onclick = () => { const c = newCode(); history.replaceState(null, '', '#' + c); enter(c, team, k === '#dr'); }; draw();
}

function game(me: 0 | 1, ids: readonly string[], link: Link | null, first?: State) {
  let { teams: TEAMS, mg } = crew(ids, first);
  const byId = (t: number, id: number) => TEAMS[t].players.find((p) => p.id === id);
  let opp = (1 - me) as 0 | 1, mem = { mode: 'normal' }, room: State | null = first ?? null, stage: 'room' | 'prep' | 'play' | 'draft' = link ? 'room' : 'prep';
  /** 실제 최근 선발을 감독의 기본 대형에 앉힌 것 */
  const recent = (t: number, base = mg[t].tactic.base) => { const l = (TEAMS[t].xi ?? []).map((id) => byId(t, id)).filter((p): p is PlayerData => !!p); return l.length === 11 ? (base === mg[t].tactic.base ? l : arrange(l, base)) : undefined; };
  /** 받은 구성을 그대로 믿지 않는다. 선발이 이상하면 자동으로 고른다 */
  const sideOf = (t: 0 | 1, plan?: Plan | null) => { const ids = (x: number) => new Set(TEAMS[x].players.map((p) => p.id)), xi = Array.isArray(plan?.xi) ? plan.xi.map((id) => byId(t, id)) : [], ok = xi.length === 11 && xi.every(Boolean) && new Set(xi).size === 11 && xi.every((p, i) => (p!.sub === 'Goalkeeper') === (i === 0)); return new Side(TEAMS[t], plan ? clean(plan.tac, ids(t), ids(1 - t)) : copy(mg[t].tactic), ok ? (xi as PlayerData[]) : recent(t)); };
  const planOf = (s: Side): Plan => ({ xi: s.ps.map((p) => p.d.id), tac: copy(s.tac) });
  const build = (seed: number, plans: (Plan | null | undefined)[]) => new Match(sideOf(0, plans[0]), sideOf(1, plans[1]), seed);
  let m = build(first?.seed ?? ((Math.random() * 2 ** 31) | 0 || 1), []), mine = m.sides[me];
  let speed = first?.speed ?? (Number(store('tl-speed')) || 2), mode = (first?.mode ?? (store('tl-mode') in MODES ? store('tl-mode') : 'wide')) as Mode, paused = true, tab = 'tac', phase: 'in' | 'out' = 'in', both = true, look: 'mix' | 'in' | 'out' | 'two' = 'mix', pop: { id: number; ph: 'in' | 'out'; v: string; /** 처음 연 쪽. 창 안에서 국면을 바꿔도 창은 제자리에 둔다 */ at?: 'in' | 'out' } | null = null, zone: 'own' | 'mid' | 'opp' = 'mid', cmp: 'in' | 'out' = 'in', last = 0, prev = snap(m), cur = prev, tick = 0, clock = 0, shown = 0, open = innerWidth > 900, logs: string[] = [], caps: { html: string; cls: string }[] = [], mom: number[] = [], numbers = false, reroll = 0, inRoom = false, asking = 0, skipping = false;
  // 친구 대결: 서버가 정한 순서대로 온 지시와, 어디까지 진행해도 되는지
  let horizon = 0, heard = 0, queue: Frame[] = [], pend: Tactic | null = null, asked = { to: 0, at: 0 }, pauseEnd = 0, split = false, on = true;
  const view: View = { shape: false, names: false, aim: 0, selected: null, me }, crowd = new Crowd(), scout = new Scout();
  const kits = () => kitsOf(TEAMS[0].id, TEAMS[1].id), col = (t: number) => kits()[t][0], oppName = () => (link ? room?.seats[opp]?.name ?? '친구' : mg[opp].name), hostMe = () => !link || room?.host === me;
  const speeds = link ? [1, 2, 3, 6] : [1, 2, 3, 6, 10, 40], spName = (v: number) => (v === 1 ? '실제 속도' : v + '배');
  const setSpeed = (v: number) => { if (!hostMe() || !speeds.includes(v)) return; speed = v; store('tl-speed', String(v)); if (link) link.send({ k: 'set', speed: v }); dials(); };
  const setMode = (v: Mode) => { if (!hostMe()) return; mode = v; store('tl-mode', v); if (link) link.send({ k: 'set', mode: v }); rescout(); dials(); lobby(); };
  /** 속도와 보기 방식. 경기 중에도 바로 바꾼다. 친구 대결은 방장이 바꾸면 두 화면에 함께 적용된다 */
  function dials() {
    for (const d of app.querySelectorAll<HTMLElement>('#di,#di2')) dial(d); app.querySelectorAll<HTMLElement>('.mins').forEach((e) => (e.textContent = `한 판에 약 ${minutes(mode, speed)}분`));
  }
  function dial(d: HTMLElement) {
    const lock = hostMe() ? '' : 'disabled title="방장이 정합니다"', ms = Object.keys(MODES) as Mode[], nm = (k: Mode) => MODES[k].name.replace(/ (경기|하이라이트|장면)$/, ''), min = (k: Mode, v: number) => `약 ${minutes(k, v)}분`;
    if (d.closest('.wch')) { // 전술 화면은 자리가 좁아 목록으로 고른다
      d.innerHTML = `<select data-s="sp" aria-label="속도" ${lock}>${speeds.map((v) => `<option value="${v}" ${v === speed ? 'selected' : ''}>${spName(v)}</option>`).join('')}</select><select data-s="md" aria-label="보기 방식" ${lock}>${ms.map((k) => `<option value="${k}" ${k === mode ? 'selected' : ''}>${MODES[k].name}</option>`).join('')}</select>`;
      d.querySelector<HTMLSelectElement>('[data-s=sp]')!.onchange = (e) => setSpeed(Number((e.target as HTMLSelectElement).value)); d.querySelector<HTMLSelectElement>('[data-s=md]')!.onchange = (e) => setMode((e.target as HTMLSelectElement).value as Mode); return;
    }
    const hall = !!d.closest('.hall');
    d.innerHTML = hall ? `<h3>속도 <small>실제보다 몇 배 빠르게 볼지</small></h3><div class="cho sps">${speeds.map((v) => `<button data-sp="${v}" class="${v === speed ? 'on' : ''}" ${lock}><b>${spName(v)}</b><small>한 판 ${min(mode, v)}</small></button>`).join('')}</div><h3>보기 방식 <small>어떤 장면까지 볼지 정합니다. 건너뛴 시간에도 경기는 똑같이 진행됩니다</small></h3><div class="cho">${ms.map((k) => `<button data-md="${k}" class="${k === mode ? 'on' : ''}" ${lock}><b>${MODES[k].name}</b><span>${MODES[k].desc}</span><small>한 판 ${min(k, speed)}</small></button>`).join('')}</div>`
      : `<div class="grp speed" role="group" aria-label="속도">${speeds.map((v) => `<button data-sp="${v}" class="${v === speed ? 'on' : ''}" ${lock || `title="${spName(v)}, 한 판 ${min(mode, v)}"`}>${v}배</button>`).join('')}</div><div class="grp" role="group" aria-label="보기 방식">${ms.map((k) => `<button data-md="${k}" class="${k === mode ? 'on' : ''}" ${lock || `title="${MODES[k].desc}, 한 판 ${min(k, speed)}"`}>${nm(k)}</button>`).join('')}</div>`;
    d.querySelectorAll<HTMLElement>('[data-sp]').forEach((b) => (b.onclick = () => setSpeed(Number(b.dataset.sp)))); d.querySelectorAll<HTMLElement>('[data-md]').forEach((b) => (b.onclick = () => setMode(b.dataset.md as Mode)));
  }
  const sleeve = (p: P, t: number) => shirt(p.d.no, kits()[p === m.sides[t].ps[0] ? t + 2 : t]);
  let subsView = false, wide = true, incoming = 0, gear = false;
  let pitch: Pitch;
  const ic = (d: string, f = false) => `<svg class="ic" viewBox="0 0 20 20" aria-hidden="true" ${f ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'}><path d="${d}"/></svg>`;
  const ICON = { swap: ic('M3 7h12M12 4l3 3-3 3M17 13H5M8 10l-3 3 3 3'), tac: ic('M5 17V4M2.500 6.500 5 4l2.500 2.500M11 4l4 4M15 4l-4 4M11 12l4 4M15 12l-4 4'), cmd: ic('M4 2.500h12v15H4zM7 6.500h6M7 10h6M7 13.500h3.500'), ment: ic('M10 17V3M6 7l4-4 4 4M3 17h14'), style: ic('M3 5h14M3 10h9M3 15h5M15 12v5M12.500 14.500h5'), dn: ic('M6 8l4 4 4-4').replace('class="ic"', 'class="ic dn"'), rec: ic('M3 11h3v6H3zM8.500 3h3v14h-3zM14 7h3v10h-3z', true), gear: ic('M8.700 1.500h2.600l.5 2.300 1.700.7 2-1.300 1.800 1.800-1.300 2 .7 1.700 2.300.5v2.600l-2.300.5-.7 1.700 1.300 2-1.800 1.800-2-1.300-1.700.7-.5 2.300H8.700l-.5-2.300-1.700-.7-2 1.300-1.800-1.800 1.300-2-.7-1.700-2.300-.5V9.200l2.300-.5.7-1.700-1.300-2 1.800-1.800 2 1.300 1.700-.7zM10 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', true), snd: ic('M3 7.500h3l4-3.500v12l-4-3.500H3z', true).replace('</svg>', '<path class="w1" d="M12.500 7.500a3.500 3.500 0 0 1 0 5"/><path class="w2" d="M14.500 5.500a6.400 6.400 0 0 1 0 9"/><path class="w3" d="M16.500 3.500a9.200 9.200 0 0 1 0 13"/><path class="w0" d="M13 7.500l5 5M18 7.500l-5 5"/></svg>'), play: ic('M5 2.500v15l12-7.500z', true), opp: ic('M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM10 1v4M10 15v4M1 10h4M15 10h4'), stop: ic('M4.500 3h4v14h-4zM11.500 3h4v14h-4z', true) };
  let menu: '' | 'cmd' | 'ment' | 'style' | 'snd' = '';
  /** 왼쪽 위 메뉴. 전술 화면을 열지 않고 경기 중에 바로 지시한다 */
  function drawMenu() {
    const el = app.querySelector<HTMLElement>('#mn'); if (!el) return; app.querySelectorAll<HTMLElement>('[data-mn]').forEach((b) => { b.classList.toggle('on', b.dataset.mn === menu); b.setAttribute('aria-expanded', String(b.dataset.mn === menu)); }); const t = pend ?? mine.tac; $('#mt').innerHTML = `<small>성향</small>${MENT[t.mentality - 1]}`; el.hidden = !menu; if (!menu) return;
    const from = app.querySelector<HTMLElement>(`[data-mn="${menu}"]`)!; el.style.left = `${Math.max(8, Math.min(innerWidth - 300, from.getBoundingClientRect().left))}px`; el.style.top = `${from.getBoundingClientRect().bottom + 6}px`;
    el.innerHTML = `<p>${{ cmd: '지침을 한 단계씩 바꿉니다. 누르면 바로 경기에 반영됩니다.', ment: '얼마나 공격적으로 할지 정합니다. 다른 지침은 그대로입니다.', style: '수비 라인, 압박, 템포, 패스를 한꺼번에 바꿉니다.', snd: '관중 소리와 휘슬 소리의 크기입니다.' }[menu]}</p>` + (menu === 'snd' ? [...VOLS].reverse().map(([n], i) => `<button data-vo="${3 - i}" class="${sndNow() === 3 - i ? 'on' : ''}">${n}</button>`).join('') : menu === 'cmd' ? STEPS.map(([path, name, words]) => { const [a, b] = path.split('.') as ['in', 'direct'], v = Number(t[a][b]); return `<div class="stp"><span>${name}<b>${words[v - 1]}</b></span><button data-st="${path}" data-d="-1" aria-label="${name} 낮추기" ${v < 2 ? 'disabled' : ''}>−</button><i>${[1, 2, 3, 4, 5].map((k) => `<u class="${k <= v ? 'f' : ''}"></u>`).join('')}</i><button data-st="${path}" data-d="1" aria-label="${name} 높이기" ${v > 4 ? 'disabled' : ''}>+</button></div>`; }).join('') + `<label><input type="checkbox" id="ws" ${t.in.waste ? 'checked' : ''}> 시간 끌기</label>`
      : menu === 'ment' ? [...MENT].reverse().map((n, i) => `<button data-me="${5 - i}" class="${t.mentality === 5 - i ? 'on' : ''}">${n}<small>${MDESC[4 - i]}</small></button>`).join('') : `<button data-sy="_" class="${isBase() ? 'on' : ''}">${TEAMS[me].draft ? '기본 전술' : `${mg[me].name} 감독의 전술`}<small>경기 전 기본 전술로 돌아갑니다.</small></button>${Object.entries(STYLES).map(([k, v]) => `<button data-sy="${k}">${v.name}<small>${v.desc}</small></button>`).join('')}`);
    el.querySelectorAll<HTMLElement>('[data-st]').forEach((b) => (b.onclick = () => { const [a, k] = b.dataset.st!.split('.') as ['in', 'direct'], [, name, words] = STEPS.find((q) => q[0] === b.dataset.st)!, v = Number(t[a][k]) + Number(b.dataset.d); change((q) => { (q[a] as unknown as Record<string, number>)[k] = v; }, `${name}: ${words[v - 1]}`); drawMenu(); }));
    el.querySelectorAll<HTMLElement>('[data-vo]').forEach((b) => (b.onclick = () => { menu = ''; void setSnd(Number(b.dataset.vo)); drawMenu(); }));
    const ws = el.querySelector<HTMLInputElement>('#ws'); if (ws) ws.onchange = () => { change((q) => { q.in.waste = ws.checked; }, ws.checked ? '시간을 끌라고 지시합니다.' : '다시 평소 속도로 진행하라고 지시합니다.'); drawMenu(); };
    el.querySelectorAll<HTMLElement>('[data-me]').forEach((b) => (b.onclick = () => { const v = Number(b.dataset.me); menu = ''; change((q) => { q.mentality = v as Tactic['mentality']; }, `성향: ${MENT[v - 1]}`); drawMenu(); }));
    el.querySelectorAll<HTMLElement>('[data-sy]').forEach((b) => (b.onclick = () => { menu = ''; setStyle(b.dataset.sy!); drawMenu(); }));
  }
  /** 관중 소리: 0 끄기, 1 작게, 2 보통, 3 크게. 예전에 켜 둔 사람은 보통으로 이어진다 */
  const sndNow = () => (crowd.on ? crowd.level : 0), sndMark = () => { const v = sndNow(); app.querySelectorAll<HTMLElement>('[data-vol]').forEach((b) => { const on = Number(b.dataset.vol) === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); const b = app.querySelector<HTMLElement>('[data-mn="snd"]'); if (b) { b.dataset.lv = String(v); b.title = `관중 소리: ${VOLS[v][0]}`; b.setAttribute('aria-label', b.title); } };
  async function setSnd(v: number) { store('tl-vol', String(v)); const ok = crowd.setLevel(v); sndMark(); if (!(await ok) && v) toast('관중 소리를 불러오지 못했습니다.'); sndMark(); }
  function layout() {
    if (stage === 'room' || stage === 'draft') return hall(); const play = stage === 'play', bar = (l: [string, string][]) => l.map(([v, n]) => `<button data-tab="${v}">${n}</button>`).join('');
    app.innerHTML = play ? `<div class="game play${link ? ' duo2' : ''}"><section class="left"><canvas id="cv" aria-label="경기장"></canvas>
      <div class="hud"><nav class="tools"><button data-tab="tac" title="전술판, 역할, 팀 지침, 교체">${ICON.tac}<span>전술</span></button><button data-mn="cmd" title="수비 라인, 압박, 템포 등을 한 단계씩 바꾸기">${ICON.cmd}<span>지시</span>${ICON.dn}</button><button data-mn="ment" title="공격적으로, 수비적으로">${ICON.ment}<span id="mt"></span>${ICON.dn}</button><button data-mn="style" title="여러 지침을 한꺼번에 바꾸기">${ICON.style}<span>전술 스타일</span>${ICON.dn}</button><button data-tab="opp" title="상대 선발, 지금 잘하는 선수, 상대 대응">${ICON.opp}<span>상대</span></button></nav>
      <div class="board2"><span class="ck" id="ck">00:00</span>${crest(TEAMS[0].id, 30)}<b class="tm">${TEAMS[0].short}</b><span class="rc" id="r0"></span><i style="background:${col(0)}"></i><b class="sc" id="s0">0</b><b class="sc" id="s1">0</b><i style="background:${col(1)}"></i><span class="rc" id="r1"></span><b class="tm">${TEAMS[1].short}</b>${crest(TEAMS[1].id, 30)}<span class="chip" id="chip"></span></div>
      <div class="tright"><div class="tools"><button data-tab="rec" title="경기 기록: 비교, 히트맵, 패스맵, 평점" aria-label="경기 기록">${ICON.rec}</button></div><div class="tools"><button data-mn="snd" data-lv="0" title="관중 소리">${ICON.snd}</button><button id="gr" title="설정: 속도, 이름 표시, 소리, 나가기" aria-label="설정" aria-expanded="false">${ICON.gear}</button><button id="go" class="go">킥오프</button></div></div></div><div class="menu" id="mn" hidden></div>
      <div class="gear" id="ge" hidden><div id="di"></div><p class="note mins"></p><label><input type="checkbox" id="nm"> 선수 이름 모두 보기</label><label><input type="checkbox" id="sh"> 수비 대형 보기</label><div class="vols" role="group" aria-label="관중 소리"><span>관중 소리</span>${VOLS.map(([n], i) => `<button data-vol="${i}">${n}</button>`).join('')}</div><label><input type="checkbox" id="rv"> 골이 나오면 다시보기</label><p class="note kbd">단축키: 스페이스 멈춤, - 와 + 속도, 1~4 보기 방식, M 관중 소리 켜고 끄기</p><button id="re">경기 나가기</button></div>
      <div class="gol" id="gol" role="status" hidden></div><div class="swp" id="swp" role="status"></div><div class="wqs" id="wq" hidden></div><div class="btw" id="btw" hidden></div><section class="cen" id="cen" hidden></section><div class="rep" id="rep" hidden></div><div class="hold" id="hd"></div><div class="cap" id="cap" aria-live="polite"><p></p><div id="tip" role="status" hidden></div><canvas id="tl" aria-label="경기 흐름"></canvas><div id="di2"></div></div></section>
      <section class="squad" id="sb"></section><aside class="side"><nav class="tabs">${bar([['tac', '전술판'], ['ins', '전술 지침'], ['duty', '주장, 키커']])}<button id="upb">경기장</button></nav><div class="body" id="bd"></div></aside><section class="room" id="rm" hidden></section></div>`
    : `<div class="game desk"><header class="top">${crest(TEAMS[me].id, 40)}<div class="tt"><b>${TEAMS[me].name}</b><small>${mg[me].name} 감독</small></div><span class="vs"><small>상대</small>${crest(TEAMS[opp].id, 28)}<b>${TEAMS[opp].name}</b></span><span class="grow"></span><span id="net" class="note"></span><div class="lobby" id="lb"></div><button id="re">나가기</button></header>
    <div class="strip" id="stp"></div><section class="lft">${store('tl-seen') || store('tl-hi') ? '' : `<div class="first" id="hi"><p>${TEAMS[me].draft ? '뽑은 선수에 맞는 대형과 선발을' : '감독 전술과 베스트 11을'} 맞춰 두었습니다. 그대로 시작해도 됩니다.</p><button id="hx">알겠습니다</button></div>`}<div class="pboard" id="pb"></div></section><aside class="side"><nav class="tabs">${bar([['xi', '선수 배치'], ['ins', '전술 지침'], ['opp', '상대 분석'], ['duty', '주장, 키커']])}<button id="bdt">전술판</button></nav><div class="body" id="bd"></div></aside></div>`;
    /* 경기 중에는 실수로 한 판을 잃지 않게 한 번 더 묻는다 */ const re = $('#re'); re.onclick = () => { if (!play || m.over || re.dataset.sure) return quit(); re.dataset.sure = '1'; const was = re.textContent; re.textContent = '경기를 끝내고 나가기'; setTimeout(() => { delete re.dataset.sure; re.textContent = was; }, 3500); }; dials(); logs = []; caps = []; capAt = roar = golEnd = idleAt = 0; idleText = idleKey = ''; partySaid = -1; fin = gapTo = gapAt = 0;
    const bdt = app.querySelector<HTMLButtonElement>('#bdt'); if (bdt) { bdt.onclick = () => $('.lft').scrollIntoView({ behavior: 'smooth' }); /* 좁은 화면에서는 전술판과 탭 내용이 위아래로 이어지므로, 지금 보이는 쪽을 탭에 표시한다 */ const at = () => { if (!bdt.isConnected) return removeEventListener('scroll', at); bdt.parentElement!.classList.toggle('atb', $('.lft').getBoundingClientRect().bottom > innerHeight * 0.45); }; addEventListener('scroll', at, { passive: true }); setTimeout(at, 50); }
    app.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((b) => (b.onclick = () => { const v = b.dataset.tab!; if (play && (v === 'rec' || v === 'opp')) return showCen(cen && (v === 'opp') === (cen === 'opp') ? '' : v === 'opp' ? 'opp' : 'sum'); const nav = !!b.closest('.tabs'); if (play) showCen(''); inRoom = false; if (play && open && !nav && ['tac', 'ins', 'duty', 'sq'].includes(tab)) open = false; else { open = true; tab = v; } if (v !== 'tac' && v !== 'ins') view.selected = null; pop = null; side(); if (!play && innerWidth <= 900) $('.side').scrollIntoView({ behavior: 'smooth' }); /* 좁은 화면에서는 전술판이 선수단 아래에 열리므로 거기로 데려간다 */ if (play && innerWidth <= 900) open ? $('.side').scrollIntoView({ behavior: 'smooth' }) : scrollTo({ top: 0, behavior: 'smooth' }); }));
    const hx = app.querySelector<HTMLButtonElement>('#hx'); if (hx) hx.onclick = () => { store('tl-hi', '1'); $('#hi').remove(); };
    if (!play) return;
    pitch = new Pitch($('#cv')); shown = 0; pitch.top = 52; pitch.bottom = 42; $('#gr').onclick = () => { gear = !gear; $('#ge').hidden = !gear; $('#gr').classList.toggle('on', gear); $('#gr').setAttribute('aria-expanded', String(gear)); }; gear = false;
    ($('#nm') as HTMLInputElement).onchange = (e) => { view.names = (e.target as HTMLInputElement).checked; }; ($('#nm') as HTMLInputElement).checked = view.names; ($('#rv') as HTMLInputElement).checked = autoRep; ($('#rv') as HTMLInputElement).onchange = (e) => { autoRep = (e.target as HTMLInputElement).checked; store('tl-rep', autoRep ? '1' : '0'); };
    const upb = app.querySelector<HTMLElement>('#upb'); if (upb) upb.onclick = () => { open = false; side(); scrollTo({ top: 0, behavior: 'smooth' }); };
    $('#go').onclick = () => { if (fin) return toRoom(); if (m.over) { if (link) link.send({ k: 'again' }); else prep(); return; } if (!link) { cenHeld = false; if (cen) showCen(''); paused = !paused; if (!paused) { inRoom = false; if (tab === 'talk') { tab = 'tac'; open = false; } } side(); return; } if (!room?.pause) link.send({ k: 'pause' }); else if (room.pause.by === me) link.send({ k: 'resume' }); else if (room.pause.by === null) link.send({ k: 'ready', on: !room.seats[me]?.ready }); };
    ($('#sh') as HTMLInputElement).onchange = (e) => { view.shape = (e.target as HTMLInputElement).checked; }; ($('#sh') as HTMLInputElement).checked = view.shape;
    const shutGear = (e: Event) => { if (gear && !(e.target as Element).closest('#ge,#gr')) { const gr = app.querySelector<HTMLElement>('#gr'); if (gr) gr.click(); else gear = false; } };
    app.onclick = shutGear; // 키보드로 눌렀을 때
    app.onpointerdown = (e) => { shutGear(e); if (menu && !(e.target as Element).closest('#mn,[data-mn],#cv')) { menu = ''; drawMenu(); } };
    menu = ''; drawMenu(); app.querySelectorAll<HTMLElement>('[data-mn]').forEach((b) => (b.onclick = () => { menu = menu === b.dataset.mn ? '' : (b.dataset.mn as typeof menu); drawMenu(); }));
    const fitSq = () => { const box = app.querySelector<HTMLElement>('#sb'); if (!box) return ro.disconnect(); box.classList.toggle('low', innerWidth > 900 && box.offsetWidth >= 1400); box.classList.toggle('mini', box.offsetWidth < 1650); box.classList.toggle('tiny', innerWidth > 900 && box.offsetWidth < 1000); const h = innerWidth > 900 ? box.offsetHeight + 12 : 0; pitch.bottom = 50 + h; pitch.top = app.querySelector<HTMLElement>('.hud')!.offsetHeight + 14; app.querySelector<HTMLElement>('.game')?.style.setProperty('--sq', `${h}px`); }; const ro = new ResizeObserver(fitSq); ro.observe($('#sb'));
    { app.querySelectorAll<HTMLElement>('[data-vol]').forEach((b) => (b.onclick = () => void setSnd(Number(b.dataset.vol)))); const v = Number(store('tl-vol') || (store('tl-snd') === '1' ? 2 : 0)) || 0; if (v && !crowd.on) void setSnd(Math.min(3, v)); sndMark(); }
    $('#cv').onclick = (e) => { if (fin) return toRoom(); if (menu) { menu = ''; drawMenu(); return; } const q = $('#cv').getBoundingClientRect(), p = pitch.pick(m, (e as MouseEvent).clientX - q.left, (e as MouseEvent).clientY - q.top), same = !!p && open && tab === 'sq' && view.selected === p.d.id; if (p) { view.selected = p.d.id; tab = 'sq'; open = !same; if (same) view.selected = null; side(); } else if (open) { open = false; view.selected = null; side(); } };
  }

  // ── 단계 ──
  /** 경기 중 교체는 그 경기로 끝난다. 다시 할 때는 들어온 선수 자리에 나간 선수를 되돌린다 */
  let began: number[] = [];
  const unsub = () => {
    const now = mine.ps.map((p) => p.d.id), out = began.filter((id) => !now.includes(id)), pos = (id: number) => mine.data.players.find((d) => d.id === id)?.sub;
    return now.map((id, i) => { if (!began.length || began.includes(id)) return id; const k = Math.max(0, out.includes(began[i]) ? out.indexOf(began[i]) : out.findIndex((o) => pos(o) === pos(id))); return out.splice(k, 1)[0] ?? id; });
  };
  function prep() {
    const plans: (Plan | null)[] = [null, null]; if (mine) plans[me] = planOf(mine); if (stage === 'play' && plans[me]) plans[me]!.xi = unsub(); if (stage === 'play') stage = link ? 'room' : 'prep'; tab = 'xi'; paused = true; view.selected = null; pend = null; queue = []; tick = clock = horizon = 0;
    m = build(room?.seed ?? ((Math.random() * 2 ** 31) | 0 || 1), plans); mine = m.sides[me]; layout(); if (stage === 'prep') { side(); mark1(); } lobby();
    if (import.meta.env.DEV) Object.assign(window, { match: m, crowd, pitch, ff: (t: number) => { while (m.t < t && !m.over) advance(); clock = tick; } });
  }
  function kick(seed: number, plans: (Plan | null | undefined)[]) {
    m = build(seed, plans); if (!PUBLIC) for (const S of m.sides) for (const d of [...S.ps.map((p) => p.d), ...S.bench]) if (d.img && !shots.has(d.id)) { const q = new Image(); q.referrerPolicy = 'no-referrer'; q.src = d.img; shots.set(d.id, q); } // 팝업에 사진이 늦게 뜨지 않게 미리 받아 둔다
    mine = m.sides[me]; began = mine.ps.map((p) => p.d.id); mem = { mode: 'normal' }; stage = 'play'; inv?.close(); document.querySelector('.toast')?.remove(); tab = 'tac'; view.selected = null; tick = clock = horizon = 0; queue = []; pend = null; split = false; mom = []; track = new Track(); cen = ''; cenHeld = false; heatOf = { t: me, id: 0 }; reel = []; reelOwn = []; clips = []; rep = null; shots0 = 0; inRoom = brk = false; coach = new Coach(me); tip = held = null; prev = cur = snap(m); paused = !link; asked = { to: 0, at: 0 }; if (!link || room?.pause?.by === null) { inRoom = true; tab = 'talk'; } open = false; asking = 0; layout(); rescout(); side(); scrollTo(0, 0);
    if (import.meta.env.DEV) Object.assign(window, { match: m, crowd, pitch, ff: (t: number) => { while (m.t < t && !m.over) advance(); clock = tick; } });
  }
  /** 휴대폰의 뒤로 가기로 사이트를 통째로 나가지 않게 한다. 준비 화면에서는 첫 화면으로 돌아가고, 경기 중에는 한 번 더 묻는다 */
  let backAt = -1e9; const mark1 = () => { if (!link && history.state !== 'in') history.pushState('in', ''); };
  const onBack = () => { if (!alive) return removeEventListener('popstate', onBack); if (link) return; const dlg = document.querySelector<HTMLDialogElement>('dialog[open]'); if (dlg) { dlg.close(); return mark1(); } if (stage !== 'play' || m.over || performance.now() - backAt < 4000) return quit(); backAt = performance.now(); mark1(); toast('경기 중입니다. 나가려면 뒤로 가기를 한 번 더 누르세요.'); };
  /** 실수로 새로고침하거나 창을 닫아 혼자 하던 경기를 잃지 않게 브라우저가 한 번 더 묻는다 */
  const onLeave = (e: Event) => { if (!alive) return removeEventListener('beforeunload', onLeave); if (!link && stage === 'play' && !m.over) e.preventDefault(); };
  addEventListener('popstate', onBack); addEventListener('beforeunload', onLeave);
  const quit = () => { alive = false; document.querySelector('.toast')?.remove(); dview?.close(); inv?.close(); crowd.stop(); link?.close(); history.replaceState(null, '', location.pathname); start(); };
  /** 대기실과 전술 화면을 오간다. 상대 화면에도 어디 있는지 보인다 */
  const go = (to: 'room' | 'prep') => { stage = to; view.selected = null; pop = null; tab = 'xi'; layout(); if (to === 'prep') side(); lobby(); scrollTo(0, 0); link?.send({ k: 'at', tac: to === 'prep' }); };
  const ready = (v: boolean) => { mineOff = !v; link!.send({ k: 'ready', on: v, plan: planOf(mine) }); };
  let mineOff = false, toastEnd = 0;
  /** 상대가 들어오거나 준비하면 어느 화면에 있든 알린다 */
  function toast(text: string, loud = false) {
    document.querySelector('.toast')?.remove(); const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = text; document.body.append(el); if (el.showPopover) { el.popover = 'manual'; el.showPopover(); } // 초대 창보다 위에 뜬다
    clearTimeout(toastEnd); toastEnd = window.setTimeout(() => el.remove(), 5000);
    if (loud) crowd.ding(); if (document.hidden) { document.title = text; addEventListener('visibilitychange', () => { document.title = TITLE; }, { once: true }); }
  }
  function news(was: State | null, q: State) {
    if (!was || q.phase !== 'lobby') return; const a = was.seats[1 - was.you], b = q.seats[1 - q.you], n = b?.name; if (b?.on && !a?.on) toast(`${n} 님이 들어왔습니다`, true); else if (a?.on && !b?.on) toast(`${a.name} 님이 나갔습니다`); else if (b?.ready && !a?.ready) toast(`${n} 님이 준비를 마쳤습니다`, true);
    else if (was.teams[1 - was.you] !== q.teams[1 - q.you]) toast(`${n} 님이 ${q.draft ? '유니폼을' : '팀을'} 바꿨습니다: ${clubOf(q.teams[1 - q.you]).name}`); else if (was.seats[was.you]?.ready && !q.seats[q.you]?.ready && !mineOff) toast('경기 설정이나 팀이 바뀌어 준비가 풀렸습니다'); mineOff = false;
  }
  const status = (s: Seat | null | undefined) => (!s ? ['none', '아직 안 들어옴'] : !s.on ? ['none', '나감'] : s.ready ? ['ok', '준비 완료'] : s.tac ? ['busy', '전술 짜는 중'] : ['in', '대기실에 있음']);
  /** 친구 대결 대기실: 초대 주소, 누가 들어와 있는지, 팀과 경기 설정, 준비 */
  function hall() {
    app.innerHTML = `<div class="hall"><header class="bar">${mark(34)}<div class="score">친구 대결 대기실</div><span class="grow"></span><span id="net" class="note"></span><button id="re">나가기</button></header><main><section class="inv" id="iv"></section><section class="hset dmode" id="dm"></section><section class="duo" id="du"></section><section class="hset"><h2>속도와 보기 방식</h2><div id="di"></div><p class="note" id="dn"></p></section></main><footer><p id="wt"></p><button id="ht">전술 짜기</button><button id="rd" class="on"></button></footer></div>`;
    $('#re').onclick = quit; $('#ht').onclick = () => go('prep'); dials();
  }
  const copyLink = async (b?: HTMLElement) => { try { await navigator.clipboard.writeText(location.href); if (b) { b.textContent = '복사했습니다'; setTimeout(() => (b.textContent = '링크 복사'), 2500); } toast('링크를 복사했습니다. 친구에게 붙여넣어 보내세요.'); } catch { const i = document.querySelector<HTMLInputElement>('#lk'); if (i) { i.focus(); i.select(); toast('주소를 길게 누르거나 Ctrl+C로 복사하세요.'); } } };
  let inv: HTMLDialogElement | null = null;
  /** 화면 가운데 뜨는 초대 창: 링크, 복사, 공유, 친구가 들어왔는지 */
  function invite() {
    if (inv) return; const d = (inv = document.createElement('dialog')); d.className = 'invd';
    d.innerHTML = `<button class="x" aria-label="닫기">닫기</button><h2>친구 초대</h2><p>이 링크를 친구에게 보내세요. 누르면 바로 이 방으로 들어옵니다.</p><input id="lk" readonly aria-label="초대 링크" value="${esc(location.href)}"><div class="two"><button id="cp" class="on">링크 복사</button><button id="shr">공유하기</button></div>${/^(localhost|127\.|\[::1)/.test(location.hostname) ? '<p class="warn">지금은 이 컴퓨터에서만 열리는 주소입니다.</p>' : ''}<div class="who2" role="status"></div><button id="ivx"></button>`;
    document.body.append(d); d.onclose = () => { d.remove(); inv = null; }; d.onclick = (e) => { if (e.target === d) d.close(); }; const q = <T extends HTMLElement>(k: string) => d.querySelector<T>(k)!;
    q('.x').onclick = q('#ivx').onclick = () => d.close(); q('#cp').onclick = () => copyLink(q('#cp')); q<HTMLInputElement>('#lk').onclick = () => q<HTMLInputElement>('#lk').select();
    q('#shr').onclick = () => { if ('share' in navigator) void navigator.share({ title: 'GAMEPLAN', text: `${TEAMS[0].name} 대 ${TEAMS[1].name}, 축구 한 판 하자. 링크를 누르면 바로 대기실로 들어올 수 있어.`, url: location.href }).catch((e: Error) => { if (e.name !== 'AbortError') void copyLink(); }); else void copyLink(); };
    drawInvite(); d.showModal(); q('#cp').focus();
  }
  function drawInvite() {
    if (!inv) return; const b = room?.seats[opp], here = !!b?.on, h = here ? `<i class="dot"></i><b>${esc(b!.name)} 님이 들어왔습니다</b><span>${TEAMS[opp].name}</span>` : `<i class="dot off"></i><b>${b ? `${esc(b.name)} 님이 나갔습니다` : '아직 아무도 안 들어왔습니다'}</b><span>들어오면 여기에 바로 뜹니다</span>`, w = inv.querySelector<HTMLElement>('.who2')!;
    if (w.dataset.h !== h) { w.dataset.h = h; w.innerHTML = h; w.classList.toggle('in', here); } const go = inv.querySelector('#ivx')!; go.textContent = here ? '대기실로 가기' : '기다리면서 대기실 보기'; go.classList.toggle('on', here); inv.querySelector('#cp')!.classList.toggle('on', !here); /* 노란 단추는 지금 할 일 하나에만 */
  }
  function drawHall() {
    const b = room?.seats[opp], a = room?.seats[me], here = !!b?.on, put = (q: string, html: string) => { const el = $(q); if (el.dataset.h === html) return false; el.dataset.h = html; el.innerHTML = html; return true; };
    if (put('#iv', here ? `<i class="dot"></i><div><h2>${esc(b!.name)} 님${hostMe() ? '이 들어왔습니다' : '과 같은 방에 있습니다'}</h2><p>${undrafted() ? '둘 다 준비를 누르면 드래프트가 시작됩니다.' : '각자 전술을 짜고, 둘 다 준비 완료를 누르면 라커룸으로 들어갑니다.'}${((l) => (l.length ? ` 지금까지 내 전적은 ${sumUp(l)}입니다.` : ''))(pasts().filter((p) => p.who === b!.name))}</p></div>`
      : `<i class="dot off"></i><div><h2>${b ? `${esc(b.name)} 님이 나갔습니다` : '친구를 기다리는 중입니다'}</h2><p>${b ? '친구는 같은 링크로 다시 들어올 수 있습니다.' : '들어오면 소리와 함께 알려드립니다.' + (undrafted() ? '' : ' 그동안 전술을 짜도 됩니다.')}</p></div><button id="ivo" class="on">초대 링크 보내기</button>`)) { const o = app.querySelector<HTMLButtonElement>('#ivo'); if (o) o.onclick = invite; }
    const seat = (t: 0 | 1) => { const s = room?.seats[t], my = t === me, [k, w] = status(s), tac = mine.tac; return `<div class="st ${k}${my ? ' my' : ''}" style="--t:${col(t)}"><div class="sth"><b>${s ? esc(s.name) : '빈자리'}</b>${my ? '<span class="tag">나</span>' : ''}${room?.host === t && s && s.name !== '방장' ? '<span class="tag">방장</span>' : ''}<em class="${k}">${w}</em></div><div class="stb">${crest(TEAMS[t].id, 64)}<div><small>${t ? '원정' : '홈'}</small><strong>${TEAMS[t].name}</strong><span>${TEAMS[t].draft ? `${clubOf(TEAMS[t].id).name} 유니폼` : undrafted() ? '유니폼으로 입습니다' : `${mg[t].name} 감독의 팀`}</span></div></div>
      ${undrafted() ? (my ? '<button id="tp">유니폼 바꾸기</button>' : '') : my ? `<dl><dt>대형</dt><dd>${tac.base}</dd><dt>소유 시</dt><dd>${tac.in.shape}</dd><dt>미소유 시</dt><dd>${tac.out.shape}</dd><dt>전술</dt><dd>${isBase() ? (TEAMS[me].draft ? '기본 전술' : '감독 기본 전술') : '직접 바꾼 전술'}</dd></dl><button id="tp">${TEAMS[me].draft ? '유니폼' : '내 팀'} 바꾸기</button>` : `<p class="note">${TEAMS[t].draft ? `주요 선수: ${[...TEAMS[t].players].sort((x, y) => y.ca - x.ca).slice(0, 5).map((p) => esc(shortName(p))).join(', ')}` : s ? '서로의 선발과 전술은 경기가 시작될 때까지 보이지 않습니다.' : '들어온 친구가 팀을 직접 바꿀 수 있습니다.'}</p>`}</div>`; };
    if (put('#du', `${seat(0)}<div class="versus"><span>대</span>${hostMe() ? '<button id="fp">홈과 원정 바꾸기</button>' : ''}</div>${seat(1)}`)) { $('#tp').onclick = pickTeam; const fp = app.querySelector<HTMLButtonElement>('#fp'); if (fp) fp.onclick = () => link!.send({ k: 'set', flip: true }); }
    modeBox(put); $('#ht').hidden = undrafted(); $('#dn').textContent = hostMe() ? '정한 값은 두 화면에 똑같이 적용되고, 경기 중에도 바꿀 수 있습니다.' : '방장이 정하면 두 화면에 똑같이 적용됩니다.';
    $('#wt').textContent = !here ? (a?.ready ? '준비를 마쳤습니다. 친구가 들어오기를 기다립니다.' : undrafted() ? '친구가 들어오면 드래프트를 시작할 수 있습니다.' : '친구를 기다리는 동안 전술을 짤 수 있습니다.') : a?.ready ? `${b!.name} 님의 준비를 기다립니다.` : b!.ready ? `${b!.name} 님은 준비를 마쳤습니다.` : '둘 다 준비하면 시작합니다.';
    drawInvite(); $('#rd').textContent = a?.ready ? '준비 취소' : undrafted() ? '드래프트 준비' : '준비 완료'; $('#rd').classList.toggle('on', !a?.ready); $('#rd').onclick = () => ready(!a?.ready);
  }
  /** 드래프트로 하기로 했고 아직 안 뽑았나 */
  const undrafted = () => !!room?.draft && !drafted(room);
  /** 대기실의 경기 방식: 실제 구단으로 붙거나, 선수를 직접 뽑아 붙는다 */
  function modeBox(put: (q: string, html: string) => boolean) {
    const d = room?.draft, h = hostMe(), done = drafted(room), dis = h ? '' : 'disabled title="방장이 정합니다"', opt = (k: string, now: string | number, l: readonly (string | number)[], f: (v: string | number) => string) => `<div class="grp">${l.map((v) => `<button data-dk="${k}" data-dv="${v}" class="${v === now ? 'on' : ''}" ${dis}>${f(v)}</button>`).join('')}</div>`;
    if (!put('#dm', `<h2>경기 방식</h2><div class="grp"><button data-dr="0" class="${d ? '' : 'on'}" ${dis}>구단 대결</button><button data-dr="1" class="${d ? 'on' : ''}" ${dis}>드래프트</button></div>${!d ? '<p class="note">고른 구단의 실제 선수단과 감독 전술로 겨룹니다. 드래프트를 고르면 리그 선수를 직접 뽑아 팀을 만듭니다.</p>' : done ? `<button id="dagain" ${dis}>처음부터 다시 뽑기</button><p class="note">드래프트를 마쳤습니다. 뽑은 ${d.size}명으로 여러 판을 이어서 할 수 있습니다.</p>`
      : `<div class="dopt"><span>뽑을 인원</span>${opt('size', d.size, SIZES, (v) => `${v}명`)}<span>고르는 시간</span>${opt('sec', d.sec, SECS, (v) => `${v}초`)}<span>선수 범위</span>${opt('pool', d.pool, POOLS, (v) => POOL_INFO[v as DraftCfg['pool']].name)}</div><p class="note">스무 명이 든 묶음을 하나씩 받아 동시에 한 명을 뽑고, 남은 묶음은 상대와 바꿉니다. ${d.size}명을 다 뽑으면 그 선수들로 전술을 짜서 붙습니다. ${POOL_INFO[d.pool].desc}.</p>`}`) || !h) return;
    const cfg = (): DraftCfg => ({ size: d?.size ?? 14, sec: d?.sec ?? 30, pool: d?.pool ?? 'mix' }), el = $('#dm');
    el.querySelectorAll<HTMLElement>('[data-dr]').forEach((b) => (b.onclick = () => { if ((b.dataset.dr === '1') !== !!d) link!.send({ k: 'set', draft: b.dataset.dr === '1' ? cfg() : null }); }));
    el.querySelectorAll<HTMLElement>('[data-dk]').forEach((b) => (b.onclick = () => { const k = b.dataset.dk!, v = b.dataset.dv!; link!.send({ k: 'set', draft: { ...cfg(), [k]: k === 'pool' ? v : Number(v) } as DraftCfg }); })); const g = el.querySelector<HTMLElement>('#dagain'); if (g) g.onclick = () => link!.send({ k: 'set', draft: cfg() });
  }
  let dview: DraftView | null = null;
  function drawDraft() {
    if (!room) return; if (!dview) { inv?.close(); document.querySelector('.toast')?.remove(); app.innerHTML = ''; scrollTo(0, 0); dview = new DraftView(app, ALL, { img, star, crest, esc, chip: (p) => `<i class="ps" style="background:${tone(CODE[p.sub] ?? 'CM')}">${CODE[p.sub] ?? 'CM'}</i>`, send: (id, r) => link!.send({ k: 'pick', id, r }), quit, mark: mark(34) }); } dview.update(room);
  }
  function pickTeam() {
    const d = document.createElement('dialog'); d.className = 'clubdlg'; d.innerHTML = `<h2>${room?.draft ? '입을 유니폼' : '맡을 팀'}</h2><p class="note">상대가 고른 ${clubOf(TEAMS[opp].id).name} 말고 다른 팀을 고르세요.${room?.draft ? '' : ' 바꾸면 선발과 전술이 그 팀 감독의 것으로 바뀝니다.'}</p>${clubGrid([TEAMS[me].id])}<button id="dx">닫기</button>`; app.append(d); d.onclose = () => d.remove(); d.showModal();
    d.querySelector<HTMLButtonElement>('#dx')!.onclick = () => d.close(); d.querySelectorAll<HTMLButtonElement>('[data-cl]').forEach((b) => { b.disabled = b.dataset.cl === TEAMS[opp].id; b.onclick = () => { if (b.dataset.cl !== TEAMS[me].id) link!.send({ k: 'team', id: b.dataset.cl! }); d.close(); }; });
  }
  function lobby() {
    if (stage === 'room') return drawHall(); if (stage !== 'prep') return; const lb = $('#lb'), a = room?.seats[me], b = room?.seats[opp], [k, w] = status(b);
    lb.innerHTML = link ? `<button id="bk">대기실로</button><span class="seat"><b>${b ? esc(b.name) : '친구'}</b><em class="${k}">${w}</em></span>${b?.on ? '' : '<button id="ivo">초대 링크</button>'}<button id="rd" class="on">${a?.ready ? '준비 취소' : '준비 완료'}</button>` : '<button id="rd" class="on">경기 시작</button>';
    $('#rd').onclick = () => { if (!link) { const p: (Plan | null)[] = [null, null]; p[me] = planOf(mine); return kick(m.salt | 0, p); } const v = !a?.ready; ready(v); if (v) go('room'); };
    drawInvite(); const io = lb.querySelector<HTMLButtonElement>('#ivo'); if (io) io.onclick = invite; const bk = lb.querySelector<HTMLButtonElement>('#bk'); if (bk) bk.onclick = () => go('room');
  }
  /** 준비를 마친 뒤 고치면 준비가 풀린다 */
  const touched = () => { if (link && room?.seats[me]?.ready) { mineOff = true; link.send({ k: 'ready', on: false }); } };

  // ── 지시 ──
  function apply(t: 0 | 1, c: Cmd) {
    const s = m.sides[t], ids = (x: Side) => new Set(x.data.players.map((p) => p.id)); let ok = true;
    if (c.k === 'tac') m.setTactic(t, clean(c.tac, ids(s), ids(m.sides[1 - t])), m.t > 1 && c.note ? String(c.note).slice(0, 60) : undefined);
    else if (c.k === 'swap') ok = m.swap(t, c.a, c.b); else if (c.k === 'sub') { ok = c.i ? m.sub(t, c.o, c.i) : m.cancel(t, c.o); if (ok && t === me) { if (view.selected === c.o) view.selected = s.ps.some((p) => p.d.id === c.i) ? c.i : null; if (!view.selected && tab === 'sq') tab = 'tac'; const w = s.wait.find((q) => q.i === c.i), q = w && s.bench.find((d) => d.id === w.i); if (q) toast(`${shortName(q)} 교체 대기. 경기가 멈추면 들어갑니다.`); else if (!c.i) toast('교체를 취소했습니다.'); } }
    else if (c.k === 'talk') { if (Object.hasOwn(TONES, c.tone)) m.talk(t, c.tone, Math.min(SPECIAL + 2, Math.abs(Math.floor(Number(c.v))) || 0)); } else if (c.k === 'one' && Object.hasOwn(ONES, c.kind)) m.talkOne(t, c.id, c.kind);
    if (c.k === 'sub' && paused && !link) prev = cur = snap(m); rescout(); if (t === me) { if (c.k === 'tac') pend = null; if (c.k === 'talk' || c.k === 'one') side(); else if (ok) applied(); }
  }
  const act = (c: Cmd) => { if (link && stage === 'play') link.send({ k: 'cmd', c }); else if (!link) apply(me, c); };
  const ai = (q: { mode: string }) => (x: Match, k: number) => { if (k % 300 === 0) manage(x, opp, mg[opp], q); else if (x.dead && x.dead.wait < 3.4 && x.sides[opp].ps.some((p) => p.down && !p.off)) relieve(x, opp); if (!x.over && (x.half === 2 || x.t < 3)) x.aiTalk(opp); };
  function rescout() { if (stage === 'play' && mode !== 'full' && !m.over && hostMe()) scout.reset(m, tick, MODES[mode].need, link ? null : ai({ ...mem })); asked = { to: 0, at: 0 }; }
  if (link) {
    link.status = (v) => { on = v; };
    link.on = (q) => {
      if (!alive) return;
      if (q.k === 'f') { horizon = q.to; heard = performance.now(); if (q.c.length) queue.push(q); if (stage === 'play' && heard - last > 400) step(heard); }
      else if (q.k === 'split') split = true;
      else if (q.k === 'err') { closed = q.text; toast(q.text, true); }
      else if (q.k === 'state') {
        const was = room, squadOf = (x: State | null) => (drafted(x) ? String(x!.draft!.seed) : ''), redraw = squadOf(was) !== squadOf(q), moved = redraw || q.you !== me || q.teams.some((id, i) => id !== TEAMS[i].id); news(was, q); room = q; mode = q.mode; speed = q.speed; const rest = q.phase === 'play' && q.to > 0 && q.pause?.by === null; if (rest) brk = true; pauseEnd = q.pause ? performance.now() + q.pause.left * 1000 : 0; asked = { to: 0, at: 0 };
        if (moved) { if (redraw || (!drafted(q) && q.teams[q.you] !== TEAMS[me].id)) mine = null as unknown as Side; ({ teams: TEAMS, mg } = crew(q.teams, q)); me = q.you; opp = (1 - me) as 0 | 1; view.me = me; }
        if (q.phase === 'draft') { stage = 'draft'; return drawDraft(); }
        if (dview) { dview.close(); dview = null; const fin = drafted(q); stage = fin ? 'prep' : 'room'; prep(); if (fin) { link.send({ k: 'at', tac: true }); toast('드래프트가 끝났습니다. 뽑은 선수로 전술을 짜세요.', true); } return; }
        if (q.phase === 'play' && q.log && q.plans) { kick(q.seed, q.plans); queue = [...q.log]; while (tick < q.to) advance(); horizon = q.to; clock = tick; heard = performance.now(); brk = rest; prev = cur = snap(m); side(); }
        else if (q.phase === 'lobby' && (stage === 'play' || moved || was?.seed !== q.seed)) prep();
        else { dials(); if (stage !== 'play') lobby(); else { if (was?.mode !== mode) rescout(); if (was?.phase !== q.phase) locker(); } }
      }
    };
  }

  // ── 전술 변경 ──
  let dragging = false;
  const applied = () => { if (m.t <= 1) mine.segs = [mine.seg]; view.aim = 5; side(); };
  const change = (f: (t: Tactic) => void, note: string) => { const t = copy(pend ?? mine.tac); f(t); if (stage === 'prep') { m.setTactic(me, t); touched(); return applied(); } if (link) pend = t; act({ k: 'tac', tac: t, note }); };
  const CELL: Record<Role, string> = { GK: '골키퍼', LB: '왼쪽 풀백', RB: '오른쪽 풀백', CB: '센터백', DM: '수비형 미드필더', CM: '중앙 미드필더', AM: '공격형 미드필더', LW: '왼쪽 윙어', RW: '오른쪽 윙어', ST: '스트라이커' };
  const swapTwo = (a: number, b: number) => { if (stage === 'prep') { if (m.swap(me, a, b)) { m.events = []; touched(); applied(); } } else act({ k: 'swap', a, b }); };
  /** 준비 화면에서 선발 11명을 한 번에 바꾼다. 전술은 그대로 둔다 */
  const lineup = (kind: string) => { const base = mine.tac.base, l = (kind === 'now' && recent(me, base)) || bestEleven(TEAMS[me].players, base), plans: (Plan | null)[] = [null, null]; plans[me] = { xi: l.map((p) => p.id), tac: copy(mine.tac) }; m = build(m.salt | 0, plans); mine = m.sides[me]; view.selected = null; touched(); applied(); };
  /** 준비 중에는 선발 교체, 경기 중에는 선수 교체 */
  const bring = (out: number, inn: number) => { if (stage === 'prep') { if (mine.pick(out, inn)) { view.selected = inn; m.refit(); touched(); applied(); } } else if (mine.ps.some((p) => p.d.id === out && !p.off) && (mine.ps[0].d.id === out) !== (mine.bench.find((d) => d.id === inn)?.sub === 'Goalkeeper')) { toast('골키퍼는 골키퍼끼리만 바꿀 수 있습니다.'); side(); } else act({ k: 'sub', o: out, i: inn }); };
  /** 지시해 두고 경기가 멈추기를 기다리는 교체 */
  const waits = () => mine.wait.flatMap((q) => { const o = mine.ps.find((p) => p.d.id === q.o)?.d, i = mine.bench.find((d) => d.id === q.i); return o && i ? [{ o, i }] : []; });
  const waitHTML = () => waits().map(({ o, i }) => `<div class="wq"><span class="ot">${o.no || ''} ${esc(shortName(o))}</span>${ICON.swap}<span class="nn">${i.no || ''} ${esc(shortName(i))}</span><button data-wx="${o.id}" aria-label="${esc(shortName(i))} 교체 취소">취소</button></div>`).join('');
  const bindWait = (root: HTMLElement) => root.querySelectorAll<HTMLElement>('[data-wx]').forEach((b) => (b.onclick = () => act({ k: 'sub', o: Number(b.dataset.wx), i: 0 })));
  const rest = () => TEAMS[me].players.filter((d) => !mine.ps.some((p) => p.d.id === d.id));
  /** 공이 가운데 있을 때의 틀 (엔진과 같은 식): 뒷선, 앞선, 좌우 반폭 */
  // 엔진이 자리를 잡는 식을 그대로 쓴다. 미소유 대형은 실제로는 훨씬 촘촘해서, 이름이 겹치지 않게 간격만 벌려 그린다
  const ballX = () => (zone === 'own' ? 25 : zone === 'mid' ? 52.5 : 80), mid = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const frameOf = (t: Tactic, ph: 'in' | 'out') => {
    const mu = bend(t.mentality), bx = ballX(); if (ph === 'in') return [mid(bx - 23, 11, 54 + (t.out.line - 3) * 2), mid(bx + 25 + t.in.direct * 2.5 + mu * 2.5, 45, 97), 33 * (0.56 + t.in.width * 0.088)];
    const l = mid(bx - 15 - (3 - t.out.line) * 1.5 + (t.mentality - 3) * 0.8, 13, lineAt(t.out.line) + (t.out.trap ? 2.5 : 0)); return [l, zone === 'opp' ? Math.max(l + 28, Math.min(bx + 4, 16 + t.out.pressLine * 15.5)) : l + 30 + t.out.pressLine * 2.5, 28 + t.out.width * 2];
  };
  /** 역할과 개인 지침, 짧은 패스 지침이 자리를 얼마나 옮기나. 선수 특성은 경기 중의 버릇이라 전술판에는 넣지 않는다. bare는 역할이 옮기는 것까지 빼고 볼 선수 */
  const preview = (t: Tactic, ph: 'in' | 'out', bare = -1) => { const [ln, top, hw] = frameOf(t, ph), sl = slotsOf(t, ph), bx = ballX(); return mine.ps.slice(1).map((p, i) => {
    const [, d, sy] = sl[i], fx = (h: 'in' | 'out') => roleIn(t, h, i + 1, p.d.id)[1].fx, q = effOf(t.players[p.d.id], 'CM', 'CM', {}, fx('in'), fx('out')), e = i === bare ? { ...q, fw: 0, come: 0, wd: 0, drop: 0, side: 0 } : q; let x = ln + d * (top - ln), y = H / 2 + sy * hw;
    if (ph === 'in') { x += e.fw * 9 - e.come * 8 + (d > 0.3 ? bend(t.mentality) * 1.6 : 0); y += e.wd * (e.wd > 0 ? 9 : 11) * (Math.abs(sy) < 0.1 ? 0 : Math.sign(sy)); const dx = bx - x, dy = H / 2 - y; if (Math.hypot(dx, dy) < 32 && d < 0.9) { const k = (6 - t.in.direct) * 0.035; x += dx * k; y += dy * k; } }
    else { x -= e.drop * 8 * (d > 0.2 ? 1 : 0.3); if (e.side) y += (H / 2 - y) * 0.33 * Math.abs(e.side); }
    return [mid(x, 3, 102), mid(y, 3, 65)]; }); };
  // ── 전술판: 위로 공격하는 세로 판. 실제 좌표(m)를 판 좌표로 옮긴다
  type Pane = 'mix' | 'in' | 'out';
  const BW = 100, BH = 118, toBoard = (x: number, y: number) => [(y / H) * BW, ((105 - x) / 105) * BH];
  const keeperX = (t: Tactic, ph: 'in' | 'out') => { const bx = ballX(), e = mine.ps[0].e; return ph === 'in' ? mid(bx - 38 + e.fw * 7, 5, 24 + e.fw * 6) : mid(3 + (bx - 45) * 0.13 - e.drop * mid((bx - 25) * 0.12, 0, 5), 3, 4 + t.out.line * 2.2 + Math.max(0, -e.drop) * 4); };
  /** 열한 명의 카드 자리. 혼합은 소유 시와 미소유 시의 가운데다. 카드가 겹치면 조금씩 벌린다 */
  let pin = { ph: 'in', id: 0 }; // 방금 놓은 카드. 놓은 곳에 그대로 두고 옆 카드가 비켜선다
  const where = (v: Pane): number[][] => { const held = v === pin.ph ? mine.ps.findIndex((p) => p.d.id === pin.id) : -1;
    const t = mine.tac, get = (ph: 'in' | 'out') => [[keeperX(t, ph), H / 2], ...preview(t, ph)], a = get(v === 'out' ? 'out' : 'in'), b = v === 'mix' ? get('out') : a, CW = 18.4, CH = 16.8;
    const q = a.map((c, i) => { const [x, y] = toBoard((c[0] + b[i][0]) / 2, (c[1] + b[i][1]) / 2); return [mid(x, 9, BW - 9), mid(y, 9.2, BH - 9.2)]; }); q[0][1] = Math.max(q[0][1], BH - 18);
    for (let n = 0; n < 60; n++) for (let i = 1; i < 11; i++) for (let j = 0; j < i; j++) {
      if (mine.ps[i].off || mine.ps[j].off) continue; const dx = q[i][0] - q[j][0], dy = q[i][1] - q[j][1], ox = CW - Math.abs(dx), oy = CH - Math.abs(dy); if (ox <= 0 || oy <= 0) continue; // 덜 겹친 쪽으로 민다
      const mi = i !== held, mj = j > 0 && j !== held, k = mi && mj ? 0.3 : 0.6; if (ox / CW < oy / CH) { const g = Math.sign(dx || (i % 2 ? 1 : -1)) * ox * k; if (mi) q[i][0] += g; if (mj) q[j][0] -= g; } else { const g = Math.sign(dy || (i % 2 ? 1 : -1)) * oy * k; if (mi) q[i][1] += g; if (mj) q[j][1] -= g; }
      for (const z of [i, j]) { q[z][0] = mid(q[z][0], 9, BW - 9); q[z][1] = mid(q[z][1], 9.2, BH - 9.2); }
    } return q; };
  /** 자리가 바뀌면 옛 자리에서 새 자리로 미끄러지고, 옛 자리는 잠깐 흐리게 남는다 */
  const trail: Record<string, { at: number; pts: number[][] }> = {}; let quiet = false;
  const panes = () => [...app.querySelectorAll<SVGSVGElement>('.tb')];
  const spots = () => new Map(panes().map((tb) => [tb.dataset.v!, { k: tb.dataset.k, o: new Map([...tb.querySelectorAll<SVGElement>('.pl')].map((g) => { const q = new DOMMatrix(getComputedStyle(g).transform); return [g.dataset.id!, [q.e, q.f]]; })) }]));
  function glide(before: ReturnType<typeof spots>) {
    const now = performance.now(); for (const tb of panes()) {
      const v = tb.dataset.v!, w = before.get(v), pts: number[][] = [], tr = (trail[v] ??= { at: -9e9, pts: [] }); if (!w) { tr.pts = []; continue; }
      tb.querySelectorAll<SVGElement>('.pl').forEach((g) => { const a = w.o.get(g.dataset.id!); if (!a || (!a[0] && !a[1])) return; const to = g.style.transform, q = to.match(/-?[\d.]+/g)!.map(Number), n = Math.hypot(q[0] - a[0], q[1] - a[1]); if (n < 0.2) return; if (n > 1.5) pts.push(a); g.style.transition = 'none'; g.style.transform = `translate(${a[0]}px,${a[1]}px)`; g.getBoundingClientRect(); g.style.transition = ''; g.style.transform = to; });
      if (w.k !== tb.dataset.k || quiet) tr.pts = []; else if (pts.length) { tr.at = now; tr.pts = pts; }
      if (now - tr.at < 2600 && tr.pts.length) { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'was'); g.style.animationDelay = `${tr.at - now}ms`; g.innerHTML = tr.pts.map(([x, y]) => `<rect x="${(x - 8.5).toFixed(1)}" y="${(y - 1.1).toFixed(1)}" width="17" height="9.1" rx="1.1"/>`).join(''); tb.insertBefore(g, tb.querySelector('.pl')); }
    } quiet = false;
  }
  const TONE: [RegExp, string][] = [[/GK/, '#55597a'], [/B$/, '#1b7b74'], [/DM/, '#2b7d43'], [/CM/, '#25549f'], [/AM|W$/, '#6b3292'], [/ST/, '#a02361']], tone = (r: string) => TONE.find(([q]) => q.test(r))![1];
  const slotAt = (p: P, ph: 'in' | 'out'): Role => { const i = mine.ps.indexOf(p); return i ? slotsOf(mine.tac, ph)[i - 1][0] : 'GK'; };
  /** 유니폼, 역할, 별, 이름이 붙은 선수 카드 */
  const tally = (p: P) => ([['g', p.goals, -8.6, -4.9], ['a', p.assists, 4.8, p === dutyOf(mine, 'cap') ? -8.8 : -4.9]] as const).map(([k, n, x, y]) => (n ? `<g><title>${MARK[k][0]} ${n}</title><svg x="${x}" y="${y}" width="3.8" height="3.8" viewBox="0 0 20 20">${MARK[k][1]}</svg>${n > 1 ? `<text class="cnt" x="${k === 'g' ? x - 0.3 : x + 4}" y="${y + 2.9}" text-anchor="${k === 'g' ? 'end' : 'start'}">${n}</text>` : ''}</g>` : '')).join('');
  /** 판을 다시 그리지 않고 골과 도움 표시만 고친다 */
  const retally = () => app.querySelectorAll<SVGElement>('.tb .pl').forEach((g) => { const p = mine.ps.find((q) => q.d.id === Number(g.dataset.id)), el = g.querySelector('.tly'); if (p && el) el.innerHTML = tally(p); });
  const card = (p: P, [x, y]: number[], v: Pane) => {
    const phs: ('in' | 'out')[] = v === 'mix' ? ['in', 'out'] : [v], w = 17 / phs.length, n = Math.max(1, Math.min(10, Math.round((p.d.ca - 70) / 11)));
    const nm = shortName(p.d), len = [...nm].length;
    return `<g class="pl${view.selected === p.d.id ? ' sel' : ''}" data-id="${p.d.id}" style="transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)">${sleeve(p, me).replace('class="kit"', 'class="bk" x="-4.6" y="-8.4" width="9.2" height="8.05"')}<rect class="psh" x="-8.5" y="-.6" width="17" height="9.1" rx="1.1"/><rect class="pcd" x="-8.5" y="-1.1" width="17" height="9.1" rx="1.1"/><g clip-path="url(#cc)">${phs.map((ph, i) => { const slot = slotAt(p, ph), [k, d] = roleIn(mine.tac, ph, mine.ps.indexOf(p), p.d.id); return `<g data-r="${ph}"><title>${ph === 'in' ? '공 소유 시' : '공 미소유 시'}: ${d.name}</title><rect x="${-8.5 + i * w}" y="-1.1" width="${w}" height="3.1" fill="${tone(slot)}"/><text class="rc" x="${-8.5 + (i + 0.5) * w}" y="1.4">${codeOf(ph, k, slot)}</text></g>`; }).join('')}${phs.length > 1 ? '<path class="dv" d="M0-1.100V2"/>' : ''}</g><text class="nm" y="4.800"${len > 6 ? ` style="font-size:${(2.85 * 6 / len).toFixed(2)}px"` : ''}>${esc(nm)}</text><g class="ss" transform="translate(-4.950 5.450) scale(.165)"><path class="e" d="${starPath(10)}"/><path d="${starPath(n)}"/></g><rect class="prm" x="-8.5" y="-1.100" width="17" height="9.100" rx="1.100"/>${p === dutyOf(mine, 'cap') ? '<g class="arm"><title>주장</title><rect x="4.800" y="-4.900" width="3.100" height="3.100" rx=".6"/><text x="6.350" y="-2.400">C</text></g>' : ''}<g class="tly">${tally(p)}</g></g>`;
  };
  const GR = '<defs><clipPath id="cc"><rect x="-8.5" y="-1.1" width="17" height="9.1" rx="1.1"/></clipPath></defs>';
  const VL = `<g class="vl"><rect x=".2" y=".2" width="99.6" height="117.6"/><path d="M0 59H100M20.300 0V18.500H79.700V0M20.300 118V99.500H79.700V118M36.500 0V6.200H63.500V0M36.500 118V111.800H63.500V118M39.200 18.500A13.400 10.300 0 0 0 60.800 18.500M39.200 99.500A13.400 10.300 0 0 1 60.800 99.500M0 1.700A2.200 1.700 0 0 0 2.200 0M97.800 0A2.200 1.700 0 0 0 100 1.700M0 116.300A2.200 1.700 0 0 1 2.200 118M97.800 118A2.200 1.700 0 0 1 100 116.300"/><ellipse cx="50" cy="59" rx="13.400" ry="10.300"/><g class="sp"><ellipse cx="50" cy="59" rx=".6" ry=".5"/><ellipse cx="50" cy="12.400" rx=".6" ry=".5"/><ellipse cx="50" cy="105.600" rx=".6" ry=".5"/></g></g>`;
  const pane = (v: Pane) => { const at = where(v); return `<div class="bw" data-v="${v}">${look === 'two' ? `<b class="cap2">${v === 'in' ? '공 소유 시' : '공 미소유 시'}</b>` : ''}<svg class="board ${v === 'mix' ? 'look' : 'edit'} tb" data-v="${v}" data-k="${v}${zone}" viewBox="-1 -1 102 120">${GR}${VL}<rect class="zn" x="0" y="${zone === 'own' ? 78.7 : zone === 'mid' ? 39.3 : 0}" width="100" height="39.3"/>${v === 'mix' ? '' : cells(v)}${mine.ps.map((p, i) => (p.off ? '' : card(p, at[i], v))).join('')}</svg></div>`; };
  const lines = `<g fill="none" stroke="#e8eddc" stroke-opacity=".6" stroke-width=".4"><rect x=".3" y=".3" width="104.4" height="67.4"/><path d="M52.5 0V68M0 13.8H16.5V54.2H0M105 13.8H88.5V54.2H105"/><circle cx="52.5" cy="34" r="9.15"/></g>`;
  const dot = (p: P, x: number, y: number) => `<g class="pl" data-id="${p.d.id}" style="transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)"><circle r="3.2" fill="${p === mine.ps[0] ? '#e2b33c' : col(me)}" stroke="#ffffffb0" stroke-width=".35"/><text y="1.35" class="no">${p.d.no || ''}</text><text y="6.3" class="nm">${esc(shortName(p.d))}</text></g>`;
  const shapeSel = (path: string, now: Shape) => `<select data-shape="${path}" aria-label="대형">${Object.keys(SHAPES).map((s) => `<option ${s === now ? 'selected' : ''}>${s}</option>`).join('')}</select>`;
  /** 지금 역할을 적은 버튼. 누르면 역할 창이 열린다. 기본 선택 상자에는 별을 반 개만 그릴 수 없어 창을 직접 만든다 */
  const roleBtn = (p: P, ph: 'in' | 'out', slot: Role, chip = false) => { const n = roleIn(mine.tac, ph, mine.ps.indexOf(p), p.d.id)[1].name; return `<button class="rsel" data-xr="${p.d.id}" data-xp="${ph}" aria-haspopup="dialog" aria-label="${esc(shortName(p.d))}, ${ph === 'in' ? '공 소유 시' : '공 미소유 시'} 역할: ${n}">${chip ? `<i class="ps" style="background:${tone(slot)}">${slot}</i>` : ''}<span>${n}</span></button>`; };
  const roleSel = (p: P, ph: 'in' | 'out', slot: Role) => `<div class="row"><span>${ph === 'in' ? '소유 시 역할' : '미소유 역할'}</span>${roleBtn(p, ph, slot)}</div><p class="note" style="margin:0 0 6px 94px">${roleIn(mine.tac, ph, mine.ps.indexOf(p), p.d.id)[1].desc}</p>`;
  const rolePanel = (p: P) => { const i = mine.ps.indexOf(p) - 1; if (i < 0) return `${roleSel(p, 'in', 'GK')}${roleSel(p, 'out', 'GK')}`; return `${look === 'mix' ? '' : `<div class="row"><span>한 칸 이동</span><div class="grp"><button data-mv="1,0">앞으로</button><button data-mv="-1,0">뒤로</button><button data-mv="0,-1">왼쪽</button><button data-mv="0,1">오른쪽</button></div></div>${look === 'two' ? `<p class="note" style="margin:0 0 6px 94px">${phase === 'in' ? '공 소유 시' : '공 미소유 시'} 자리를 옮깁니다.</p>` : ''}`}${roleSel(p, 'in', slotsOf(mine.tac, 'in')[i][0])}${roleSel(p, 'out', slotsOf(mine.tac, 'out')[i][0])}${look === 'mix' ? '<p class="note">자리를 옮기려면 전술판을 공 소유 시, 공 미소유 시, 둘 다 중 하나로 바꾸세요.</p>' : `<div class="row"><span>자리 바꾸기</span><select id="sw"><option value="">맞바꿀 선수 고르기</option>${mine.ps.slice(1).filter((q) => q !== p && !q.off).map((q) => `<option value="${q.d.id}">${esc(q.d.name)} (${q.role})</option>`).join('')}</select></div>`}`; };

  const cells = (phase: 'in' | 'out') => { const [ln, top, hw] = frameOf(mine.tac, phase); return `<g class="cells">${ROWS.map((_, a) => COLS.map((_, b) => { const [d, y] = cellPos(a, b), [x, v] = toBoard(ln + d * (top - ln), H / 2 + y * hw); return `<g class="cell" data-c="${a}.${b}"><circle cx="${x.toFixed(1)}" cy="${v.toFixed(1)}" r="4.4"/><text x="${x.toFixed(1)}" y="${(v + 1).toFixed(1)}">${roleAt(d, y)}</text></g>`; }).join('')).join('')}</g>`; };
  const baseOf = () => mg[me].tactic, isBase = () => JSON.stringify({ ...mine.tac, duty: undefined, foes: undefined }) === JSON.stringify(baseOf());
  const toBase = () => change((t) => { Object.assign(t, copy(baseOf())); }, TEAMS[me].draft ? '기본 전술' : `${mg[me].name} 감독 기본 전술`);
  /** 스타일을 통째로 바꾼다. 경기 전에는 역할까지 그 스타일에 맞춘다 */
  const setStyle = (k: string) => { const y = STYLES[k]; if (!y) return toBase(); change((t) => { restyle(t, k); }, `전술 스타일: ${y.name}`); };
  const restyle = (t: Tactic, k: string) => { t.in.waste = false; t.in.ball = 'mix'; STYLES[k].set(t); if (stage !== 'prep') return t; t.roles = { in: suggest(t, 'in'), out: suggest(t, 'out') }; for (const q of Object.values(t.players)) { delete q.inRole; delete q.outRole; } return t; };
  const coreOf = (t: Tactic) => JSON.stringify([t.in, t.out, t.trans, t.mentality]), baseName = () => (TEAMS[me].draft ? '기본 전술' : `${mg[me].name.replace(/^\S+ /, '')} 전술`), styleName = () => (isBase() ? baseName() : Object.entries(STYLES).find(([k]) => coreOf(restyle(copy(mine.tac), k)) === coreOf(mine.tac))?.[1].name ?? '직접 바꾼 전술');
  /** 스타일 고르기: 왼쪽에서 고르면 오른쪽에 장단점과 핵심 지침이 나온다 */
  function styleDlg() {
    const d = document.createElement('dialog'); d.className = 'styd'; let now = '_'; const draw = () => {
      const base = now === '_', t = base ? copy(baseOf()) : restyle(copy(mine.tac), now), y = STYLES[now], I = STYLE_INFO[now];
      d.innerHTML = `<div class="sdl"><h2>전술 스타일</h2><button data-k="_" class="${base ? 'on' : ''}"><b>${baseName()}</b><small>${TEAMS[me].draft ? '뽑은 선수에 맞춘 대형과 균형 잡힌 지침' : '지금 감독이 실제로 쓰는 방식'}</small></button>${Object.entries(STYLES).map(([k, v]) => `<button data-k="${k}" class="${k === now ? 'on' : ''}"><b>${v.name}</b><small>${v.desc}</small></button>`).join('')}</div>
      <div class="sdr"><h2>${base ? baseName() : y.name}</h2><p>${base ? mg[me].blurb : summary(t)}</p>${I ? `<div class="gb"><ul class="good">${I.good.map((q) => `<li>${q}</li>`).join('')}</ul><ul class="bad">${I.bad.map((q) => `<li>${q}</li>`).join('')}</ul></div>` : `<p>${summary(t)}</p>`}<h3>핵심 지침</h3><div class="keys">${['in.direct', 'in.tempo', 'trans.win', 'out.pressLine', 'out.line', 'out.intensity'].map((k) => { const q = TILES.find((x) => x.path === k)!; return `<figure>${pic(k, valOf(t, k))}<figcaption>${q.name}<b>${labelOf(q, valOf(t, k))}</b></figcaption></figure>`; }).join('')}</div><p class="note">${stage === 'prep' ? '선수들의 역할도 이 스타일에 맞춰 바뀝니다. 대형과 선발은 그대로입니다.' : '선수들의 역할은 그대로입니다.'}</p><div class="sdf"><button data-c>닫기</button><button data-ok class="on">이 스타일로</button></div></div>`;
      d.querySelectorAll<HTMLElement>('[data-k]').forEach((b) => (b.onclick = () => { now = b.dataset.k!; draw(); d.querySelector<HTMLElement>('[data-k].on')?.focus(); })); d.querySelector<HTMLElement>('[data-c]')!.onclick = () => d.close(); d.querySelector<HTMLElement>('[data-ok]')!.onclick = () => { d.close(); setStyle(now); }; };
    now = Object.keys(STYLES).find((k) => STYLES[k].name === styleName()) ?? '_'; draw(); app.append(d); d.onclose = () => d.remove(); d.onclick = (e) => { if (e.target === d) d.close(); }; d.showModal();
  }
  /** 준비 화면 위쪽 줄: 대형, 스타일, 성향, 자동 선발 */
  function drawStrip() {
    const t = mine.tac, el = $('#stp'), html = `<label class="fld"><small>기본 대형</small>${shapeSel('base', t.base)}</label><button class="fld pk" id="styb"><small>전술 스타일</small><span>${styleName()}</span></button><label class="fld"><small>성향</small><select id="men">${MENT.map((n, i) => `<option value="${i + 1}" ${t.mentality === i + 1 ? 'selected' : ''}>${n}</option>`).join('')}</select></label><div class="fld qp"><small>자동 선발</small><span>${TEAMS[me].draft ? '' : '<button data-xi="now">베스트 11</button>'}<button data-xi="top">능력 순</button></span></div><button id="mgr" ${isBase() ? 'hidden' : ''}>${TEAMS[me].draft ? '' : '감독 '}기본 전술로 되돌리기</button><span class="grow"></span><div class="fld wch"><small>경기 보기, <span class="mins"></span></small><div id="di"></div></div>`;
    if (el.dataset.h === html + speed + mode) return; el.dataset.h = html + speed + mode; el.innerHTML = html; dials(); $('#styb').onclick = styleDlg; $('#mgr').onclick = () => { toBase(); /* 같은 11명이면 처음 자리까지 그대로 되돌린다 */ const l = stage === 'prep' ? recent(me) : undefined; if (l && l.every((d) => mine.ps.some((p) => p.d.id === d.id)) && l.some((d, i) => mine.ps[i].d.id !== d.id)) lineup('now'); }; $<HTMLSelectElement>('#men').onchange = (e) => { const v = Number((e.target as HTMLSelectElement).value); change((q) => { q.mentality = v as Tactic['mentality']; }, ''); };
    el.querySelectorAll<HTMLElement>('[data-xi]').forEach((b) => (b.onclick = () => lineup(b.dataset.xi!))); bindShapes(el);
  }
  const bindShapes = (root: HTMLElement) => root.querySelectorAll<HTMLSelectElement>('[data-shape]').forEach((q) => (q.onchange = () => { const v = q.value as Shape; change((t) => { t.base = v; t.pos = { in: {}, out: {} }; if (t.roles) { t.roles = { in: suggest(t, 'in'), out: suggest(t, 'out') }; /* 골문 앞에서 끝내는 선수에게 가짜 9번 같은 안 맞는 역할이 돌아가지 않게 한다 */ seat(mine.ps.map((p) => p.d), t).forEach((d, i) => { if (!i || slotsOf(t, 'in')[i - 1][0] !== 'ST') return; const f = (k: string) => roleFit(d, 'in', 'ST', k), top = Object.keys(IN_ROLES.ST).sort((x, y) => f(y) - f(x))[0]; if (f(top) - f(t.roles!.in[i]) >= 0.5) t.roles!.in[i] = top; }); } }, `기본 대형을 ${v}로 바꿉니다.`); }));
  // ── 전술 지침 타일 ──
  let tileOpen = '', moreOpen = false;
  function insTab() {
    const t = pend ?? mine.tac, base = baseOf(), grid = (sec: 'in' | 'out', core: boolean) => `<div class="tiles">${TILES.filter((q) => q.sec === sec && !!q.core === core).map((q) => tile(q, t, base, tileOpen, mg[me].name)).join('')}</div>`, ex = TILES.filter((q) => !q.core), n = ex.filter((q) => valOf(t, q.path) !== valOf(base, q.path)).length;
    return `<p class="sumup">${summary(t)}</p><h3>공 소유 시</h3>${grid('in', true)}<h3>공 미소유 시</h3>${grid('out', true)}<details class="more"${moreOpen || ex.some((q) => q.path === tileOpen) ? ' open' : ''}><summary>세부 지침 ${ex.length}개<small>${n ? `${n}개를 바꿨습니다` : '그대로 두어도 됩니다'}</small></summary><h3>공 소유 시</h3>${grid('in', false)}<h3>공 미소유 시</h3>${grid('out', false)}</details><p class="note">노란 테두리는 기본 전술에서 바꾼 지침입니다. 그림을 누르면 선택지를 모두 볼 수 있습니다.${TEAMS[me].draft ? '' : ' 감독별 세부 값은 공개된 분석을 보고 추정했습니다.'}</p>`;
  }
  function bindTiles(bd: HTMLElement) {
    bd.querySelectorAll<HTMLElement>('[data-to]').forEach((b) => (b.onclick = () => { const k = b.dataset.to!; tileOpen = tileOpen === k ? '' : k; side(); bd.querySelector('.pickv')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }));
    bd.querySelectorAll<HTMLElement>('[data-tv]').forEach((b) => (b.onclick = () => { const q = TILES.find((x) => x.path === b.dataset.tv)!, [v, name] = q.opts[Number(b.dataset.i)], [g, k] = q.path.split('.'), up = b.getAttribute('aria-label'); change((t) => { (t as unknown as Record<string, Record<string, Val>>)[g][k] = v; if (k === 'shape') t.pos[g as 'in' | 'out'] = {}; }, `${q.name}: ${name}`); if (link && stage === 'play') side(); if (up) [...bd.querySelectorAll<HTMLElement>('[data-tv]')].find((x) => x.getAttribute('aria-label') === up)?.focus(); }));
    const mo = bd.querySelector<HTMLDetailsElement>('.more'); if (mo) mo.ontoggle = () => { moreOpen = mo.open; };
  }
  // ── 상대 분석과 상대 대응 ──
  let oph: 'in' | 'out' = 'in';
  const danger = (p: P) => { const g = groupOf(p.role); return p.d.ca + ({ GK: -90, CB: -16, FB: -6, MF: 0, AM: 7, W: 7, ST: 9 })[g] + (stage === 'play' ? (p.rating - 6.5) * 16 : 0); };
  /** 이 선수에게 가장 어울리는 대응과 이유 */
  const answer = (p: P): [keyof Foe, string] => { const g = groupOf(p.role), a = p.d.attrs, n = shortName(p.d), foot = p.d.foot === 'left' ? '왼발' : '오른발'; return g === 'ST' ? ['close', `${n}: 결정력이 20점 만점에 ${a.finishing}점입니다. 공을 받기 전부터 바짝 붙는 게 좋습니다.`] : (g === 'W' || g === 'AM') && p.d.foot !== 'both' && Math.max(a.dribbling, a.crossing, a.longShots) >= 14 ? ['weak', `${n}: ${foot}을 잘 씁니다. ${foot === '왼발' ? '오른발' : '왼발'}을 쓰게 몰아붙이세요.`] : g === 'MF' || g === 'AM' ? ['press', `${n}: 패스가 20점 만점에 ${a.passing}점입니다. 패스할 시간을 주지 말고 압박하세요.`] : ['close', `${n}: 공격에 자주 나섭니다. 미리 가까이 붙어 두세요.`]; };
  const foesNow = () => (pend ?? mine.tac).foes ?? {};
  function oppView() {
    const O = m.sides[opp], hide = !!link, F = foesNow(), cnt = Object.keys(F).length, play = stage === 'play', L = [...O.ps].filter((p) => !p.off), top = [...L].sort((a, b) => danger(b) - danger(a)), sl = hide ? SHAPES[O.tac.base] : slotsOf(O.tac, oph), [bg, ink] = kits()[opp];
    const map = `<svg class="map opm" viewBox="0 0 68 88" role="img" aria-label="상대 대형"><rect width="68" height="88" fill="#1f4a35"/><g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".35"><path d="M.2 .2H67.8V87.8H.2zM0 87.8H68M13.8 0V14H54.2V0M24.800 0V5H43.200V0"/><path d="M24.850 88A9.150 9.150 0 0 1 43.150 88"/></g>${O.ps.map((p, i) => { if (p.off) return ''; const q = i ? sl[i - 1] : null, x = q ? 34 - q[2] * 27 : 34, y = q ? 21 + q[1] * 55 : 6.8, f = F[p.d.id], r = p.rating; return `<g data-fp="${p.d.id}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="${i ? bg : kits()[opp + 2][0]}" stroke="${f ? '#f5c044' : '#fff'}" stroke-width="${f ? 1.1 : 0.4}"/><text class="no" x="${x.toFixed(1)}" y="${(y + 1.1).toFixed(1)}" style="fill:${i ? ink : kits()[opp + 2][1]}">${p.d.no || ''}</text><text class="nm" x="${x.toFixed(1)}" y="${(y + 6.6).toFixed(1)}">${esc(shortName(p.d))}</text>${play ? `<text class="rt ${r >= 7.2 ? 'hi' : r < 6.2 ? 'lo' : ''}" x="${(x + 3).toFixed(1)}" y="${(y - 2.900).toFixed(1)}">${r.toFixed(1)}</text>` : ''}</g>`; }).join('')}</svg>`;
    const tip3 = top.filter((p) => !F[p.d.id]).slice(0, 3 - Math.min(3, cnt)).map((p) => [p, ...answer(p)] as const);
    return `<div class="opw"><div class="opl"><div class="oph">${crest(TEAMS[opp].id, 34)}<div><b>${TEAMS[opp].name}</b><small>${hide ? `${esc(oppName())}, 기본 대형 <span class="nb">${O.tac.base}</span>` : `${mg[opp].name} 감독, 기본 대형 <span class="nb">${O.tac.base}</span>`}</small></div></div>${hide ? '' : `<div class="grp"><button data-op="in" class="${oph === 'in' ? 'on' : ''}">공 소유 시 ${O.tac.in.shape}</button><button data-op="out" class="${oph === 'out' ? 'on' : ''}">공 미소유 시 ${O.tac.out.shape}</button></div>`}${map}<p class="note">${hide ? `친구가 정한 역할과 지침은 볼 수 없습니다.${play ? '' : ` 지금 보이는 선수는 ${TEAMS[opp].draft ? '뽑은 선수로 예상한 11명' : '이 팀의 베스트 11'}입니다. 실제 선발은 경기가 시작되면 보입니다.`}` : summary(O.tac)}</p></div>
    <div class="opr"><div class="coach"><h3>수석코치</h3>${tip3.length ? tip3.map(([, , w]) => `<p>${w}</p>`).join('') + `<button data-fr>추천대로 지시</button>` : '<p>막을 선수 세 명을 모두 정했습니다. 경기 중에도 바꿀 수 있습니다.</p>'}</div><h3>상대 대응 <small>${cnt}/${FOE_MAX}명</small></h3><p class="note">위험한 선수를 ${FOE_MAX}명까지 골라 막는 방법을 정합니다. 한 선수에게 집중하면 다른 곳이 비니 꼭 필요할 때만 쓰세요.</p><div class="ftw"><table class="foes"><tr><th>선수</th><th>${play ? '평점' : '능력'}</th>${(Object.keys(FOES) as (keyof Foe)[]).map((k) => `<th title="${FOES[k].desc}">${FOES[k].name}</th>`).join('')}</tr>${top.map((p) => { const f = F[p.d.id] ?? {}, full = cnt >= FOE_MAX && !F[p.d.id]; return `<tr class="${F[p.d.id] ? 'sel' : ''}"><td><span class="pp">${img(p.d)}<span><b>${esc(shortName(p.d))}</b><small>${p.d.no}번 ${p.role}, ${p.d.foot === 'left' ? '왼발' : p.d.foot === 'both' ? '양발' : '오른발'}</small>${traitsOf(p.d).length ? `<small class="trt">${traitsOf(p.d).slice(0, 2).map((k) => `<span>${TRAITS[k].name}</span>`).join(', ')}</small>` : ''}</span></span></td><td>${play ? `<b class="rtg ${p.rating >= 7.2 ? 'hi' : p.rating < 6.2 ? 'lo' : ''}">${p.rating.toFixed(1)}</b>` : star(p.d.ca)}</td>${(Object.keys(FOES) as (keyof Foe)[]).map((k) => `<td>${groupOf(p.role) === 'GK' ? '' : `<button class="fk${f[k] ? ' on' : ''}" data-foe="${p.d.id}" data-fk="${k}" aria-pressed="${!!f[k]}" ${full || (k === 'weak' && p.d.foot === 'both') ? 'disabled' : ''} title="${FOES[k].desc}" aria-label="${esc(shortName(p.d))} ${FOES[k].name}">${FOEI[k]}</button>`}</td>`).join('')}</tr>`; }).join('')}</table></div><ul class="lgd">${(Object.keys(FOES) as (keyof Foe)[]).map((k) => `<li>${FOEI[k]}<b>${FOES[k].name}</b>${FOES[k].desc}</li>`).join('')}</ul></div></div>`;
  }
  const FOEI: Record<keyof Foe, string> = { close: ic('M7 6a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM13 6a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z'), press: ic('M2 5l5 4M18 5l-5 4M10 18v-5M10 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'), weak: ic('M4 3v14M8 10h9M13.500 6.500 17 10l-3.500 3.500') };
  function bindOpp(bd: HTMLElement, again: () => void) {
    bd.querySelectorAll<HTMLElement>('[data-op]').forEach((b) => (b.onclick = () => { oph = b.dataset.op as 'in' | 'out'; again(); }));
    const set = (l: [number, keyof Foe][], note: string) => { change((t) => { const F = { ...t.foes }; for (const [id, k] of l) { const f = { ...F[id] }; if (l.length < 2 && f[k]) delete f[k]; else f[k] = true; if (Object.keys(f).length) F[id] = f; else delete F[id]; } if (Object.keys(F).length) t.foes = F; else delete t.foes; }, note); again(); }, nm = (id: number) => shortName(m.sides[opp].ps.find((p) => p.d.id === id)!.d);
    bd.querySelectorAll<HTMLElement>('[data-foe]').forEach((b) => (b.onclick = () => { const id = Number(b.dataset.foe), k = b.dataset.fk as keyof Foe; set([[id, k]], foesNow()[id]?.[k] ? `상대 대응 해제: ${nm(id)}` : `상대 대응: ${nm(id)} ${FOES[k].name}`); }));
    const fr = bd.querySelector<HTMLElement>('[data-fr]'); if (fr) fr.onclick = () => { const F = foesNow(), n = FOE_MAX - Object.keys(F).length, l = [...m.sides[opp].ps].filter((p) => !p.off && !F[p.d.id]).sort((a, b) => danger(b) - danger(a)).slice(0, n).map((p) => [p.d.id, answer(p)[0]] as [number, keyof Foe]); if (l.length === 1) set(l, `상대 대응: ${nm(l[0][0])} ${FOES[l[0][1]].name}`); else set(l, `상대 대응: ${l.map(([id]) => nm(id)).join(', ')}`); };
  }
  // ── 가운데 기록 창 ──
  type Cen = '' | 'sum' | 'heat' | 'pass' | 'rate' | 'opp' | 'cmp' | 'log';
  let cen: Cen = '', cenHeld = false, tipOff = 0, track = new Track(), heatOf: { t: 0 | 1; id: number } = { t: me, id: 0 };
  /** 혼자 할 때는 보는 동안 경기를 멈추고, 닫으면 이어서 진행한다 */
  function showCen(v: Cen) {
    if (v && rep) endRep(); /* 다시보기 줄이 기록 창의 탭을 덮지 않게 */ const was = cen; cen = v; if (!was && v) tipOff = performance.now(); if (was && !v) tipEnd += performance.now() - tipOff; $('#tip').classList.toggle('under', !!v); if (v && !was && !link && !paused && !m.over) { paused = true; cenHeld = true; } if (!v && was) { if (cenHeld) paused = false; cenHeld = false; } if (v && open && innerWidth < 1500) { open = false; view.selected = null; side(); } drawCen();
  }
  function drawCen() {
    const el = app.querySelector<HTMLElement>('#cen'); if (!el) return; el.hidden = !cen; app.querySelectorAll<HTMLElement>('.hud [data-tab=rec],.hud [data-tab=opp]').forEach((b) => b.classList.toggle('on', !!cen && (b.dataset.tab === 'opp') === (cen === 'opp'))); if (!cen) { el.innerHTML = ''; return; } const old = el.querySelector('.ceb')?.scrollTop ?? 0, same = el.dataset.v === cen; el.dataset.v = cen;
    const T: [Cen, string][] = [['sum', '한눈에'], ['heat', '히트맵'], ['pass', '패스맵'], ['rate', '선수 평점'], ['opp', '상대 분석'], ['cmp', '지시와 결과'], ['log', '지나간 장면']];
    el.innerHTML = `<header><nav class="tabs">${T.map(([k, n]) => `<button data-ce="${k}" class="${k === cen ? 'on' : ''}">${n}</button>`).join('')}</nav><button data-ce="" class="x">닫기</button></header><div class="ceb">${{ sum: sumTab, heat: heatTab, pass: passTab, rate: rateTab, opp: oppView, cmp: () => `<div class="nar">${compareTab()}</div>`, log: () => `<div class="nar log">${goals().length ? `<h3>골 다시보기</h3><div class="gls">${goals().map((c, i) => `<button data-clip="${i}">${crest(TEAMS[c.team].id, 22)}${clipName(c)}<i>${ICON.play}</i></button>`).join('')}</div><h3>모든 장면</h3>` : ''}${logs.length ? [...logs].reverse().join('') : '<p class="note">아직 지나간 장면이 없습니다.</p>'}</div>` }[cen]()}</div>`; if (same) el.querySelector('.ceb')!.scrollTop = old;
    el.querySelectorAll<HTMLElement>('[data-ce]').forEach((b) => (b.onclick = () => showCen(b.dataset.ce as Cen))); el.querySelectorAll<HTMLElement>('[data-cmp]').forEach((b) => (b.onclick = () => { cmp = b.dataset.cmp as typeof cmp; drawCen(); })); el.querySelectorAll<HTMLElement>('[data-ht]').forEach((b) => (b.onclick = () => { const [t, id] = b.dataset.ht!.split('.').map(Number); heatOf = { t: t as 0 | 1, id }; drawCen(); })); if (cen === 'opp') bindOpp(el, drawCen); el.querySelectorAll<HTMLElement>('[data-clip]').forEach((b) => (b.onclick = () => { const c = goals()[Number(b.dataset.clip)]; showCen(''); play(c); }));
  }
  /** 도표에 쓰는 팀 색. 어두운 바탕에 묻히는 색은 밝은 회색으로 바꾼다 */
  const lum = (c: string) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); return v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; };
  const cc = (t: number) => (lum(col(t)) > 0.27 || /^#(c|b|a|d|e)/i.test(col(t)) ? col(t) : lum(col(1 - t)) > 0.75 ? '#8a9cc0' : '#dfe4ec');
  const vsBar = (n: string, x: number, y: number, w: (v: number) => string = String) => { const s = x + y || 1; return `<div class="gr"><b class="${x > y ? 'w' : ''}">${w(x)}</b><span>${n}</span><b class="${y > x ? 'w' : ''}">${w(y)}</b><i${x + y ? '' : ' class="nil"'}><u style="width:${(100 * x) / s}%;background:${cc(0)}"></u><u style="width:${(100 * y) / s}%;background:${cc(1)}"></u></i></div>`; };
  function sumTab() {
    const [a, b] = m.sides.map((s) => s.st), tot = a.poss + b.poss || 1, pa = Math.round((100 * a.poss) / tot), acc = (s: typeof a) => Math.round((100 * s.passOk) / (s.passes || 1)), d = a.xg - b.xg, w = TEAMS[d > 0 ? 0 : 1].name, ga = lastCh(w) ? '이' : '가';
    const say = m.t < 300 ? '아직 이른 시간입니다.' : Math.abs(d) < 0.3 ? '찬스의 질은 비슷합니다.' : `${w}${ga} 더 좋은 찬스를 만들고 있습니다.`;
    return `<div class="ces sum"><section><div class="cet">${crest(TEAMS[0].id, 30)}<b>${TEAMS[0].name}</b><strong>${a.goals} : ${b.goals}</strong><b>${TEAMS[1].name}</b>${crest(TEAMS[1].id, 30)}</div>${scorers()}${vsBar('점유율', pa, 100 - pa, (v) => v + '%')}${vsBar('기대 득점', a.xg, b.xg, (v) => v.toFixed(2))}${vsBar('슛', a.shots, b.shots)}${vsBar('유효 슛', a.sot, b.sot)}${vsBar('패스 성공률', acc(a), acc(b), (v) => v + '%')}${vsBar('패스', a.passes, b.passes)}${vsBar('상대 진영에서 공 탈취', a.high, b.high)}${vsBar('태클 성공', a.tackles, b.tackles)}${vsBar('코너킥', a.corners, b.corners)}${vsBar('파울', a.fouls, b.fouls)}</section><section><h3>슛 지도</h3>${shotMap(m.shotLog, [cc(0), cc(1)], TEAMS.map((t) => t.name))}<p class="key"><i class="go"></i>골<i></i>유효 슛<i class="dim"></i>그 외<span>원이 클수록 골이 되기 쉬운 슛</span></p><h3>경기 흐름</h3>${flowMap()}<p class="note">막대가 위로 길면 ${TEAMS[0].name}, 아래로 길면 ${TEAMS[1].name}의 흐름입니다. ${say}</p><p class="note">기대 득점은 슛한 위치와 상황으로 계산한 값입니다. 1.00이면 평균적으로 한 골이 나올 만한 찬스를 만들었다는 뜻입니다.</p></section></div>`;
  }
  const flowMap = () => { const L = mom.map((v) => Math.max(-1, Math.min(1, v / 9))); return `<svg class="flow" viewBox="0 0 180 44" role="img" aria-label="경기 흐름"><rect width="180" height="44" fill="#17213a"/><path d="M0 22H180M90 0V44" stroke="#8793ad" stroke-width=".4"/>${L.map((v, i) => `<rect x="${i * 2 + 0.25}" y="${(v > 0 ? 22 - v * 19 : 22).toFixed(1)}" width="1.500" height="${Math.abs(v * 19).toFixed(1)}" fill="${cc(v > 0 ? 0 : 1)}"/>`).join('')}${m.shotLog.filter((s) => s.end === 'goal').map((s) => `<svg x="${(Math.min(2700 * s.h, s.t) / 30 - 3.5).toFixed(1)}" y="${s.team ? 36.5 : 0.5}" width="7" height="7" viewBox="0 0 20 20">${MARK.g[1]}</svg>`).join('')}</svg>`; };
  function heatTab() {
    const { t, id } = heatOf, S = m.sides[t], p = S.ps.find((q) => q.d.id === id), ids = p ? [id] : S.ps.slice(1).map((q) => q.d.id), l = [...S.ps].filter((q) => !q.off);
    return `<div class="ceh"><div><div class="grp">${[0, 1].map((k) => `<button data-ht="${k}.0" class="${k === t ? 'on' : ''}">${TEAMS[k].name}</button>`).join('')}</div><h3>${p ? `${p.d.no}번 ${esc(p.d.name)}` : `${TEAMS[t].name} 전체`}</h3>${heat(track, ids, '많이 머문 자리')}<p class="note">붉을수록 오래 머문 곳입니다. ${p ? '' : '골키퍼는 제외했습니다. 선수를 누르면 그 선수만 볼 수 있습니다.'}</p></div><div class="plist"><button data-ht="${t}.0" class="${p ? '' : 'on'}"><span>팀 전체</span></button>${l.map((q) => `<button data-ht="${t}.${q.d.id}" class="${q === p ? 'on' : ''}">${img(q.d)}<span>${esc(shortName(q.d))}</span><small>${q.role}</small></button>`).join('')}</div></div>`;
  }
  function passTab() {
    return `<div class="ces">${([0, 1] as const).map((t) => { const q = network(m, t, track), nm = (id: number) => q.nodes.find((n) => n.id === id)?.name ?? '', s = m.sides[t].st, hub = [...q.nodes].sort((a, b) => b.n - a.n)[0]; return `<section><div class="cet">${crest(TEAMS[t].id, 28)}<b>${TEAMS[t].name}</b><span>패스 ${s.passes}개, 성공 ${Math.round((100 * s.passOk) / (s.passes || 1))}%</span></div>${passMap(q, col(t), kits()[t][1], `${TEAMS[t].name} 패스맵`)}${q.total < 12 ? '<p class="note">아직 패스가 적습니다. 경기가 진행될수록 정확해집니다.</p>' : `<p class="note">공이 가장 많이 거치는 선수는 <b>${esc(hub.name)}</b>입니다.</p><ol class="top3">${q.links.slice(0, 3).map((l) => `<li><span>${esc(nm(l.a))}, ${esc(nm(l.b))}</span><b>${l.n}번</b></li>`).join('')}</ol>`}</section>`; }).join('')}</div><p class="note">선이 굵을수록 패스를 많이 주고받은 사이이고, 원이 클수록 공을 많이 만진 선수입니다. 위치는 공을 만졌을 때의 평균입니다.</p>`;
  }
  function rateTab() {
    const best = Math.max(...m.sides.flatMap((s) => s.ps.map((p) => p.rating)));
    return `<div class="ces rts">${([0, 1] as const).map((t) => { const S = m.sides[t], P = S.segs.flatMap((g) => g.passes); return `<section><div class="cet">${crest(TEAMS[t].id, 28)}<b>${TEAMS[t].name}</b></div><table class="rtt"><tr><th></th><th>선수</th><th>평점</th><th>골, 도움</th><th>슛</th><th>패스</th><th>체력</th></tr>${[...S.ps].sort((a, b) => RANK.indexOf(a.role) - RANK.indexOf(b.role)).map((p) => { const id = p.d.id, l = P.filter((q) => q.a === id), ok = l.filter((q) => q.ok).length; return `<tr class="${p.off ? 'gone' : ''}"><td><b class="ps" style="background:${tone(p.role)}">${p.role}</b></td><td><span class="pp">${img(p.d)}<b>${esc(shortName(p.d))}</b>${p.cards ? `<i class="cd ${p.off ? 'red' : 'yellow'}"></i>` : ''}</span></td><td><b class="rtg ${p.rating >= 7.2 ? 'hi' : p.rating < 6.2 ? 'lo' : ''}">${p.rating.toFixed(1)}</b>${p.rating === best && m.t > 600 ? '<small class="mvp">최고</small>' : ''}</td><td>${badge('g', p.goals)}${badge('a', p.assists)}</td><td>${m.shotLog.filter((s) => s.p === id && s.end !== 'off' && !s.own).length || ''}</td><td>${l.length ? `${ok}/${l.length}` : ''}</td><td>${link && t === opp ? '' : `<span class="en"><i class="${p.energy < 60 ? 'low' : ''}" style="width:${p.energy}%"></i></span>`}</td></tr>`; }).join('')}</table></section>`; }).join('')}</div>`;
  }
  function tacticTab(part: 'all' | 'board' = 'all') {
    const t = mine.tac, sp = mine.ps.find((p) => p.d.id === view.selected && !p.off), phs: ('in' | 'out')[] = both ? ['in', 'out'] : [phase], moved = phs.some((ph) => Object.keys(t.pos[ph]).length);
    const board = `<div class="tbar"><div class="grp">${([['mix', '혼합'], ['in', '공 소유 시'], ['out', '공 미소유 시'], ['two', '둘 다']] as const).map(([k, n]) => `<button data-ph="${k}" class="${look === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="grp zs"><span>공이 있는 곳</span>${([['own', '우리 진영'], ['mid', '중원'], ['opp', '상대 진영']] as const).map(([k, n]) => `<button data-zn="${k}" class="${zone === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div class="bs${look === 'two' ? ' two' : ''}">${(look === 'two' ? (['in', 'out'] as const) : [look]).map(pane).join('')}</div><p class="note${look === 'mix' ? ' mixn' : ''}">${look === 'mix' ? '공 소유 시와 미소유 시를 합친 자리라 기본 대형과 다르게 보입니다. 누르면 역할을 바꾸고, 자리는 다른 화면에서 옮깁니다.' : '끌어서 자리를 옮기고, 다른 선수 위에 놓으면 맞바꿉니다. 누르면 역할을 바꿉니다.'}</p>${moved && look !== 'mix' ? `<div class="undo"><button id="rs">옮긴 자리 초기화</button><span>끌어서 옮긴 선수만 ${both ? '두 대형의' : t[phase].shape} 원래 자리로 돌아갑니다. 역할과 지침은 그대로 둡니다.</span></div>` : ''}`;
    if (stage === 'play' && part === 'all') return `<div class="tsub">${board}${subPanel(sp)}</div>`;
    return part === 'board' ? board : `${board}${sp ? `<div class="who"><h3>${sp.d.no}번 ${esc(sp.d.name)}</h3>${rolePanel(sp)}<button data-more="1">능력치, 개인 지침, 교체</button></div>` : ''}`;
  }
  const moodName = (v: number) => (v > 0.5 ? '매우 높음' : v > 0.18 ? '높음' : v > -0.12 ? '보통' : v > -0.35 ? '낮음' : '매우 낮음');
  /** 라커룸: 하프타임과 경기가 끝난 뒤에 열리는 화면. 선수들이 자리에 앉아 각자 반응한다 */
  let roomAt = 0;
  /** 친구 대결의 하프타임 멈춤 신호를 받았나. 신호는 휘슬보다 늦게 올 수 있어, 받기 전에는 후반이 시작됐다고 보지 않는다(30초가 흐르면 이미 지나간 것이다) */
  let brk = false;
  const early = () => !!link && m.half === 2 && !brk && m.t < 2730;
  function locker() {
    const rm = app.querySelector<HTMLElement>('#rm'); if (!rm) return; const shown0 = rm.hidden; rm.hidden = !inRoom; if (!shown0 && rm.hidden) scrollTo(0, 0); /* 라커룸에서 내려 본 만큼 남아 점수판이 가려지지 않게 */ /* 라커룸이 떠 있는 동안 뒤 화면에는 키보드 초점이 가지 않는다 */ for (const e of rm.parentElement!.children) if (e !== rm) (e as HTMLElement).inert = inRoom; if (inRoom && shown0) { /* 앞 화면의 버튼을 두 번 누른 것이 라커룸 버튼까지 이어지지 않게 */ roomAt = performance.now(); rm.addEventListener('click', (e) => { if (performance.now() - roomAt < 450) { e.stopPropagation(); e.preventDefault(); } }, true); rm.tabIndex = -1; rm.focus({ preventScroll: true }); } if (!inRoom) { rm.dataset.k = ''; return; }
    const when: When = m.over ? 'full' : m.half === 1 ? 'pre' : 'half', k = m.talks.find((q) => q.team === me && q.when === when), can = m.canTalk(me), [A, B] = m.sides.map((s) => s.st), key = [when, can, k?.ones.length, reroll, asking, room?.seats[me]?.ready, room?.phase].join(); if (rm.dataset.k === key) return; const fresh = !!k && rm.dataset.said !== when; rm.dataset.k = key; if (k) rm.dataset.said = when;
    const adv = advise(m, me, when), nth = (t: Tone, i: number) => (reroll * 11 + i * 5 + ((m.salt >>> 0) % 7)) % 49, tones = Object.keys(TONES) as Tone[], say = (t: Tone) => { const v = nth(t, tones.indexOf(t)); return `data-tone="${t}" data-n="${v}"><small>${TONES[t]}</small>“${lineOf(m, me, when, t, v)}”`; };
    const spec = can ? specials(m, me, when) : []; const more = !!k && when === 'half' && m.t < 2790 && k.ones.length < 2, good = k?.replies.filter((q) => FEELS[q.feel].d > 0.1).length ?? 0, bad = k?.replies.filter((q) => FEELS[q.feel].d < 0).length ?? 0, lift = k?.replies.filter((q) => FEELS[q.feel].d > 0.4).length ?? 0;
    /** 말을 걸기 전, 선수 칸에 보이는 것: 경기 전에는 맡은 역할, 그 뒤에는 체력 막대 */
    const task = (p: P) => (when === 'pre' ? `<div class="tsk">${(['in', 'out'] as const).map((ph) => `<div><small>${ph === 'in' ? '소유 시' : '미소유 시'}</small><span>${roleIn(mine.tac, ph, mine.ps.indexOf(p), p.d.id)[1].name}</span></div>`).join('')}</div>` : `<div class="tsk bar"><i class="${p.energy < 60 ? 'low' : ''}"><u style="width:${Math.round(p.energy)}%"></u></i></div>`);
    const seat = (p: P, i: number) => {
      const q = k?.replies.find((x) => x.id === p.d.id), o = k?.ones.find((x) => x.id === p.d.id), f = o ?? q, d = f ? FEELS[f.feel].d : 0, tone = !f ? '' : d > 0.1 ? 'good' : d < 0 ? 'bad' : 'flat';
      return `<div class="seat2 ${tone}${fresh ? ' in' : ''}" style="--i:${i}"><div class="peg">${p.d.no || ''}</div>${img(p.d)}<b>${esc(shortName(p.d))}${badge('g', p.goals)}${badge('a', p.assists)}${p.cards ? '<i class="cd yellow"></i>' : ''}${badge('h', p.hurt ? 1 : 0)}</b><small>${when === 'pre' ? `컨디션 <u class="c${CONDS.indexOf(condName(p.cond))}">${condName(p.cond)}</u>` : `평점 ${p.rating.toFixed(1)}, 체력 ${Math.round(p.energy)}%`}</small>${f ? `${o ? `<q>“${o.say}”</q>` : ''}<div class="bub ${f.feel}"><em>${FEELS[f.feel].name}</em>${esc(f.text)}</div>` : `${task(p)}<p class="wait">${(when === 'pre' ? ['신발 끈을 묶습니다.', '유니폼을 매만집니다.', '음악을 듣습니다.', '몸을 풉니다.', '전술판을 봅니다.', '동료와 이야기합니다.'] : ['물을 마십니다.', '신발 끈을 풉니다.', '숨을 고릅니다.', '수건을 목에 걸칩니다.', '바닥을 봅니다.', '동료와 이야기합니다.'])[(p.d.id + i) % 6]}</p>`}${more && !o ? (asking === p.d.id ? `<span class="ones">${(Object.keys(ONES) as One[]).map((x) => `<button data-one="${x}" data-id="${p.d.id}">${ONES[x]}</button>`).join('')}</span>` : `<button class="ask" data-ask="${p.d.id}">따로 이야기</button>`) : ''}</div>`;
    };
    const next = m.over ? (link && room?.phase === 'play' ? '' : '다시 하기') : link ? (room?.seats[me]?.ready ? '준비 취소' : when === 'pre' ? '입장 준비 완료' : '후반 준비 완료') : when === 'pre' ? '경기장으로' : '후반 시작';
    const key1 = when === 'pre' ? [] : m.events.filter((e) => ['goal', 'red', 'yellow', 'penalty', 'injury', 'var', 'sub'].includes(e.kind)), nog = undone(), key2 = key1.filter((e, i) => e.kind === 'goal' || e.kind === 'red' || key1.length - i <= 9);
    const O = m.sides[opp], rivals = when === 'pre' ? `<h3>상대 선발</h3><div class="rivals">${crest(TEAMS[opp].id, 40)}<div><b>${TEAMS[opp].name}, ${esc(oppName())} 감독</b><br>${O.tac.base} 대형</div></div><p class="note">${O.ps.map((p) => `${p.d.no} ${esc(shortName(p.d))}`).join(', ')}</p>` : '';
    rm.style.setProperty('--k', kits()[me][1]); rm.innerHTML = `<div class="rmh">${crest(TEAMS[me].id, 44)}<h2>${when === 'pre' ? '경기 전 라커룸' : when === 'half' ? '하프타임 라커룸' : '경기 후 라커룸'}</h2>${when === 'pre' ? `<b>${TEAMS[0].name} 대 ${TEAMS[1].name}</b>` : `<b>${TEAMS[0].name} ${m.sides[0].st.goals} : ${m.sides[1].st.goals} ${TEAMS[1].name}</b><span>점유 ${Math.round((100 * A.poss) / (A.poss + B.poss || 1))}%, 슛 ${A.shots} 대 ${B.shots}, 기대 득점 ${A.xg.toFixed(1)} 대 ${B.xg.toFixed(1)}</span>`}<span class="grow"></span><b id="rt" class="up"></b>${m.over ? '<button id="rcd">결과 이미지</button>' : ''}<button id="rx">${m.over ? '경기 분석' : '전술 고치기'}</button>${next ? `<button id="rn" class="on">${next}</button>` : ''}</div>
    <div class="rmb"><div class="say">${can ? `<div class="coach"><h3>수석코치</h3><p>${adv.seen.map(esc).join(' ').replace(/\d(-\d)+/g, '<span class="nb">$&</span>')} ${adv.why}</p><button class="pickme" ${say(adv.tone)}</button></div>${spec.length ? `<h3>오늘만 할 수 있는 말</h3><div class="says spc">${spec.map((x, i) => `<button data-tone="${x.tone}" data-n="${SPECIAL + i}"><small>${esc(x.tag)}</small>“${lineOf(m, me, when, x.tone, SPECIAL + i)}”</button>`).join('')}</div>` : ''}<h3>다른 말을 하기</h3><div class="says">${tones.filter((t) => t !== adv.tone && (when !== 'pre' || t !== 'anger')).map((t) => `<button ${say(t)}</button>`).join('')}</div><button id="rr">다른 표현 찾기</button>${rivals}` : k ? `<h3>감독</h3><blockquote>“${k.say}”</blockquote><p>${good >= 8 && lift >= 5 ? (k.tone === 'calm' ? '모두 차분하게 고개를 끄덕입니다.' : when === 'full' ? '선수들의 표정이 밝아졌습니다.' : '라커룸이 달아올랐습니다.') : good >= 5 ? '대부분 잘 받아들였습니다.' : bad >= 5 ? '분위기가 무거워졌습니다.' : '선수마다 반응이 다릅니다.'} </p><div class="tally">${(Object.keys(FEELS) as (keyof typeof FEELS)[]).map((f) => [f, k.replies.filter((q) => (k.ones.find((o) => o.id === q.id) ?? q).feel === f).length] as const).filter((x) => x[1]).map(([f, n]) => `<span class="${f}">${FEELS[f].name} ${n}</span>`).join('')}</div>${more ? `<p class="note">따로 이야기할 선수를 ${2 - k.ones.length}명 더 고를 수 있습니다.</p>` : ''}${when !== 'full' ? '<p class="note">자신감이나 투지가 오른 선수는 한동안 조금 더 잘 뜁니다. 효과는 시간이 지나면 사라집니다.</p>' : ''}${rivals}` : '<p class="note">이번 대화 시간은 지나갔습니다.</p>'}${when === 'full' ? orderList() : ''}${key2.length ? `<h3>${when === 'half' ? '전반' : '오늘'} 주요 장면</h3><div class="log">${key2.map((e) => `<div class="${e.kind === 'goal' ? `goal${nog.has(e) ? ' nog' : ''}` : ''}"><time>${clockOf(e.t, e.h)}'</time><span>${evIcon(e.kind)}${esc(e.text)}</span></div>`).join('')}</div>` : ''}</div><div class="seats" style="--t:${col(me)}">${inLine().filter((p) => !p.off).map(seat).join('')}<div class="seat2 subs"><div class="peg">벤치</div><div class="bl">${benchLine().map((d) => `<span>${img(d)}<span class="bn">${esc(shortName(d))}</span><small title="컨디션 ${condName(condition(d, m.salt))}" class="c${CONDS.indexOf(condName(condition(d, m.salt)))}">${condName(condition(d, m.salt))}</small></span>`).join('')}</div></div></div></div>`;
    const on = (q: string, f: (b: HTMLElement) => void) => rm.querySelectorAll<HTMLElement>(q).forEach((b) => (b.onclick = () => f(b)));
    on('[data-tone]', (b) => act({ k: 'talk', tone: b.dataset.tone as Tone, v: Number(b.dataset.n) })); on('[data-ask]', (b) => { asking = Number(b.dataset.ask); locker(); }); on('[data-one]', (b) => { asking = 0; act({ k: 'one', id: Number(b.dataset.id), kind: b.dataset.one as One }); }); on('#rr', () => { reroll++; locker(); });
    on('#rcd', () => void showCard()); on('#rx', () => { inRoom = false; tab = 'tac'; open = !m.over; side(); if (m.over) showCen('sum'); }); on('#rn', () => { if (when !== 'pre' && performance.now() - roomAt < 650) return; /* 저절로 열린 순간에 누른 '멈춤'이나 '라커룸으로'가 이 단추로 넘어오지 않게 */ if (!m.over && !room?.pause && early()) return void link!.send({ k: 'ready', on: true }); if (link && !m.over && !room?.pause) { inRoom = false; tab = 'tac'; open = false; side(); return; } if (!link || m.over) inRoom = false; $('#go').click(); locker(); });
  }
  /** 아래 선수단 줄: 자리, 유니폼, 컨디션, 평점. 후보로 바꿔 보고 골라서 바로 교체한다 */
  let sbKey = '', coach = new Coach(me), tip: Tip | null = null, held: { k: Tip; t: number } | null = null, tipEnd = 0;
  /** 골키퍼, 수비, 미드필더, 공격 순. 같은 줄에서는 오른쪽에서 왼쪽으로 */
  const RANK: Role[] = ['GK', 'RB', 'CB', 'LB', 'DM', 'CM', 'RW', 'AM', 'LW', 'ST'], SUBR = ['Goalkeeper', 'Right-Back', 'Centre-Back', 'Left-Back', 'Defensive Midfield', 'Central Midfield', 'Right Midfield', 'Attacking Midfield', 'Left Midfield', 'Right Winger', 'Left Winger', 'Second Striker', 'Centre-Forward'];
  const inLine = () => { const B = slotsOf(mine.tac, 'out'), y = (p: P) => { const i = mine.ps.indexOf(p); return i ? B[i - 1][2] : 0; }; return [...mine.ps].sort((a, b) => RANK.indexOf(a.role) - RANK.indexOf(b.role) || y(b) - y(a)); };
  const benchLine = () => [...(stage === 'prep' ? rest() : mine.bench.filter((d) => !mine.wait.some((q) => q.i === d.id)))].sort((a, b) => SUBR.indexOf(a.sub) - SUBR.indexOf(b.sub) || b.ca - a.ca);
  /** 마우스를 제안 위에 올려 둔 동안은 사라지지 않는다 */
  let over = false;
  /** 제안을 받아들이면 무엇이 어떻게 바뀌는지. 마우스를 올리면 펼쳐지고, 손가락으로 쓰는 화면에서는 늘 보인다 */
  function willChange(k: Tip): string {
    const row = (n: string, a: string, b: string, why = '', p = '') => `<li>${p}<span><small>${n}</small><s>${a}</s><i>→</i><b>${b}</b>${why ? `<em>${why}</em>` : ''}</span></li>`, L: string[] = [];
    if (k.sub) { const o = mine.ps.find((p) => p.d.id === k.sub!.o), i = mine.bench.find((d) => d.id === k.sub!.i); if (o && i) L.push(row(`${o.role} 교체`, esc(shortName(o.d)), esc(shortName(i)), `체력 ${Math.round(o.energy)}% 대신 새 선수가 들어갑니다. 전술은 그대로입니다.`)); }
    if (k.tac) {
      const t = pend ?? mine.tac, N = k.tac; if (t.mentality !== N.mentality) L.push(row('성향', MENT[t.mentality - 1], MENT[N.mentality - 1], MDESC[N.mentality - 1]));
      for (const q of TILES) { const a = valOf(t, q.path), b = valOf(N, q.path); if (a !== b) L.push(row(q.name, labelOf(q, a), labelOf(q, b), q.opts.find((o) => o[0] === b)?.[2], pic(q.path, b))); }
      mine.ps.forEach((p, i) => { const a = roleIn(t, 'out', i, p.d.id), b = roleIn(N, 'out', i, p.d.id); if (a[0] !== b[0]) L.push(row(`${esc(shortName(p.d))}, 공 미소유 시 역할`, a[1].name, b[1].name, b[1].desc)); });
    }
    return L.length ? `<div class="pv"><small class="ph">받아들이면 바뀌는 것</small><ul>${L.join('')}</ul></div>` : '';
  }
  /** 수석코치가 필요한 순간에만 말을 건다. 누르면 그대로 적용한다 */
  let tipSum = 0;
  function advice() {
    /** 이미 바꿨거나 교체 대기에 올린 선수에 대한 조언은 거둔다 */ const subGone = (q: { o: number; i: number }) => !mine.ps.some((p) => p.d.id === q.o && !p.off) || mine.wait.some((w) => w.o === q.o || w.i === q.i);
    const el = $('#tip'), now = performance.now(), sum = m.sides[0].st.goals + m.sides[1].st.goals; if (sum !== tipSum) { tipSum = sum; held = null; if (tip && (tip as { k?: string }).k !== 'hello') { tip = null; el.hidden = true; } } // 점수가 바뀌면 그 전 상황을 보고 한 조언은 거둔다
    if (tip && ((now > tipEnd && !cen && !over) || (tip.sub && subGone(tip.sub)) || inRoom || m.over)) { tip = null; el.hidden = true; }
    if (tip || inRoom || paused || cen || m.dead?.kind === 'var' || room?.pause) return;
    if (!store('tl-seen') && !skipping && m.t > 20) { // 처음 온 사람에게 한 번만
      store('tl-seen', '1'); tip = { k: 'hello' } as unknown as Tip; tipEnd = now + 25000;
      el.innerHTML = `<b>첫 경기 안내</b><p>위쪽 버튼으로 경기 중에도 전술을 바꿀 수 있습니다. 선수를 누르면 정보가 나옵니다. ${innerWidth > 1020 ? '속도와 보기 방식은 경기장 아래에서' : '속도와 보기 방식은 톱니바퀴에서'} 고릅니다. 관중 소리는 ${innerWidth > 600 ? '오른쪽 위 스피커' : '톱니바퀴'}에서 켜고 줄입니다.</p><div><button class="on">알겠습니다</button></div>`; el.hidden = false; el.querySelector('button')!.onclick = () => { tip = null; el.hidden = true; }; return;
    }
    if (!held || m.t - held.t > 480) { const k = coach.look(m); held = k && { k, t: m.t }; } // 건너뛰는 중에 떠오른 말은 다음 장면에서 한다
    if (!held || skipping || m.party) return; const k = held.k; held = null; if (k.sub && (!m.canSub(mine) || subGone(k.sub))) return; tip = k; tipEnd = now + 14000;
    el.onpointerenter = () => { over = true; }; el.onpointerleave = () => { over = false; tipEnd = Math.max(tipEnd, performance.now() + 4000); }; over = false;
    el.innerHTML = `<b>수석코치</b><p>${esc(k.text)}</p>${willChange(k)}<div><button class="on" data-do="1">${esc(k.label)}</button><button data-do="0">그대로 두기</button></div>`; el.hidden = false;
    el.querySelectorAll<HTMLElement>('[data-do]').forEach((b) => (b.onclick = () => { if (b.dataset.do === '1' && tip) { if (tip.sub) act({ k: 'sub', ...tip.sub }); else if (tip.tac) { if (link) pend = tip.tac; act({ k: 'tac', tac: tip.tac, note: tip.label }); } } tip = null; el.hidden = true; side(); }));
  }
  /** 골은 축구공, 도움은 축구화, 부상은 적십자. 둘 이상이면 옆에 숫자를 붙인다 */
  const MARK = {
    g: ['골', '<circle cx="10" cy="10" r="8.6" fill="#fff" stroke="#0a0f1a" stroke-width="1.6"/><path d="M10 6.300l3.500 2.550-1.350 4.100h-4.300L6.500 8.850zM10 1.600l2.300 1.500L10 4.500 7.700 3.100zM18 8.200l.300 3-2.300 1.200-.900-2.500zM2 8.200l-.300 3L4 12.400l.900-2.500zM14.900 16.800l-2.700 1.300-.300-2.300 2.300-1.300zM5.100 16.800l2.700 1.300.300-2.300-2.300-1.300z" fill="#0a0f1a"/>'],
    a: ['도움', '<path d="M2.200 4.200c1.700 1 3.900 1 5.300-.4l4 4.600c1.600 1.500 6.900 1.500 7.300 4.700v1.700H1.600c-.900-3.300-.400-7.300.6-10.600z" fill="#fff" stroke="#0a0f1a" stroke-width="1.500" stroke-linejoin="round"/><path d="M8.300 7.900l1.700-1.500M10 9.800l1.600-1.500M3.200 15.300v2.500M7 15.300v2.500M12.600 15.300v2.500M16.600 15.300v2.500" stroke="#0a0f1a" stroke-width="1.700" stroke-linecap="round"/>'],
    s: ['교체', '<path d="M6 17V4M2.500 7.500L6 3.500l3.500 4" fill="none" stroke="#35d07f" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 3v13M10.500 12.500l3.500 4 3.500-4" fill="none" stroke="#ff6b57" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>'],
    h: ['부상', '<rect x="1.500" y="1.500" width="17" height="17" rx="3.500" fill="#fff" stroke="#0a0f1a" stroke-width="1.400"/><path d="M10 5v10M5 10h10" stroke="#d0312d" stroke-width="4"/>'],
  } as const;
  const badge = (k: keyof typeof MARK, n: number) => (n > 0 ? `<i class="mk ${k}" role="img" aria-label="${MARK[k][0]}${k === 'h' ? '' : ` ${n}`}" title="${MARK[k][0]}${k === 'h' ? '' : ` ${n}`}"><svg viewBox="0 0 20 20" aria-hidden="true">${MARK[k][1]}</svg>${n > 1 && k !== 'h' ? n : ''}</i>` : '');
  /** VAR로 취소된 골 */
  const undone = () => new Set(m.events.filter((e) => e.kind === 'var' && e.text.startsWith('골 취소')).map((e) => m.events.slice(0, m.events.indexOf(e)).findLast((q) => q.kind === 'goal')));
  /** 득점자 이름. 자책골은 넣은 수비수 이름으로 적는다 */
  const hitBy = (e: Ev) => { const D = m.sides[e.own ? 1 - e.team : e.team].data.players.find((x) => x.id === (e.own ?? e.p)); return D ? shortName(D) + (e.own ? ' (자책골)' : '') : ''; };
  /** 장면 글 앞에 붙는 표시 */
  const evIcon = (k: string) => (k === 'yellow' || k === 'red' ? `<i class="cd ${k}"></i>` : k === 'var' ? '<b class="vr">VAR</b>' : k === 'goal' ? badge('g', 1) : k === 'sub' ? badge('s', 1) : k === 'injury' ? badge('h', 1) : '');
  /** 점수 아래 득점자와 시각. 한 선수의 골은 한 줄에 모은다 */
  /** 경기 결과를 그림 한 장으로. 폰에서는 바로 공유하고, 공유가 안 되는 브라우저에서는 저장하거나 복사한다 */
  async function showCard() {
    document.querySelector('#rcv')?.remove(); const off = undone(), [A, B] = m.sides.map((s) => s.st), K = kits(), share = (x: number, y: number) => (x + y ? x / (x + y) : 0.5), po = Math.round(100 * share(A.poss, B.poss)), top = m.sides.flatMap((s) => s.ps).sort((a, b) => b.rating - a.rating)[0];
    const by = (t: number) => { const w = new Map<string, string[]>(); for (const e of m.events) if (e.kind === 'goal' && e.team === t && !off.has(e)) w.set(hitBy(e), [...(w.get(hitBy(e)) ?? []), `${clockOf(e.t, e.h)}'`]); return [...w].map(([n, l]) => `${n} ${l.join(' ')}`); };
    const H = pasts().filter((p) => link && p.who === oppName()), line = `${TEAMS[0].name} ${A.goals} : ${B.goals} ${TEAMS[1].name}`, row = (n: string, x: number, y: number, w: (v: number) => string = String): [string, string, string, number] => [n, w(x), w(y), Math.max(0.03, Math.min(0.97, share(x, y)))];
    const v = await resultCard({ names: [TEAMS[0].name, TEAMS[1].name], cols: [cc(0), cc(1)], kits: [shirt(0, K[0]), shirt(0, K[1])], score: [A.goals, B.goals], scorers: [by(0), by(1)], bars: [row('점유율', po, 100 - po, (x) => x + '%'), row('기대 득점', A.xg, B.xg, (x) => x.toFixed(2)), row('슛', A.shots, B.shots), row('패스', A.passes, B.passes)], shots: m.shotLog, best: `오늘의 선수 ${shortName(top.d)}, 평점 ${top.rating.toFixed(1)}`, tag: link ? '친구와 한 판' : derby(TEAMS[0].id, TEAMS[1].id) || '전술 짜서 한 판', sub: H.length ? `${oppName()} 감독과 통산 ${sumUp(H)}` : `${TEAMS[me].name} ${mine.tac.base}, ${isBase() ? '기본 전술' : '직접 짠 전술'}`, host: location.host });
    const blob = await new Promise<Blob | null>((ok) => v.toBlob(ok, 'image/png')); if (!blob) return toast('이미지를 만들지 못했습니다.');
    const url = URL.createObjectURL(blob), file = new File([blob], 'GAMEPLAN-결과.png', { type: 'image/png' }), can = matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files: [file] }), clip = typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write, d = document.createElement('dialog');
    d.id = 'rcv'; d.className = 'invd rcb'; d.setAttribute('aria-label', '결과 이미지'); d.innerHTML = `<button class="x" data-x="1">닫기</button><h2>결과 이미지</h2><img src="${url}" alt="${esc(line)}"><div class="two">${can ? '<button class="on" data-s="1">공유하기</button>' : clip ? '<button class="on" data-c="1">이미지 복사</button>' : ''}<a href="${url}" download="GAMEPLAN-결과.png">이미지 저장</a></div>`;
    app.append(d); d.showModal(); d.onclose = () => { d.remove(); URL.revokeObjectURL(url); }; d.onclick = (e) => { if (e.target === d || (e.target as HTMLElement).dataset.x) d.close(); };
    const sh = d.querySelector<HTMLElement>('[data-s]'), cp = d.querySelector<HTMLElement>('[data-c]'); if (sh) sh.onclick = () => void navigator.share({ files: [file], text: `${line}. 너도 한 판 해 봐. ${location.origin}` }).catch(() => {});
    if (cp) cp.onclick = () => void navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(() => { cp.textContent = '복사했습니다'; }, () => { cp.textContent = '저장을 눌러 주세요'; });
  }
  function scorers() {
    const off = undone(), L = m.events.filter((e) => e.kind === 'goal' && !off.has(e)); if (!L.length) return '';
    const team = (t: number) => { const by = new Map<string, string[]>(); for (const e of L) if (e.team === t) by.set(hitBy(e), [...(by.get(hitBy(e)) ?? []), `${clockOf(e.t, e.h)}'`]); return [...by].map(([n, w]) => { return `<p>${esc(n)} <span>${w.join(', ')}</span></p>`; }).join(''); };
    return `<div class="scr"><div>${team(0)}</div>${badge('g', 1)}<div>${team(1)}</div></div>`;
  }
  /** 카드 폭에 다 안 들어가는 긴 이름은 조금 작게 쓴다 */
  const long = (d: PlayerData) => ([...shortName(d)].length > 5 ? ' class="ln"' : '');
  function squadBar() {
    const sb = app.querySelector<HTMLElement>('#sb'); if (!sb) return; const L = subsView ? benchLine() : [], X = inLine(), key = [subsView, wide, incoming, view.selected, mine.subs, m.canSub(mine), mine.wins, mine.wait.map((q) => q.o + '.' + q.i).join('/'), ...(subsView ? L.map((d) => d.id) : X.map((p) => `${p.d.id}${p.rating.toFixed(1)}${p.energy >> 2}${p.cards}${p.off}${p.hurt}${p.goals}/${p.assists}${p.role}`))].join(); if (key === sbKey) return; sbKey = key;
    const heart = (v: number) => `<svg class="ht" viewBox="0 0 24 22" aria-label="체력 ${Math.round(v)}%"><path d="M12 21C4 14.500 1 11 1 7a5.500 5.500 0 0 1 11-1.500A5.500 5.500 0 0 1 23 7c0 4-3 7.500-11 14z" fill="${v > 79 ? '#21c063' : v > 67 ? '#b9c832' : v > 56 ? '#f0a020' : '#e0452e'}"/><path d="M4 10h4l2-3 3 6 2-3h5" fill="none" stroke="#0c1220" stroke-width="1.600"/></svg>`, inn = incoming ? mine.bench.find((d) => d.id === incoming) : null;
    const wd = sb.offsetWidth; sb.className = 'squad' + (wide ? '' : ' slim') + (subsView ? ' subs2' : '') + (innerWidth > 900 && wd >= 1400 ? ' low' : '') + (wd < 1650 ? ' mini' : '') + (innerWidth > 900 && wd < 1000 ? ' tiny' : '') + (!subsView && X.some((p) => p.goals || p.assists || p.hurt || p.cards) ? ' mkd' : ''); sb.style.setProperty('--n', String(subsView ? Math.max(11, L.length) : 11));
    sb.innerHTML = `<div class="sq0"><button id="sw0" aria-expanded="${wide}">선수단 ${wide ? '접기' : '펼치기'}</button><span>교체 ${mine.subs}명 남음<i>${[1, 2, 3, 4, 5].map((k) => `<u${k > mine.subs ? ' class="x"' : ''}></u>`).join('')}</i></span><span title="경기가 멈췄을 때 여러 명을 바꿔도 한 번으로 칩니다. 하프타임 교체는 횟수에 들어가지 않습니다.">기회 ${mine.wins}번 남음<i>${[1, 2, 3].map((k) => `<u${k > mine.wins ? ' class="x"' : ''}></u>`).join('')}</i></span><label class="swt"><input type="checkbox" id="sv" ${subsView ? 'checked' : ''}><em></em>후보 보기</label></div>${subsView ? L.map((d) => `<button class="pc" data-inn="${d.id}" ${m.canSub(mine) ? '' : 'disabled'}><small style="background:${tone(CODE[d.sub] ?? 'CM')}" title="${POS[d.sub] ?? d.sub}">${CODE[d.sub] ?? 'CM'}</small>${shirt(d.no, kits()[d.sub === 'Goalkeeper' ? me + 2 : me])}<b${long(d)}>${esc(shortName(d))}</b>${star(d.ca)}<span><em class="b${CONDS.indexOf(condName(condition(d, m.salt)))}">${condName(condition(d, m.salt))}</em></span></button>`).join('')
      : X.map((p) => `<button class="pc${view.selected === p.d.id ? ' sel' : ''}${p.off ? ' gone' : ''}${inn ? ' pickout' : ''}" data-pc="${p.d.id}"><small style="background:${tone(p.role)}">${p.role}</small>${sleeve(p, me)}<b${long(p.d)}>${esc(shortName(p.d))}</b><span>${heart(p.energy)}<em class="${p.rating >= 7.3 ? 'hi' : p.rating < 6.2 ? 'lo' : ''}">${p.rating.toFixed(1)}</em></span>${p.cards ? `<i class="cd ${p.off ? 'red' : 'yellow'}"></i>` : ''}${mine.wait.some((q) => q.o === p.d.id) ? '<i class="wt">교체 대기</i>' : ''}<i class="mks">${badge('g', p.goals)}${badge('a', p.assists)}${badge('h', p.hurt ? 1 : 0)}</i></button>`).join('')}${inn ? `<p class="inn">${esc(inn.name)} 투입: 나올 선수를 누르세요. <button id="ix">취소</button></p>` : subsView ? `<p class="inn info">${m.canSub(mine) ? '넣을 선수를 누르고, 이어서 뺄 선수를 누르세요. 경기가 멈추면 바뀝니다.' : '더 교체할 수 없습니다.'}</p>` : ''}`;
    sb.querySelector<HTMLElement>('#sw0')!.onclick = () => { wide = !wide; squadBar(); }; sb.querySelector<HTMLInputElement>('#sv')!.onchange = (e) => { subsView = (e.target as HTMLInputElement).checked; incoming = 0; squadBar(); };
    sb.querySelectorAll<HTMLElement>('[data-inn]').forEach((b) => (b.onclick = () => { incoming = Number(b.dataset.inn); subsView = false; squadBar(); })); const ix = sb.querySelector<HTMLElement>('#ix'); if (ix) ix.onclick = () => { incoming = 0; squadBar(); };
    sb.querySelectorAll<HTMLElement>('[data-pc]').forEach((b) => (b.onclick = () => { const id = Number(b.dataset.pc); if (incoming) { const i = incoming; incoming = 0; bring(id, i); return; } const same = view.selected === id && open && tab === 'sq'; view.selected = same ? null : id; tab = 'sq'; open = !same; side(); }));
  }
  /** 준비 화면의 선수 배치: 자리, 두 국면의 역할, 어울리는 정도, 선수. 후보는 옆이나 아래에 이어진다 */
  function xiTab() {
    const fits = (p: P) => (['in', 'out'] as const).reduce((a, ph) => a + roleFit(p.d, ph, slotAt(p, ph), roleIn(mine.tac, ph, mine.ps.indexOf(p), p.d.id)[0]), 0) / 2, line = (p: P) => (/GK/.test(p.role) ? 0 : /B$/.test(p.role) ? 1 : /M$/.test(p.role) ? 2 : 3); let was = 0;
    return `<div class="xiw"><div class="xim"><table class="lin"><tr><th>선발</th><th class="ab">능력</th><th class="cn">컨디션</th><th>공 소유 시 역할</th><th>공 미소유 시 역할</th><th class="fco" title="역할에 중요한 능력치로 추정한 값">어울림</th></tr>${inLine().map((p) => { const l = line(p), top = l !== was; was = l; return `<tr data-row="${p.d.id}" class="${view.selected === p.d.id ? 'sel' : ''}${top ? ' brk' : ''}"><td><button class="pp" data-sel="${p.d.id}" title="능력치와 개인 지침">${img(p.d)}<i>${p.d.no || ''}</i><b>${esc(shortName(p.d))}</b></button></td><td class="ab">${star(p.d.ca)}</td><td class="cn">${cond(condName(p.cond))}</td><td>${roleBtn(p, 'in', slotAt(p, 'in'), true)}</td><td>${roleBtn(p, 'out', slotAt(p, 'out'), true)}</td><td class="fco">${stars(Math.max(1, Math.round(fits(p))), 'ftc')}</td></tr>`; }).join('')}</table><p class="note">노란 별은 선수의 능력, 초록 별은 지금 역할과 잘 맞는 정도입니다. 이름을 누르면 능력치가 나옵니다.</p></div>${benchHTML()}</div>`;
  }
  /** 주장과 세트피스 키커. 자리를 누르면 후보가 능력치 순으로 펼쳐진다 */
  let dutyOpen: Duty | '' = '';
  function dutyTab() {
    const foot = (p: P) => (p.d.foot === 'left' ? '왼발' : p.d.foot === 'both' ? '양발' : '오른발'), val = (p: P, k: Duty) => DUTIES[k].attrs.map(([a]) => `<span class="${p.d.attrs[a] >= 15 ? 'hi' : ''}">${KO[a]} <b>${p.d.attrs[a]}</b></span>`).join('');
    return `<h3>주장과 세트피스 키커</h3><div class="duty">${(Object.keys(DUTIES) as Duty[]).map((k) => { const now = dutyOf(mine, k), base = usual(mine, k), can = mine.ps.filter((p, i) => !p.off && (i || k === 'cap')).sort((a, b) => dutyScore(b, k) - dutyScore(a, k)); return `<section class="${dutyOpen === k ? 'open' : ''}"><button data-du="${k}" aria-expanded="${dutyOpen === k}">${img(now.d)}<span><small>${DUTIES[k].name}</small>${now.d.no} ${esc(shortName(now.d))}</span><em>${foot(now)}${val(now, k)}</em>${ICON.dn}</button>${dutyOpen === k ? `<p class="note">${DUTIES[k].note}</p>${can.map((p, i) => `<button class="cnd1${p === now ? ' on' : ''}" data-dp="${p.d.id}"><b>${p.d.no}</b><span>${esc(shortName(p.d))}${p === base ? '<i>원래 순서</i>' : ''}${i === 0 ? '<i class="best">능력치 1위</i>' : ''}</span><em>${foot(p)}${val(p, k)}</em></button>`).join('')}` : ''}</section>`; }).join('')}</div>${mine.tac.duty && Object.keys(mine.tac.duty).length ? '<button id="dr">원래 순서로 되돌리기</button>' : ''}<p class="note">고르지 않으면 올 시즌 실제 순서를 따릅니다. 맡은 선수가 교체되면 다음 순서의 선수가 맡습니다.</p>`;
  }
  /** 준비 화면의 후보. 선수를 고른 상태면 그 자리에 어울리는 순서로 먼저 보여준다 */
  const cond = (c: string) => `<em class="cd2 b${CONDS.indexOf(c)}" title="컨디션">${c}</em>`;
  function benchHTML() {
    const sp = mine.ps.find((p) => p.d.id === view.selected), gk = sp && mine.ps.indexOf(sp) === 0, L = benchLine().filter((d) => !sp || (d.sub === 'Goalkeeper') === gk), sc = (d: PlayerData) => d.ca * fit(d, sp!.role), best = sp ? [...L].filter((d) => fit(d, sp.role) > 0.55).sort((a, b) => sc(b) - sc(a)).slice(0, 4) : [], G: [string, PlayerData[]][] = ([['골키퍼', /GK/], ['수비', /B$/], ['미드필더', /M$/], ['공격', /W$|ST/]] as [string, RegExp][]).map(([n, q]) => [n, L.filter((d) => !best.includes(d) && q.test(CODE[d.sub] ?? 'CM'))]); if (best.length) G.unshift([`${CELL[sp!.role]}에 어울리는 후보`, best]);
    return `<div class="bnc"><h3>${sp ? `${esc(shortName(sp.d))} 대신 뛸 선수` : '후보'} <small>${L.length}명</small></h3><p class="note">${sp ? '누르면 바로 바뀝니다.' : '선수 위로 끌어 놓으면 바뀝니다.'}</p>${G.map(([n, l], i) => { return l.length ? `<section${best.length && !i ? ' class="best"' : ''}><h4>${n}</h4>${l.map((d) => { const c = condName(condition(d, m.salt)); return `<button class="bc" data-b="${d.id}"><i class="ps" style="background:${tone(CODE[d.sub] ?? 'CM')}" title="${POS[d.sub] ?? d.sub}">${CODE[d.sub] ?? 'CM'}</i>${img(d)}<b>${esc(shortName(d))}</b>${star(d.ca)}${cond(c)}</button>`; }).join('')}</section>` : ''; }).join('')}</div>`;
  }
  /** 경기 중 전술판 옆의 교체 칸: 후보를 누르고 전술판의 선수를 누르거나, 끌어다 놓는다. 먼저 선수를 골라도 된다 */
  function subPanel(sp?: P) {
    const gk = sp && mine.ps.indexOf(sp) === 0, inn = mine.bench.find((d) => d.id === incoming), can = m.canSub(mine), L = benchLine().filter((d) => !sp || (d.sub === 'Goalkeeper') === gk), sc = (d: PlayerData) => d.ca * fit(d, sp!.role); if (sp) L.sort((a, b) => sc(b) - sc(a));
    return `<div class="bnc sbp"><h3>선수 교체 <small>${mine.subs - mine.wait.length}명, 기회 ${mine.wins}번 남음</small></h3>${waitHTML()}<p class="note${inn || sp ? ' go' : ''}">${!can ? '더 교체할 수 없습니다.' : inn ? `<b>${esc(shortName(inn))}</b> 투입: 전술판에서 뺄 선수를 누르세요.` : sp ? `<b>${esc(shortName(sp.d))}</b> 대신 넣을 선수를 누르세요.` : '넣을 선수를 누르고, 전술판에서 뺄 선수를 누르세요.'}</p>${L.map((d) => `<button class="bc${d.id === incoming ? ' on' : ''}" data-b="${d.id}" ${can ? '' : 'disabled'}><i class="ps" style="background:${tone(CODE[d.sub] ?? 'CM')}" title="${POS[d.sub] ?? d.sub}">${CODE[d.sub] ?? 'CM'}</i><span><b>${esc(shortName(d))}</b>${star(d.ca)}</span><em class="cd2 b${CONDS.indexOf(condName(condition(d, m.salt)))}" title="컨디션 ${condName(condition(d, m.salt))}"></em></button>`).join('')}</div>`;
  }
  function bindBench(root: HTMLElement) {
    root.querySelectorAll<HTMLElement>('[data-b]').forEach((b) => {
      const id = Number(b.dataset.b); let ghost: HTMLElement | null = null, sx = 0, sy = 0; const spot = (e: PointerEvent) => document.elementsFromPoint(e.clientX, e.clientY).map((q) => q.closest<HTMLElement>('.tb .pl,[data-row]')).find(Boolean);
      b.onpointerdown = (e) => { sx = e.clientX; sy = e.clientY; if (e.pointerType === 'mouse') { e.preventDefault(); b.setPointerCapture(e.pointerId); } };
      b.onpointermove = (e) => { if (!b.hasPointerCapture(e.pointerId)) return; if (!ghost && Math.hypot(e.clientX - sx, e.clientY - sy) < 6) return; if (!ghost) { ghost = b.cloneNode(true) as HTMLElement; ghost.className = 'ghost bc'; document.body.append(ghost); } ghost.style.transform = `translate(${e.clientX + 8}px,${e.clientY + 8}px)`; app.querySelectorAll('.drop').forEach((q) => q.classList.remove('drop')); spot(e)?.classList.add('drop'); };
      b.onpointerup = (e) => { const g = ghost; ghost?.remove(); ghost = null; if (g) { const o = spot(e); if (o) bring(Number(o.dataset.id ?? o.dataset.row), id); else side(); } else if (stage === 'play') { if (!m.canSub(mine)) return toast('더 교체할 수 없습니다.'); const s = view.selected, p = mine.ps.find((q) => q.d.id === s && !q.off); if (p && !mine.wait.some((q) => q.o === s)) { incoming = 0; view.selected = null; pop = null; bring(p.d.id, id); } else { incoming = incoming === id ? 0 : id; view.selected = null; pop = null; side(); } } else if (view.selected) bring(view.selected, id); }; b.onpointercancel = () => { ghost?.remove(); ghost = null; };
    });
  }
  function playerTab() {
    const id = view.selected, t = m.sides.findIndex((s) => s.ps.some((p) => p.d.id === id)), p = t >= 0 ? m.sides[t].ps.find((q) => q.d.id === id)! : null;
    if (!p) return `<h3>뛰는 선수</h3><div class="list">${inLine().map((q) => `<button data-sel="${q.d.id}">${img(q.d)}<span>${esc(q.d.name)} <small style="color:var(--dim)">${q.role}${q.off ? ' 퇴장' : ''}</small></span>${stage === 'prep' ? `<span>${star(q.d.ca)}</span><span>${condName(q.cond)}</span>` : `<span>${q.hurt ? '부상 ' : ''}${q.rating.toFixed(1)}</span><span class="en" title="체력 ${Math.round(q.energy)}"><i class="${q.energy < 60 ? 'low' : ''}" style="width:${q.energy}%"></i></span>`}</button>`).join('')}</div><p class="note">선수를 누르면 능력치, 개인 지침, 교체가 나옵니다. 경기장에서 눌러도 됩니다.</p>`;
    const d = p.d, age = Math.floor((Date.parse('2027-01-01') - Date.parse(d.dob)) / 31557600000), ins = mine.tac.players[d.id] ?? noIns();
    const tri = (path: string, name: string, w: string[], v: number) => `<div class="row"><span>${name}</span><div class="seg" data-ins="${path}">${w.map((x, i) => `<button data-v="${i - 1}" class="${i - 1 === v ? 'on' : ''}">${x}</button>`).join('')}</div></div>`;
    const list = (n: string, ks: readonly (keyof typeof KO)[]) => `<h3>${n}</h3><div class="attrs">${ks.map((k) => `<div><span>${KO[k]}</span><span class="${d.attrs[k] >= 16 ? 'hi' : d.attrs[k] <= 7 ? 'lo' : ''}">${d.attrs[k]}</span></div>`).join('')}</div>`;
    const bench = (stage === 'prep' ? rest().filter((b) => (b.sub === 'Goalkeeper') === (p.role === 'GK')) : benchLine().filter((b) => (b.sub === 'Goalkeeper') === (mine.ps[0] === p))).sort((a, b) => b.ca * fit(b, p.role) - a.ca * fit(a, p.role)).slice(0, stage === 'prep' ? 9 : 6);
    const tr = traitsOf(d);
    /** 뛸 수 없는 부상: 왜 멈췄는지와 바꿀 선수를 맨 위에 둔다 */
    const held1 = stage === 'play' && t === me ? waits().find((q) => q.o.id === d.id) : undefined, out = held1 ? `<div class="hurtb wtb"><b>${esc(shortName(held1.i))} 선수와 교체를 기다립니다</b><p>공이 나가거나 휘슬이 불려 경기가 멈추면 바뀝니다.</p>${waitHTML()}</div>` : stage === 'play' && t === me && p.hurt === 2 && !p.off && m.canSub(mine) ? `<div class="hurtb"><b>${esc(shortName(d))} 부상, 교체가 필요합니다</b><p>${link ? '경기는 계속됩니다.' : '경기를 멈췄습니다.'} 넣을 선수를 누르면 치료가 끝나는 대로 들어갑니다.</p><div class="list">${bench.slice(0, 3).map((b) => `<button data-fix="${b.id}">${img(b)}<span>${esc(b.name)}</span><span>${star(b.ca)}</span><span>투입</span></button>`).join('')}</div></div>` : '';
    return `${out}<button data-back="1">${stage === 'prep' ? '선수 배치로' : '전술판으로'}</button><div class="card" style="margin-top:10px">${img(d)}<div><b>${esc(d.name)}</b><br>${d.no}번, ${age}세, ${d.h}cm, ${d.foot === 'left' ? '왼발' : d.foot === 'both' ? '양발' : '오른발'}<br>능력 ${numbers ? d.ca : star(d.ca)}, 잠재력 ${numbers ? `${d.paMin}~${d.paMax}` : star(d.paMin) + (star(d.paMin) === star(d.paMax) ? '' : ' ~ ' + star(d.paMax))}<br>${stage === 'prep' ? `컨디션 ${condName(p.cond)}` : `체력 ${Math.round(p.energy)}%, 사기 ${moodName(p.mood)}, 평점 ${p.rating.toFixed(1)}${p.goals || p.assists ? ` <span class="mkr">${badge('g', p.goals)}${badge('a', p.assists)}</span>` : ''}`}${p.hurt ? `<br><b class="up">${p.hurt === 2 ? '부상: 더 뛸 수 없음' : '부상: 참고 뛰는 중'}</b>` : ''}</div></div>${tr.length ? `<h3>특성 (추정)</h3>${tr.map((k) => `<p class="note"><b>${TRAITS[k].name}</b> ${TRAITS[k].desc}</p>`).join('')}` : ''}<p class="note"><button id="num">${numbers ? '능력을 별로 보기' : '능력을 숫자로 보기'}</button></p>
    ${t === me && !p.off ? `${stage === 'play' ? tacticTab('board') : ''}${p.role === 'GK' ? '' : `<h3>역할</h3>${rolePanel(p)}<h3>공 소유 시 지침</h3>${tri('in.forward', '위치', ['뒤에 남기', '팀 전술대로', '앞으로 올라가기'], ins.in.forward)}${tri('in.wide', '좌우', ['안으로', '팀 전술대로', '넓게'], ins.in.wide)}${tri('in.dribble', '드리블', ['적게', '보통', '많이'], ins.in.dribble)}${tri('in.shoot', '슛', ['적게', '보통', '많이'], ins.in.shoot)}${tri('in.risk', '패스', ['안전하게', '보통', '모험적으로'], ins.in.risk)}
    <h3>공 미소유 시 지침</h3>${tri('out.press', '압박', ['덜 나가기', '보통', '더 나가기'], ins.out.press)}${tri('out.drop', '수비 가담', ['앞에 남기', '보통', '깊게 내려오기'], ins.out.drop)}<div class="row"><span>전담 마크</span><select id="mk"><option value="">없음</option>${m.sides[opp].ps.slice(1).map((q) => `<option value="${q.d.id}" ${ins.out.mark === q.d.id ? 'selected' : ''}>${esc(q.d.name)}</option>`).join('')}</select></div>`}
    <h3>${stage === 'prep' ? '선발 바꾸기' : `교체 (${mine.subs}명, 기회 ${mine.wins}번 남음)`}</h3><div class="list">${bench.map((b) => `<button data-in="${b.id}" ${stage === 'prep' || m.canSub(mine) ? '' : 'disabled'}>${img(b)}<span>${esc(b.name)}</span><span>${star(b.ca)}</span><span>${stage === 'prep' ? condName(condition(b, m.salt)) : '투입'}</span></button>`).join('')}</div>` : ''}
    ${d.sub === 'Goalkeeper' ? list('골키퍼', GKS) : list('기술', TECH)}${list('정신', MENTAL)}${list('신체', PHYS)}`;
  }
  const segNum = (g: Segment) => { const min = Math.max(0.1, ((g === mine.seg ? m.t : g.to) - g.from) / 60); return { min, rows: [['수비선 높이(m)', g.line / (g.outN || 1), 1], ['공격 시 폭(m)', g.width / (g.inN || 1), 1], ['압박 거리(m)', g.press / (g.outN || 1), 1], ['상대와의 간격(m)', g.mark / (g.outN || 1), 1], ['평균 패스 길이(m)', g.passes.reduce((a, p) => a + Math.hypot(p.tx - p.x, p.ty - p.y), 0) / (g.passes.length || 1), 1], ['패스 성공률(%)', (100 * g.passes.filter((p) => p.ok).length) / (g.passes.length || 1), 0], ['공 뺏은 높이(m)', g.regains.reduce((a, p) => a + p[0], 0) / (g.regains.length || 1), 1], ['10분당 슈팅', (g.shots / min) * 10, 1], ['10분당 기대 득점', (g.xg / min) * 10, 2]] as [string, number, number][] }; };
  /** 내가 내린 지시마다 앞뒤의 기회를 견준다 */
  function orderList() {
    const L = orders(m.events, m.shotLog, me, m.t, m.half); if (!L.length) return ''; const W = { up: '늘어남', down: '줄어듦', same: '비슷함' };
    /** 들어온 선수가 실제로 한 일. 다음 지시 뒤에 한 것도 이 교체의 결과로 본다 */
    const did = (id: number) => { const p = mine.ps.find((q) => q.d.id === id); if (!p) return ''; const n = [p.goals ? `${p.goals}골` : '', p.assists ? `${p.assists}도움` : '', !p.goals && p.shots ? `슛 ${p.shots}번` : ''].filter(Boolean).join(' '); return `<span class="did${p.goals + p.assists ? ' up' : ''}">${esc(shortName(p.d))} <strong>${n || '공격 포인트 없음'}</strong>, 평점 ${p.rating.toFixed(1)}</span>`; };
    const row = (o: (typeof L)[number], w: 0 | 1) => { const d = o.dir![w], good = d === 'same' ? '' : (d === 'up') === !w ? 'up' : 'down'; if (o.goals[w] && d === 'down') return `<span>${w ? '상대' : '우리'} 기회는 줄었지만 <strong class="${w ? 'down' : 'up'}">${w ? '실점' : '골로 연결'}</strong> ${o.was[w].toFixed(2)}에서 ${o.now[w].toFixed(2)}</span>`; return `<span>${w ? '상대' : '우리'} 기회 <strong class="${good}">${W[d]}</strong> ${o.was[w].toFixed(2)}에서 ${o.now[w].toFixed(2)}</span>`; };
    return `<h3>내 지시와 결과</h3><div class="ods">${L.map((o) => `<div><time>${clockOf(o.t, o.h)}'</time><b>${esc(o.text)}${o.more ? ` 외 ${o.more}개` : ''}</b>${o.goals[0] + o.goals[1] ? `<span class="gl2">이 지시 뒤 골: 우리 <strong>${o.goals[0]}</strong>, 상대 <strong>${o.goals[1]}</strong></span>` : ''}${o.inn.map(did).join('')}${o.dir ? row(o, 0) + row(o, 1) : o.goals[0] + o.goals[1] + o.inn.length ? '' : '<span>비교할 시간이 너무 짧습니다.</span>'}</div>`).join('')}</div><p class="note">숫자는 10분당 기대 득점입니다. 체력이나 상대 전술이 바뀐 영향도 함께 들어 있습니다.</p>`;
  }
  function compareTab() {
    const b = mine.seg, a = mine.segs.slice(0, -1).reverse().find((g) => g.to - g.from > 90), od = orderList();
    if (!a) return od || (m.over ? '<h3>이번 경기에서는 전술을 바꾸지 않았습니다</h3><p class="note">경기 중에 지침을 바꾸거나 선수를 교체하면 그 뒤의 골, 평점, 기대 득점이 여기에 나옵니다.</p>' : '') || `<h3>전술을 바꾸면 여기서 비교합니다</h3><p class="note">경기 중에 지침을 하나 바꾸고 3분쯤 기다려 보세요. 바꾸기 전과 후의 평균 위치, 패스, 공을 뺏은 곳을 비교해 드립니다.</p>`;
    const A = segNum(a), B = segNum(b), key = cmp === 'in' ? 'inPos' : 'outPos', na = cmp === 'in' ? a.inN : a.outN, nb = cmp === 'in' ? b.inN : b.outN;
    const av = (g: Segment, n: number, i: number) => [g[key][i][0] / (n || 1), g[key][i][1] / (n || 1)];
    const map = nb < 5 ? '' : mine.ps.map((p, i) => { if (!i) return ''; const [x0, y0] = av(a, na, i), [x1, y1] = av(b, nb, i); return `<circle cx="${x0}" cy="${y0}" r="2.2" fill="none" stroke="#fff" stroke-opacity=".7" stroke-dasharray="1 .8" stroke-width=".5"/><path d="M${x0} ${y0}L${x1} ${y1}" stroke="#ffe08a" stroke-width=".7"/>${dot(p, x1, y1)}`; }).join('');
    const mini = (g: Segment, n: string) => `<div><svg class="board" viewBox="-1 -6 107 79">${lines}${cmp === 'in' ? g.passes.slice(-90).map((p) => `<path d="M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${p.tx.toFixed(1)} ${p.ty.toFixed(1)}" stroke="${p.ok ? '#fff' : '#ff9d7a'}" stroke-opacity=".55" stroke-width=".5"/>`).join('') : g.regains.map((r) => `<circle cx="${r[0]}" cy="${r[1]}" r="1.6" fill="#ffe08a" fill-opacity=".8"/>`).join('')}</svg><span class="note">${n}</span></div>`;
    return `${od ? `${od}<h3>마지막 지시 앞뒤의 움직임</h3>` : ''}<div class="grp" style="margin-bottom:8px"><button data-cmp="in" class="${cmp === 'in' ? 'on' : ''}">공 소유 시</button><button data-cmp="out" class="${cmp === 'out' ? 'on' : ''}">공 미소유 시</button></div><svg class="board" viewBox="-1 -6 107 79">${lines}${map}</svg><p class="note">점선이 바꾸기 전, 색칠한 원이 바꾼 뒤의 평균 위치입니다.${B.min < 3 ? ' 바꾼 지 얼마 안 돼 더 지켜봐야 합니다.' : ''}</p>
    <h3>${cmp === 'in' ? '패스 (주황은 실패)' : '공을 뺏은 곳'}</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${mini(a, '바꾸기 전')}${mini(b, '바꾼 뒤')}</div>
    <table><tr><th></th><th>전 (${A.min.toFixed(0)}분)</th><th>후 (${B.min.toFixed(0)}분)</th><th>변화</th></tr>${A.rows.map(([n, v, f], i) => { const w = B.rows[i][1], d = w - v; return `<tr><td>${n}</td><td>${v.toFixed(f)}</td><td>${w.toFixed(f)}</td><td class="${Math.abs(d) > Math.abs(v) * 0.08 ? 'up' : ''}">${d >= 0 ? '+' : ''}${d.toFixed(f)}</td></tr>`; }).join('')}</table>`;
  }
  function side() {
    const was = spots(), bd = $('#bd'), top = bd.scrollTop, same = bd.dataset.t === tab + view.selected; 
    if (stage === 'prep') { $('#pb').innerHTML = tacticTab('board'); drawStrip(); } if (stage === 'play') { sbKey = ''; squadBar(); } app.querySelector('.game')!.classList.toggle('shut', stage === 'play' && !open); app.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', ((b as HTMLElement).dataset.tab === tab || (b.closest('.hud') && b.getAttribute('data-tab') === 'tac' && open) || (tab === 'sq' && (b as HTMLElement).dataset.tab === (stage === 'prep' ? 'xi' : 'tac'))) && (stage === 'prep' || open))); bd.innerHTML = tab === 'xi' ? xiTab() : tab === 'duty' ? dutyTab() : tab === 'ins' ? insTab() : tab === 'opp' ? oppView() : tab === 'sq' ? playerTab() : tacticTab(); if (tab === 'ins') bindTiles(bd); if (tab === 'opp') bindOpp(bd, side); if (tab === 'xi' || (stage === 'play' && tab === 'tac')) bindBench(bd); bindWait(bd); bd.dataset.t = tab + view.selected; bd.scrollTop = same ? top : 0; glide(was); locker(); if (stage === 'play') { drawMenu(); if (cen) drawCen(); }
    const all = stage === 'prep' ? app : bd;
    all.querySelectorAll<HTMLElement>('[data-ph]').forEach((b) => (b.onclick = () => { look = b.dataset.ph as typeof look; both = look === 'mix' || look === 'two'; phase = look === 'out' ? 'out' : 'in'; pop = null; side(); }));
    all.querySelectorAll<HTMLElement>('[data-zn]').forEach((b) => (b.onclick = () => { zone = b.dataset.zn as typeof zone; side(); }));
    bd.querySelectorAll<HTMLElement>('[data-ins] button').forEach((b) => (b.onclick = () => { const [g, k] = (b.parentElement as HTMLElement).dataset.ins!.split('.'), id = view.selected!, who = mine.ps.find((p) => p.d.id === id); if (!who) { toast('이미 교체된 선수입니다.'); return side(); } change((t) => { const n = (t.players[id] ??= noIns()); (n as unknown as Record<string, Record<string, number>>)[g][k] = Number(b.dataset.v); }, `${who.d.name} 개인 지침: ${b.textContent}`); }));
    const mk = bd.querySelector<HTMLSelectElement>('#mk'); if (mk) mk.onchange = () => { const id = view.selected!; change((t) => { (t.players[id] ??= noIns()).out.mark = mk.value ? Number(mk.value) : null; }, `전담 마크: ${mk.selectedOptions[0].text}`); };
    bd.querySelectorAll<HTMLElement>('[data-fix]').forEach((b) => (b.onclick = () => { bring(view.selected!, Number(b.dataset.fix)); { if (!link) paused = false; view.selected = null; tab = 'tac'; hurtOpen = false; open = innerWidth >= 1500; side(); if (innerWidth <= 900) scrollTo({ top: 0, behavior: 'smooth' }); } }));
    bd.querySelectorAll<HTMLElement>('[data-in]').forEach((b) => (b.onclick = () => { const id = Number(b.dataset.in); bring(view.selected!, id); }));
    bd.querySelectorAll<HTMLElement>('[data-mv]').forEach((b) => (b.onclick = () => { const [a, c] = b.dataset.mv!.split(',').map(Number); nudge(a, c); }));
    const sw = bd.querySelector<HTMLSelectElement>('#sw'); if (sw) sw.onchange = () => { swapTwo(view.selected!, Number(sw.value)); };
    const rs = all.querySelector<HTMLElement>('#rs'); if (rs) rs.onclick = () => change((t) => { if (both) t.pos = { in: {}, out: {} }; else t.pos[phase] = {}; }, '선수들을 대형대로 되돌립니다.');
    const more = bd.querySelector<HTMLElement>('[data-more]'); if (more) more.onclick = () => { tab = 'sq'; side(); };
    panes().forEach(drag); drawPop();
    const back = bd.querySelector<HTMLElement>('[data-back]'); if (back) back.onclick = () => { view.selected = null; tab = stage === 'prep' ? 'xi' : 'tac'; side(); };
    bd.querySelectorAll<HTMLElement>('[data-sel], svg:not(.tb) .pl').forEach((b) => ((b as HTMLElement).onclick = () => { view.selected = Number(b.dataset.sel ?? b.dataset.id) || null; tab = 'sq'; side(); }));
    bd.querySelectorAll<HTMLElement>('[data-xr]').forEach((b) => (b.onclick = () => { const id = Number(b.dataset.xr), ph = b.dataset.xp as 'in' | 'out'; if (again(id, ph, 'row')) return; pop = { id, ph, v: 'row' }; drawPop(); if (matchMedia('(hover:hover)').matches) app.querySelector<HTMLElement>('.rpop .rs .on')?.focus({ preventScroll: true }); }));
    bd.querySelectorAll<HTMLElement>('[data-du]').forEach((b) => (b.onclick = () => { dutyOpen = dutyOpen === b.dataset.du ? '' : (b.dataset.du as Duty); side(); }));
    bd.querySelectorAll<HTMLElement>('[data-dp]').forEach((b) => (b.onclick = () => { const k = dutyOpen as Duty, id = Number(b.dataset.dp), base = usual(mine, k).d.id === id; dutyOpen = ''; change((t) => { const d = { ...t.duty }; if (base) delete d[k]; else d[k] = id; if (Object.keys(d).length) t.duty = d; else delete t.duty; }, `${DUTIES[k].name}: ${mine.ps.find((p) => p.d.id === id)!.d.name}`); side(); }));
    const dr = bd.querySelector<HTMLElement>('#dr'); if (dr) dr.onclick = () => { change((t) => { delete t.duty; }, '주장과 키커를 원래 순서로 되돌립니다.'); side(); };
    const nb = bd.querySelector<HTMLElement>('#num'); if (nb) nb.onclick = () => { numbers = !numbers; side(); };
  }

  /** 전술판의 칸: 수비, 수비형 미드필더, 중앙, 공격형, 최전방 다섯 줄에 다섯 칸 */
  const ROWS = [0, 0.3, 0.53, 0.78, 1], COLS = [-0.88, -0.42, 0, 0.42, 0.88];
  const cellPos = (a: number, b: number): [number, number] => [a === 0 && Math.abs(COLS[b]) > 0.6 ? 0.06 : a === 4 && Math.abs(COLS[b]) > 0.6 ? 0.95 : ROWS[a], COLS[b]];
  const nearCell = (d: number, y: number) => { const k = (l: number[], v: number) => l.reduce((b, q, i) => (Math.abs(q - v) < Math.abs(l[b] - v) ? i : b), 0); return [k(ROWS, d), k(COLS, y)] as const; };
  const place = (i: number, c: [number, number]) => { const slot = roleAt(c[0], c[1]), nm = CELL[slot], ph = phase, id = mine.ps[i + 1].d.id, R = rolesNow(), was = R[ph][i + 1], key = roleFor(i, ph, c), job = (ph === 'in' ? IN_ROLES : OUT_ROLES)[groupOf(slot)][key]; R[ph][i + 1] = key;
    change((t) => { t.pos[ph][i] = c; if (key !== was) { t.roles = R; const own = t.players[id]; if (own) delete own[ph === 'in' ? 'inRole' : 'outRole']; } }, `${shortName(mine.ps[i + 1].d)}, ${ph === 'in' ? '공 소유 시' : '공 미소유 시'} ${nm} 자리로.`); if (key !== was) toast(`${shortName(mine.ps[i + 1].d)}: ${nm} 자리에 맞춰 역할을 '${job.name}'${/[가-힣]$/.test(job.name) && (job.name.charCodeAt(job.name.length - 1) - 0xac00) % 28 && (job.name.charCodeAt(job.name.length - 1) - 0xac00) % 28 !== 8 ? '으로' : '로'} 바꿨습니다`); };
  /** 이 선수를 이 칸에 이 역할로 놓았을 때 카드가 서는 곳. 역할을 안 주면 역할이 밀고 당기는 것을 뺀 칸 자체의 자리다 */
  const landing = (i: number, ph: 'in' | 'out', c: [number, number], key?: string) => {
    const t: Tactic = { ...mine.tac, pos: { ...mine.tac.pos, [ph]: { ...mine.tac.pos[ph], [i]: c } } }; if (key) { const id = mine.ps[i + 1].d.id, own = { ...t.players[id] }; delete own[ph === 'in' ? 'inRole' : 'outRole']; t.players = { ...t.players, [id]: own }; t.roles = { ...rolesNow(), [ph]: rolesNow()[ph].map((v, k) => (k === i + 1 ? key : v)) }; }
    const q = preview(t, ph, key ? -1 : i)[i], [x, y] = toBoard(q[0], q[1]); return [mid(x, 9, BW - 9), mid(y, 9.2, BH - 9.2)];
  };
  const landings = (i: number, ph: 'in' | 'out') => ROWS.flatMap((_, a) => COLS.map((_, b) => { const c = cellPos(a, b), [x, y] = landing(i, ph, c); return { key: `${a}.${b}`, c, x, y }; }));
  const rolesNow = () => { const f = (h: 'in' | 'out') => mine.ps.map((p, k) => roleIn(mine.tac, h, k, p.d.id)[0]); return { in: f('in'), out: f('out') }; };
  /** 놓은 칸에 맞는 역할. 지금 역할로도 그 근처에 서면 그대로 두고, 멀리 밀려나면 그 칸에 서는 역할 가운데 가장 잘 맞는 것으로 바꾼다 */
  const roleFor = (i: number, ph: 'in' | 'out', c: [number, number]) => {
    const slot = roleAt(c[0], c[1]), p = mine.ps[i + 1], now = rolesNow()[ph][i + 1], [x, y] = landing(i, ph, c), L = Object.keys((ph === 'in' ? IN_ROLES : OUT_ROLES)[groupOf(slot)]).map((k) => { const [u, v] = landing(i, ph, c, k); return { k, d: Math.hypot(u - x, v - y), f: roleFit(p.d, ph, slot, k) }; }), cur = L.find((q) => q.k === now);
    if (cur && cur.d <= 6) return now; const near = L.filter((q) => q.d <= 6).sort((q, w) => w.f - q.f || q.d - w.d); return (near[0] ?? L.sort((q, w) => q.d - w.d)[0]).k;
  };
  /** 한 칸 옮긴다. 그 자리에 다른 선수가 있으면 맞바꾼다 */
  function nudge(dr: number, dc: number) {
    const i = mine.ps.findIndex((p) => p.d.id === view.selected) - 1; if (i < 0 || look === 'mix') return; const sl = slotsOf(mine.tac, phase), [a, b] = nearCell(sl[i][1], sl[i][2]), na = Math.max(0, Math.min(4, a + dr)), nb = Math.max(0, Math.min(4, b + dc)); if (na === a && nb === b) return;
    const c = cellPos(na, nb), j = sl.findIndex((q, k) => k !== i && !mine.ps[k + 1].off && Math.abs(q[1] - c[0]) < 0.1 && Math.abs(q[2] - c[1]) < 0.2); if (j >= 0) { swapTwo(mine.ps[i + 1].d.id, mine.ps[j + 1].d.id); side(); } else place(i, c);
  }
  /** 전술판에서 끌어 옮기기. 끌지 않고 누르면 역할 창을 연다 */
  function drag(tb: SVGSVGElement) {
    const v = tb.dataset.v as Pane, ph = v === 'out' ? 'out' : 'in';
    if (v === 'mix') { // 혼합은 보여주기만 한다. 누르면 역할 창이 열리고, 끌려고 하면 어디서 옮기는지 알려준다
      tb.querySelectorAll<SVGGElement>('.pl').forEach((g) => (g.onclick = (e) => { const id = Number(g.dataset.id); if (incoming && stage === 'play') { const q = incoming; incoming = 0; pop = null; return bring(id, q); } const h = ((e.target as Element).closest('[data-r]') as SVGElement | null)?.dataset.r === 'out' ? 'out' : 'in'; if (again(id, h, v)) return; view.selected = id; pop = { id, ph: h, v }; side(); }));
      tb.onpointerdown = (e) => { e.preventDefault(); tb.onpointerup = (q) => { if (Math.hypot(q.clientX - e.clientX, q.clientY - e.clientY) < 16) return; const n = app.querySelector<HTMLElement>('.mixn'); n?.classList.remove('hit'); void n?.offsetWidth; n?.classList.add('hit'); }; }; return;
    }
    tb.querySelectorAll<SVGGElement>('.pl').forEach((g) => (g.onpointerdown = (e) => {
      e.preventDefault(); const id = Number(g.dataset.id), i = mine.ps.findIndex((p) => p.d.id === id) - 1, chip = ((e.target as Element).closest('[data-r]') as SVGElement | null)?.dataset.r as 'in' | 'out' | undefined; tb.append(g); g.setPointerCapture(e.pointerId); // 층을 먼저 올린다: 끄는 중에 노드를 옮기면 포인터 연결이 끊긴다
      const at = (q: PointerEvent) => { const c = new DOMPoint(q.clientX, q.clientY).matrixTransform(tb.getScreenCTM()!.inverse()); return [mid(c.x, 2, BW - 2), mid(c.y, 2, BH - 2)]; }, spot = where(v), from = spot[i + 1], [sx, sy] = at(e); let x = from[0], y = from[1], go = false; dragging = true;
      let land: ReturnType<typeof landings> = []; const here = () => land.reduce((p, q) => (Math.hypot(q.x - x, q.y - y) < Math.hypot(p.x - x, p.y - y) ? q : p));
      const target = () => { let b: SVGGElement | null = null, d = 9; spot.forEach((q, j) => { const n = Math.hypot(q[0] - x, q[1] - y); if (j && j !== i + 1 && !mine.ps[j].off && n < d) { d = n; b = tb.querySelector(`.pl[data-id="${mine.ps[j].d.id}"]`); } }); return b as SVGGElement | null; };
      g.onpointermove = (q) => { if (i < 0) return; const [px, py] = at(q); if (!go && Math.hypot(px - sx, py - sy) < 1.8) return; if (!go) { go = true; g.style.transition = 'none'; tb.querySelector('.cells')?.classList.add('mv'); land = landings(i, ph); for (const q of land) { const o = tb.querySelector(`.cell[data-c="${q.key}"]`)!, k = o.querySelector('circle')!, w = o.querySelector('text')!; k.setAttribute('cx', q.x.toFixed(1)); k.setAttribute('cy', q.y.toFixed(1)); w.setAttribute('x', q.x.toFixed(1)); w.setAttribute('y', (q.y + 1).toFixed(1)); } } x = px; y = py; /* 카드 가운데가 커서를 따라온다 */ g.style.transform = `translate(${x}px,${y}px)`; tb.querySelectorAll('.drop').forEach((o) => o.classList.remove('drop')); const tg = target(); tg?.classList.add('drop'); const h = here().key; tb.querySelectorAll<SVGElement>('.cell').forEach((o) => o.classList.toggle('on', !tg && o.dataset.c === h)); };
      g.onpointercancel = () => { dragging = false; side(); };
      g.onpointerup = () => {
        dragging = false; g.onpointermove = g.onpointerup = null; view.selected = id; if (look === 'two') phase = ph; if (!go) { if (incoming && stage === 'play') { const q = incoming; incoming = 0; pop = null; return bring(id, q); } if (!again(id, chip ?? ph, v)) pop = { id, ph: chip ?? ph, v }; return side(); } quiet = true; pop = null;
        const o = target(); if (o) { swapTwo(id, Number(o.dataset.id)); side(); return; }
        phase = ph; pin = { ph, id }; place(i, here().c);
      };
    }));
  }
  /** 카드 옆에 뜨는 역할 창. 고르면 바로 적용하고 닫는다 */
  function drawPop() {
    app.querySelector('.rpop')?.remove(); const i = mine.ps.findIndex((p) => p.d.id === pop?.id), p = mine.ps[i], row = pop?.v === 'row', host = pop && app.querySelector<Element>(row ? `[data-xr="${pop.id}"][data-xp="${pop.at ?? pop.ph}"]` : `.bw[data-v="${pop.v}"]`); if (!pop || !host || !p || p.off) { pop = null; return; }
    const ph = pop.ph, slot = slotAt(p, ph), now = roleIn(mine.tac, ph, i, p.d.id)[0], el = document.createElement('div'); el.className = 'rpop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `${shortName(p.d)} 역할 고르기`);
    el.innerHTML = `<div class="ph"><b>${p.d.no} ${esc(shortName(p.d))}</b><small>별은 이 선수와 어울리는 정도</small></div><div class="grp">${(['in', 'out'] as const).map((k) => `<button data-p="${k}" class="${k === ph ? 'on' : ''}">${k === 'in' ? '공 소유 시' : '공 미소유 시'}</button>`).join('')}</div><div class="rs">${Object.entries((ph === 'in' ? IN_ROLES : OUT_ROLES)[groupOf(slot)]).map(([k, d]) => `<button data-k="${k}" data-n="${d.name}" class="${k === now ? 'on' : ''}"><i style="background:${tone(slot)}">${codeOf(ph, k, slot)}</i><span><b>${d.name}</b>${stars(roleFit(p.d, ph, slot, k), 'ftc')}<small>${d.desc}</small></span></button>`).join('')}</div>${stage === 'play' ? '<button data-sb>이 선수 교체</button>' : ''}<button data-i>능력치, 개인 지침</button>`;
    app.append(el); const q = host.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, W1 = innerWidth, H1 = innerHeight; let x: number, y: number;
    if (W1 <= 900) el.classList.add('sheet'); else {
      if (row) { x = q.left; y = q.bottom + 4 + h < H1 ? q.bottom + 4 : q.top - 4 - h; } else { const [a, b] = where(pop.v as Pane)[i], cx = q.left + ((a + 1) / 102) * q.width, r = (10 / 102) * q.width; x = cx + r + w < W1 - 8 ? cx + r : cx - r - w; y = q.top + ((b + 1) / 120) * q.height - 60; }
      el.style.left = `${mid(x, 8, W1 - w - 8)}px`; el.style.top = `${mid(y, 8, Math.max(8, H1 - h - 8))}px`;
    }
    const on = el.querySelector<HTMLElement>('.rs .on'); if (on) { const rs = on.parentElement!; rs.scrollTop = on.offsetTop - rs.offsetTop - 60; }
    el.querySelector<HTMLElement>('[data-i]')!.onclick = () => { view.selected = p.d.id; pop = null; tab = 'sq'; side(); };
    const sb1 = el.querySelector<HTMLElement>('[data-sb]'); if (sb1) sb1.onclick = () => { view.selected = p.d.id; pop = null; incoming = 0; tab = 'tac'; side(); app.querySelector('.sbp')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
    el.querySelectorAll<HTMLElement>('[data-p]').forEach((b) => (b.onclick = () => { pop!.at ??= pop!.ph; pop!.ph = b.dataset.p as 'in' | 'out'; drawPop(); }));
    el.querySelectorAll<HTMLElement>('[data-k]').forEach((b) => (b.onclick = () => { shut(); if (b.dataset.k !== now) setRole(p.d.id, ph, b.dataset.k!, `${p.d.name}, ${ph === 'in' ? '공 소유 시' : '공 미소유 시'} ${b.dataset.n}`); }));
  }
  /** 역할 창 닫기. 바깥을 누르거나 굴리거나 Esc를 누르면 닫힌다. 연 자리를 다시 누른 것이면 그 누름으로 또 열리지 않게 기억해 둔다 */
  let shutAs = '', shutAt = 0;
  const popKey = (id: number, ph: string, v: string) => id + ph + v, again = (id: number, ph: string, v: string) => shutAs === popKey(id, ph, v) && performance.now() - shutAt < 700;
  function shut() { if (!pop) return; shutAs = popKey(pop.id, pop.at ?? pop.ph, pop.v); shutAt = performance.now(); pop = null; app.querySelector('.rpop')?.remove(); }
  const away = (e: Event) => {
    if (!alive) { for (const k of ['pointerdown', 'wheel', 'keydown', 'resize']) removeEventListener(k, away, true); return; } if (!pop) return;
    if (e.type === 'keydown') { if ((e as KeyboardEvent).key === 'Escape') { e.stopPropagation(); const b = app.querySelector<HTMLElement>(`[data-xr="${pop.id}"][data-xp="${pop.at ?? pop.ph}"]`); shut(); b?.focus(); } return; }
    if (e.target instanceof Element && e.target.closest('.rpop')) return;
    // 좁은 화면에서는 창이 화면을 덮으므로, 바깥을 누른 것은 닫는 데만 쓰고 밑에 있던 버튼은 누르지 않는다
    if (e.type === 'pointerdown' && app.querySelector('.rpop.sheet')) { e.stopPropagation(); const eat = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 600); }
    shut();
  };
  for (const k of ['pointerdown', 'wheel', 'keydown', 'resize']) addEventListener(k, away, true);
  /** 역할은 자리에 적어 둔다. 선수를 바꿔도 그 자리의 역할은 남는다 */
  const setRole = (id: number, ph: 'in' | 'out', key: string, note: string) => { const i = mine.ps.findIndex((p) => p.d.id === id); if (i < 0) return; change((t) => { t.roles ??= { in: [], out: [] }; for (const h of ['in', 'out'] as const) for (let k = 0; k < 11; k++) t.roles[h][k] = roleIn(mine.tac, h, k, mine.ps[k].d.id)[0]; t.roles[ph][i] = key; const own = t.players[id]; if (own) delete own[ph === 'in' ? 'inRole' : 'outRole']; }, note); };
  let alive = true;
  function hud() {
    for (const t of [0, 1]) { const q = $('#s' + t), v = String(m.sides[t].st.goals); if (q.textContent !== v) { q.textContent = v; q.classList.remove('hit'); void q.offsetWidth; if (m.t > 1) q.classList.add('hit'); } const rc = $('#r' + t), n = m.sides[t].st.red; if (rc.childElementCount !== n) { rc.innerHTML = '<u></u>'.repeat(n); rc.title = `퇴장 ${n}명`; } }
    const lim = 2700 * m.half, T = Math.min(m.t, lim), xt = Math.max(0, m.t - lim), mmss = (v: number) => `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(Math.floor(v % 60)).padStart(2, '0')}`; $('#ck').textContent = m.over ? '90:00' : mmss(T);
    const chip = m.over ? '경기 종료' : m.review ? 'VAR' : skipping ? '다음 장면으로' : xt > 0 ? `+${Math.floor(xt / 60)}:${String(Math.floor(xt % 60)).padStart(2, '0')} / ${m.extra}분` : m.sides.some((s) => s.ps.some((p) => m.lying(p))) ? '치료 중' : '', ch = $('#chip'); if (ch.textContent !== chip) { ch.textContent = chip; ch.className = 'chip' + (m.review ? ' var' : ''); } squadBar(); waitList(); advice();
    const z = room?.pause, left = Math.max(0, Math.ceil((pauseEnd - performance.now()) / 1000)), gone = link && room?.phase === 'play' && !room.seats[opp]?.on;
    const go = $('#go'), label = fin ? (innerWidth < 480 ? '라커룸' : '라커룸으로') : m.over ? '다시 하기' : !link ? (paused ? (m.t < 1 ? '킥오프' : m.half === 2 && m.t < 2701 ? '후반 시작' : '계속') : '멈춤') : z ? (z.by === me ? (innerWidth < 900 ? '끝내기' : '작전 타임 끝내기') : z.by === null ? (room!.seats[me]?.ready ? '준비됨' : '준비 완료') : innerWidth < 900 ? '타임 중' : '작전 타임 중') : `${innerWidth < 480 ? "타임" : "작전 타임"} (${room?.pausesLeft[me] ?? PAUSES}번)`; const gk = label + paused; if (go.dataset.k !== gk) { go.dataset.k = gk; go.title = label; go.setAttribute('aria-label', label); go.innerHTML = !link && !m.over ? (paused ? ICON.play : ICON.stop) : `${m.over ? ICON.play : ''}<span>${label}</span>`; }
    const hd = closed ? closed : !on ? '연결이 끊겨 다시 잇는 중입니다.' : split ? '두 사람의 경기 화면이 서로 달라졌습니다. 새로고침하면 다시 맞춰집니다.' : gone ? `${oppName()}의 연결을 기다립니다.` : z ? `${z.by === null ? (m.half === 1 ? '입장 준비' : '하프타임') : z.by === me ? '작전 타임' : `${oppName()}의 작전 타임`} ${left}초` : ''; if ($('#hd').textContent !== hd) $('#hd').textContent = hd;
    if (inRoom) { const rt = app.querySelector('#rt'); if (rt) rt.textContent = z && z.by === null ? `남은 시간 ${left}초${room!.seats[opp]?.ready ? `, ${oppName()} 준비 완료` : ''}` : ''; if (link && !m.over && room?.phase === 'play' && !z && (m.half === 1 ? m.t > 0.5 : m.t > 2703 && !early()) && shown === m.events.length) { inRoom = false; tab = 'tac'; open = false; side(); } }
    while (shown < m.events.length) {
      const e = m.events[shown++]; if (e.kind === 'talk' && e.team !== me) continue; const secret = link && e.kind === 'tactic' && e.team === opp;
      const when = `${clockOf(e.t, e.h)}'`, text = secret ? '상대 벤치에서 새 지시가 나옵니다.' : esc(e.text), tag = evIcon(e.kind), html = `<time>${when}</time><span>${tag}${text}</span>`;
      if (m.t - e.t < 4 && (!skipping || ['goal', 'red', 'half', 'full'].includes(e.kind))) noise(e);
      if (e.kind === 'foul') continue; if (e.kind === 'play' && (skipping || performance.now() - capAt < 1500)) continue; if (e.kind === 'var' && e.text.startsWith('골 취소')) { const k = logs.findLastIndex((x) => x.startsWith('<div class="goal"')); if (k >= 0) logs[k] = logs[k].replace('class="goal"', 'class="goal nog"'); } if (e.kind !== 'play') logs.push(`<div class="${e.kind}">${html}</div>`);
      if (e.io && (skipping || (inRoom && e.team === opp))) late.push(e);
      if (skipping && !['goal', 'red', 'half', 'full', 'var', 'penalty', 'injury', 'yellow', 'kick', 'added'].includes(e.kind)) continue;
      caps.push({ html, cls: e.kind }); const big = ['goal', 'red', 'penalty', 'var', 'injury', 'half', 'full'].includes(e.kind), cp = $('#cap'); cp.className = 'cap ' + e.kind + (big ? ' big' : ''); cp.style.setProperty('--t', col(e.team)); cp.style.setProperty('--k', kits()[e.team][1]); cp.querySelector('p')!.innerHTML = html;
      if (e.kind === 'goal' || e.kind === 'var') retally(); capAt = performance.now(); if (e.kind === 'goal') cheer(e); else if (e.kind === 'red' || e.kind === 'injury') notice(e); if (e.rv && e.kind !== 'red') verdict(e); if (e.io && !inRoom && m.t - e.t < 12) { if (rep) late.push(e); else swapped(e); }
      if (e.kind === 'half' || e.kind === 'full') { if (rep) endRep(); menu = ''; drawMenu(); if (!link) paused = true; else link.send({ k: e.kind === 'half' ? 'half' : 'over' }); if (e.kind === 'half') toRoom(); else { keep({ k: m.salt >>> 0, at: Date.now(), me: clubOf(TEAMS[me].id).id, foe: clubOf(TEAMS[opp].id).id, gf: m.sides[me].st.goals, ga: m.sides[opp].st.goals, ...(link ? { who: oppName() } : {}), ...(TEAMS[me].draft ? { draft: true } : {}) }); fin = performance.now() + 8500; view.selected = null; if (cen) showCen(''); open = false; if (!dragging) side(); } }
      if (e.kind === 'sub' && e.team === me && view.selected && !mine.ps.some((p) => p.d.id === view.selected) && !mine.bench.some((d) => d.id === view.selected)) { view.selected = null; if (hurtOpen && tab === 'sq') open = false; if (!dragging) side(); } if (e.kind === 'sub' && e.team === me) hurtOpen = false;
      if (e.kind === 'injury' && e.team === me) { const p = mine.ps.find((q) => q.hurt === 2 && !q.off); if (p && m.canSub(mine)) { view.selected = p.d.id; tab = 'sq'; hurtOpen = !open; open = true; if (!link) paused = true; if (!dragging) side(); if (innerWidth <= 900) $('.side').scrollIntoView({ behavior: 'smooth' }); } }
    }
    if (varAsk && performance.now() >= varAsk.at) { const q = varAsk.e; varAsk = null; if (m.review) panel(q); } if (!m.review && $('#gol').classList.contains('ask')) $('#gol').hidden = true; idle(); flow();
  }
  /** VAR: 무엇을 보고 있는지, 어떻게 판정됐는지를 화면 가운데에 띄운다. 골 직후라면 골 화면을 먼저 보여 준다 */
  let varAsk: { e: Ev; at: number } | null = null;
  function verdict(e: Ev) { if (m.t - e.t > 40) return; if (e.rv!.on !== 'ask') { varAsk = null; return panel(e); } const g = $('#gol'); varAsk = { e, at: performance.now() + (g.hidden ? 0 : Math.min(2200, 6600 / speed)) }; }
  function panel(e: Ev) {
    const { what, why, on } = e.rv!, g = $('#gol'), D = m.sides[e.team].data.players.find((x) => x.id === e.p), ask = on === 'ask', keep = on === 'keep';
    const about = what === 'goal' ? (why === 'foul' ? '골 직전 반칙 여부' : '오프사이드 여부') : what === 'pen' ? '페널티킥 여부' : what === 'missed' ? '박스 안 반칙 여부' : '퇴장 여부';
    const res = what === 'goal' ? (keep ? '골 인정' : '골 취소') : what === 'pen' ? (keep ? '페널티킥 인정' : '페널티킥 취소') : what === 'missed' ? (keep ? '그대로 진행' : '페널티킥 선언') : '옐로카드 유지', reason = what === 'goal' ? (why === 'foul' ? (keep ? '반칙 없이 이어진 골입니다' : '골 직전 공격자 반칙') : keep ? '온사이드' : '오프사이드') : what === 'missed' ? (keep ? '반칙이 아닙니다' : '온필드 리뷰 결과 반칙') : what === 'pen' ? (keep ? '원심 유지' : '정당한 몸싸움') : '퇴장은 아닙니다';
    golEnd = performance.now() + (ask ? 60000 : 4200); g.className = `gol var ${ask ? 'ask' : keep === (what !== 'missed') ? 'yes' : 'no'}`; g.innerHTML = `<div class="vt"><em>VAR</em><strong>${ask ? '확인 중' : res}</strong></div><div class="vb"><b>${ask ? about : reason}</b><span>${crest(TEAMS[e.team].id, 22)}${TEAMS[e.team].name}${D ? `, ${esc(shortName(D))}` : ''}</span></div>${ask ? '<i class="vl"></i>' : ''}`; g.hidden = true; void g.offsetWidth; g.hidden = false;
  }
  /** 라커룸으로. 경기가 끝나면 선수들 모습을 잠시 본 뒤에 넘어간다 */
  let fin = 0; /** 서버가 이 창과의 연결을 끝낸 까닭 */ let closed = ''; /** 부상 때문에 저절로 열린 옆 창. 교체가 끝나면 도로 닫는다 */ let hurtOpen = false;
  function toRoom() { if (gear) app.querySelector<HTMLElement>('#gr')?.click(); fin = 0; inRoom = true; asking = 0; tab = 'talk'; view.selected = null; if (!dragging) side(); }
  let capAt = 0, roar = 0, golEnd = 0, idleAt = 0, idleText = '', idleKey = '', partySaid = -1; const idleUsed: string[] = [];
  /** 골: 득점자 사진과 이름, 시간, 바뀐 점수를 팀 색으로 크게 보여준다 */
  /** 장면에 맞는 경기장 소리. 안방 관중은 홈팀 편이다 */
  function noise(e: Ev) {
    const home = e.team === 0, x = e.xg ?? 0, k = e.kind;
    if (k === 'foul' || k === 'offside') crowd.whistle(0.28); else if (k === 'yellow') { crowd.whistle(0.3); if (home) crowd.cry('boo', 0.35); } else if (k === 'red') { crowd.whistle(0.6); crowd.cry(home ? 'boo' : 'ooh', 0.9); } else if (k === 'penalty') { crowd.whistle(0.7); crowd.cry(home ? 'ooh' : 'boo', 0.9); } else if (k === 'kick') crowd.whistle(0.5); else if (k === 'half') crowd.whistle(0.35, 0.9); else if (k === 'full') crowd.whistle(0.3, 0.3, 1.1);
    else if (k === 'post') crowd.cry('miss', home ? 1 : 0.5); else if (k === 'shot' || k === 'block') { if (x > 0.08) crowd.cry(x > 0.18 ? 'miss' : 'ooh', (home ? 1 : 0.5) * Math.min(1, 0.45 + x * 1.6)); } else if (k === 'save') crowd.cry(home && x > 0.18 ? 'miss' : 'ooh', Math.min(1, 0.4 + x * 1.5)); else if (k === 'tackle') { if ((e.w ?? 0) > 1) crowd.cry('ooh', home ? 0.75 : 0.35); } else if (k === 'var' && e.rv && e.rv.on !== 'ask') crowd.cry(home === (e.rv.what === 'red' ? e.rv.on === 'flip' : (e.rv.on === 'keep') !== (e.rv.what === 'missed')) && e.rv.what !== 'red' ? 'ooh' : 'boo', 0.7);
  }
  function cheer(e: Ev) {
    if (m.t - e.t > 12) return; const S = m.sides[e.team], p = S.ps.find((q) => q.d.id === e.p), a = S.ps.find((q) => q.d.id === e.a), g = $('#gol'); if (!p) return; const od = e.own ? m.sides[1 - e.team].data.players.find((x) => x.id === e.own) : undefined; roar = performance.now() + (e.team === me ? 6500 : 4000) + (m.party?.kind === 'pile' ? 4000 : 0); crowd.goal(e.team === 0, /동점|역전|극장|다시 앞서/.test(e.text)); golEnd = performance.now() + 4600;
    const [bg, ink] = kits()[e.team], q = m.party, top = !!q && q.kind !== 'grab' && q.kind !== 'bench' && (['calm', 'quiet', 'assist'].includes(q.kind) ? p.y < H * 0.45 : q.side < 0 || (q.kind === 'fans' && q.team === 1)); g.className = top ? 'gol low' : 'gol'; /* 위쪽에서 기뻐하면 알림판은 아래에 */ g.style.setProperty('--t', bg); g.style.setProperty('--k', ink); g.classList.toggle('lt', parseInt(ink.slice(1, 3), 16) < 128); g.innerHTML = `<div class="gp">${img(od ?? p.d)}</div><div class="gt"><strong>${/^[^!]*골!/.exec(e.text)?.[0] ?? '골!'}</strong><b>${(od ?? p.d).no || ''} ${esc((od ?? p.d).name)}</b><span>${clockOf(e.t, e.h)}분${od ? `, ${TEAMS[e.team].name} 득점` : e.pk ? ', 페널티킥' : a ? `, 도움 ${esc(shortName(a.d))}` : ''}${p.goals > 1 && !od ? `, 오늘 ${p.goals}골째` : ''}</span></div><div class="gs">${crest(TEAMS[0].id, 40)}<b>${m.sides[0].st.goals}</b><i>:</i><b>${m.sides[1].st.goals}</b>${crest(TEAMS[1].id, 40)}</div>`; g.hidden = true; void g.offsetWidth; g.hidden = false;
  }
  /** 교체: 화면 위쪽에 나가는 선수와 들어오는 선수를 함께 보여준다. 한 팀이 한꺼번에 바꾸면 한 판에 이어 붙인다 */
  let seeTo = 0, late: Ev[] = []; // 장면을 건너뛰던 중의 교체: 내 교체는 멈춰서 보여 주고, 나머지는 다음 장면이 열릴 때 알린다
  function swapped(e: Ev) {
    const box = app.querySelector<HTMLElement>('#swp'), S = m.sides[e.team], f = (id: number) => S.data.players.find((d) => d.id === id), o = f(e.io![0]), i = f(e.io![1]); if (!box || !o || !i) return;
    const key = `${e.team}.${Math.round(e.t)}`, [bg, ink] = kits()[e.team], row = `<div class="sr"><div class="so">${img(o)}<span><small>OUT</small><b>${o.no || ''} ${esc(shortName(o))}</b></span></div>${ICON.swap}<div class="sn">${img(i)}<span><small>IN</small><b>${i.no || ''} ${esc(shortName(i))}</b></span></div></div>`; let el = box.querySelector<HTMLElement>(`[data-k="${key}"]`);
    if (el) el.insertAdjacentHTML('beforeend', row); else { el = document.createElement('div'); el.className = 'sw1'; el.dataset.k = key; el.style.setProperty('--t', bg); el.style.setProperty('--k', ink); el.classList.toggle('lt', parseInt(ink.slice(1, 3), 16) < 128); el.innerHTML = `<div class="sh">${crest(TEAMS[e.team].id, 24)}<b>선수 교체</b><span>${TEAMS[e.team].name}</span><time>${clockOf(e.t, e.h)}분</time></div>${row}`; box.append(el); const mineEl = el; setTimeout(() => mineEl.remove(), 6500); }
  }
  /** 경기장 위에 보이는 교체 대기 목록 */
  let wqKey = '';
  function waitList() { const el = app.querySelector<HTMLElement>('#wq'); if (!el) return; const key = mine.wait.map((q) => `${q.o}.${q.i}`).join() + inRoom; if (key === wqKey && el.dataset.k === key) return; wqKey = el.dataset.k = key; el.hidden = !mine.wait.length || inRoom; el.innerHTML = mine.wait.length ? `<h4>교체 대기 <small>경기가 멈추면 바뀝니다</small></h4>${waitHTML()}` : ''; bindWait(el); if (!dragging && open && (tab === 'tac' || tab === 'sq')) side(); }
  /** 퇴장과 뛸 수 없는 부상: 누가, 왜, 그래서 어떻게 되는지를 골처럼 크게 알린다 */
  function notice(e: Ev) {
    const S = m.sides[e.team], p = S.ps.find((q) => q.d.id === e.p), red = e.kind === 'red', g = $('#gol'); if (!p || m.t - e.t > 12 || (!red && p.hurt !== 2)) return;
    const n = S.ps.filter((q) => !q.off).length, why = red ? `${p.cards > 1 ? '두 번째 옐로카드' : 'VAR 판독'}, ${TEAMS[e.team].name} ${n}명` : `더 뛸 수 없습니다. ${m.canSub(S) ? (e.team === me ? '교체할 선수를 고르세요.' : '교체를 준비합니다.') : '더 교체할 수 없습니다.'}`;
    golEnd = performance.now() + 4600; g.className = `gol ntc ${e.kind}`; g.innerHTML = `<div class="gp">${img(p.d)}</div><div class="gt"><strong>${red ? '퇴장' : '부상'}</strong><b>${p.d.no || ''} ${esc(p.d.name)}</b><span>${why}</span></div><div class="gs">${crest(TEAMS[e.team].id, 40)}</div>`; g.hidden = true; void g.offsetWidth; g.hidden = false;
  }
  const lastCh = (s: string) => (s.charCodeAt(s.length - 1) - 0xac00) % 28 > 0;
  /** 새 일이 없으면 앞 문구를 치우고 지금 상황을 말한다. 난수를 쓰지 않는다 */
  function idle() {
    const now = performance.now(), g = $('#gol'); const live = !m.party && !m.dead; if (!g.hidden && now > golEnd - (live ? 2800 : 0)) { g.hidden = true; if (live) capAt = 0; } if (m.over || m.t < 1 || inRoom || rep) return; if (m.party && m.dead?.kind === 'kick') { if (now - capAt > 2600 && partySaid !== m.party.at) { partySaid = m.party.at; capAt = now; const cp = $('#cap'), text = esc(partyText(m, m.party)); logs.push(`<div class="party"><time></time><span>${text}</span></div>`); cp.className = 'cap calm party'; cp.style.setProperty('--t', col(m.party.team)); cp.querySelector('p')!.innerHTML = `<time>${clockOf(m.t, m.half)}'</time><span>${text}</span>`; } if (now - capAt < 14000) return; } const big = $('#cap').classList.contains('big');
    if (skipping ? now - capAt < 900 || now - idleAt < 900 : now - capAt < (big ? 5200 : 3600) || now - idleAt < 2600) return; const t = m.poss, T = TEAMS[t], x = t ? W - m.ball.x : m.ball.x, y = t ? H - m.ball.y : m.ball.y, o = m.owner, n = o ? esc(shortName(o.d)) : '', lane = y < H * 0.3 ? '왼쪽' : y > H * 0.7 ? '오른쪽' : '가운데', ga = n && lastCh(n) ? '이' : '가', D = m.dead, zone3 = x < 38 ? 0 : x < 68 ? 1 : 2, key = `${t}.${D?.kind ?? ''}.${o?.d.id ?? ''}.${zone3}${lane}`, any = (l: string[]) => { const at = (o?.d.id ?? 0) + Math.floor(m.t / 50), ok = l.map((_, i) => (at + i) % l.length).find((i) => !idleUsed.includes(`${zone3}.${i}`)) ?? at % l.length; pick = `${zone3}.${ok}`; return l[ok]; }; let pick = ''; // 최근에 쓴 말은 건너뛴다
    const text = D ? (D.kind === 'kick' ? `${T.name}의 공으로 ${m.t < 60 ? '' : '다시 '}시작합니다.` : D.kind === 'corner' ? `${T.name}의 코너킥.` : D.kind === 'free' ? `${T.name}의 프리킥.` : D.kind === 'throw' ? `${T.name}의 스로인.` : D.kind === 'goalkick' ? `${T.name}의 골킥.` : '') : !o ? '' : o === m.sides[t].ps[0] ? `${n} 골키퍼가 공을 잡고 줄 곳을 찾습니다.` : zone3 === 0 ? any([`${T.name}, 후방에서부터 빌드업합니다. 공은 ${n}.`, `${n}${ga} 뒤에서 패스 길을 찾습니다.`, `${n}, 서두르지 않고 앞을 봅니다.`, `${T.name}, 상대를 끌어내려고 뒤에서 공을 돌립니다. ${n}.`]) : zone3 === 1 ? any([`${n}, ${lane}에서 공을 잡습니다.`, `${T.name}, 중원에서 공간을 찾습니다. ${n}.`, `${n}, 패스할 동료를 찾습니다.`, `${n}${ga} 공을 받아 돌아섭니다.`, `${n}, 짧게 주고받으며 풀어 나갑니다.`, lane === '가운데' ? `${n}, 공을 몰고 올라갑니다.` : `${n}, ${lane} 옆줄을 따라 올라갑니다.`]) : any([`${T.name}, ${lane}${lane === '가운데' ? '로' : '으로'} 파고듭니다. ${n}!`, `${n}${ga} 상대 진영 ${lane}에서 공을 잡았습니다.`, `수비가 ${n} 앞을 막아섭니다.`, `${n}, 박스 안으로 들어가는 동료를 살핍니다.`, `${T.name}, 공을 돌리며 빈틈을 찾습니다. ${n}.`, `${n}, 수비를 앞에 두고 템포를 늦춥니다.`, ...(x > 82 ? [`${n}, 골문 가까이에서 기회를 노립니다.`] : [])]);
    if (!text) { if (big) idleAt = now - 2000; else return; } if ((text === idleText || key === idleKey) && !big) return; idleText = text; idleKey = key; idleAt = now; if (pick) { idleUsed.push(pick); if (idleUsed.length > 7) idleUsed.shift(); } const cp = $('#cap'); cp.className = 'cap calm'; cp.style.setProperty('--t', col(t)); cp.querySelector('p')!.innerHTML = text ? `<time>${clockOf(m.t, m.half)}'</time><span>${text}</span>` : '';
  }
  // ── 장면 사이에 뜨는 기록 ──
  let gapEnd = 0, gapOn = false, gapN = 0, gapAt = 0, gapTo = 0;
  /** 건너뛰는 속도(1초에 경기 몇 초). 기록을 읽을 수 있게 긴 구간은 2초쯤 걸리게 한다 */
  const skipRate = (to: number) => { const left = (to - tick) * DT, now = performance.now(); if (now - gapAt > 1500 || tick >= gapTo) { gapOn = left > 45 && m.t > 300; gapEnd = now + (gapOn ? 2100 : 350); if (gapOn) { gapN++; drawGap(); } } gapAt = now; gapTo = to; return Math.max(30, Math.min(400, left / Math.max(0.2, (gapEnd - now) / 1000))); };
  function drawGap() {
    const [a, b] = m.sides.map((s) => s.st), tot = a.poss + b.poss || 1, bar = (n: string, x: number, y: number, w = (v: number) => String(v)) => `<div class="gr"><b>${w(x)}</b><span>${n}</span><b>${w(y)}</b><i${x + y ? '' : ' class="nil"'}><u style="width:${(100 * x) / (x + y || 1)}%;background:${cc(0)}"></u><u style="width:${(100 * y) / (x + y || 1)}%;background:${cc(1)}"></u></i></div>`, on = m.sides.flatMap((s, t) => s.ps.filter((p) => !p.off).map((p) => [p, t] as const));
    const row = (l: (readonly [P, number])[], f: (p: P) => string) => `<div class="gpl">${l.map(([p, t]) => `<div>${img(p.d)}<span><b>${esc(shortName(p.d))} ${badge('g', p.goals)}${badge('a', p.assists)}</b><small>${TEAMS[t].name}</small></span><strong>${f(p)}</strong></div>`).join('')}</div>`, L = mom.slice(-10), up = L.filter((v) => v > 0.4).length, dn = L.filter((v) => v < -0.4).length;
    const pages: [string, string][] = [['경기 기록', bar('점유율', Math.round((100 * a.poss) / tot), 100 - Math.round((100 * a.poss) / tot), (v) => v + '%') + bar('슛', a.shots, b.shots) + bar('기대 득점', a.xg, b.xg, (v) => v.toFixed(2))], ['지금까지 좋은 활약을 보이는 선수', row([...on].sort((x, y) => y[0].rating - x[0].rating).slice(0, 3), (p) => p.rating.toFixed(1))], ['공 다툼', bar('유효 슛', a.sot, b.sot) + bar('상대 진영에서 공 탈취', a.high, b.high) + bar('태클 성공', a.tackles, b.tackles)], ['우리 팀에서 가장 지친 선수', row(on.filter(([p, t]) => t === me && p !== mine.ps[0]).sort((x, y) => x[0].energy - y[0].energy).slice(0, 3), (p) => `${Math.round(p.energy)}%`)]];
    if (m.t < 2400) pages.pop(); if (m.t < 1500) pages.splice(1, 1); // 이를 때는 차이가 없는 것을 보이지 않는다
    if (L.length > 9 && up + dn) pages.splice(2, 0, ['최근 10분 흐름', bar('밀어붙인 시간', up, dn, (v) => v + '분') + `<p>${up > dn + 2 ? `${TEAMS[0].name}이 몰아붙이고 있습니다.`.replace(/(.)이 몰/, (_q, c: string) => `${c}${lastCh(c) ? '이' : '가'} 몰`) : dn > up + 2 ? `${TEAMS[1].name}이 몰아붙이고 있습니다.`.replace(/(.)이 몰/, (_q, c: string) => `${c}${lastCh(c) ? '이' : '가'} 몰`) : '서로 주고받는 흐름입니다.'}</p>`]);
    const [title, html] = pages[(gapN - 1) % pages.length]; $('#btw').innerHTML = `<div class="gh">${crest(TEAMS[0].id, 26)}<b>${m.sides[0].st.goals}</b><h3>${title}</h3><b>${m.sides[1].st.goals}</b>${crest(TEAMS[1].id, 26)}</div>${html}<footer>다음 장면으로 <output></output></footer>`;
  }
  const showGap = () => { const el = $('#btw'), v = skipping && gapOn && !inRoom && !m.over; if (el.hidden === v) el.hidden = !v; if (v) el.querySelector('output')!.textContent = $('#ck').textContent; };
  /** 경기 흐름: 1분마다 어느 쪽이 밀어붙였는지와 골, 카드 */
  function flow() {
    const cv = $('#tl') as HTMLCanvasElement, w = cv.clientWidth, h = cv.clientHeight, key = `${mom.length}.${m.events.length}.${w}.${m.over}`; if (cv.dataset.k === key || !w) return; cv.dataset.k = key; const dp = devicePixelRatio || 1; cv.width = w * dp; cv.height = h * dp; const c = cv.getContext('2d')!; c.scale(dp, dp);
    const X = (t: number) => (Math.min(t, 5400) / 5400) * (w - 2) + 1, at = (e: Ev) => X(Math.min(e.t, 2700 * e.h)), mid = h / 2, bw = Math.max(1.5, w / 90 - 1.2); c.fillStyle = '#ffffff10'; c.fillRect(0, 0, w, h);
    mom.forEach((v, i) => { const k = Math.max(-1, Math.min(1, v / 9)) * (mid - 4); c.fillStyle = col(k > 0 ? 0 : 1); c.fillRect(X(i * 60) + 0.5, k > 0 ? mid - k : mid, bw, Math.abs(k)); }); c.fillStyle = '#ffffff50'; c.fillRect(0, mid - 0.5, w, 1); c.fillRect(w / 2, 0, 1, h);
    const off = undone(); for (const e of m.events) { const top = e.team === 0; if (e.kind === 'goal' && !off.has(e)) { c.fillStyle = '#fff'; c.beginPath(); c.arc(at(e), top ? 6 : h - 6, 5, 0, 7); c.fill(); c.fillStyle = '#0a0f1a'; c.beginPath(); for (let i = 0; i < 5; i++) c.lineTo(at(e) + 2.3 * Math.sin(i * 1.2566), (top ? 6 : h - 6) - 2.3 * Math.cos(i * 1.2566)); c.fill(); } else if (e.kind === 'yellow' || e.kind === 'red') { c.fillStyle = e.kind === 'red' ? '#e2442f' : '#f2d13c'; c.fillRect(at(e) - 2, top ? 1 : h - 8, 4, 7); } }
  }
  /** 한 순간(0.2초) 진행. 지시는 정해진 순간에만 적용한다 */
  function advance() { if (!m.dead) { const i = Math.floor(Math.min(2700 * m.half - 1, m.t) / 60); while (mom.length <= i) mom.push(0); const f = (m.ball.x - W / 2) / (W / 2); mom[i] += f * Math.abs(f) * (Math.sign(f) === (m.poss ? -1 : 1) ? 1 : 0.35) * 0.1; } while (queue.length && queue[0].to <= tick) for (const [t, c] of queue.shift()!.c) apply(t, c); if (m.over) { tick++; return; } m.step(); tick++; if (tick % 5 === 0) track.see(m); film(); if (!link) ai(mem)(m, tick); else if (tick % 500 === 0) link.send({ k: 'sum', at: tick, h: m.sum() }); }
  /** 빨리 넘길 구간: 하이라이트 사이, 공이 멈춘 동안 */
  // ── 골 다시보기 ──
  let reel: ReturnType<typeof snap>[] = [], reelOwn: (P | null)[] = [], restart = 0, shots0 = 0, clips: Clip[] = [], rep: { q: Clip; pos: number; rate: number; fresh: boolean } | null = null, autoRep = store('tl-rep') !== '0';
  const REEL = 46;
  /** 칸마다 자리를 적어 두다가 골이 들어가면 직전 장면을 떼어 둔다 */
  function film() {
    if (!m.dead) { if (!restart) restart = tick; } else if (m.shotLog.length === shots0) restart = 0;
    reel.push(snap(m)); reelOwn.push(m.owner); if (reel.length > REEL) { reel.shift(); reelOwn.shift(); }
    if (m.shotLog.length > shots0) { shots0 = m.shotLog.length; const s = m.shotLog[shots0 - 1]; if (s.end === 'goal') { const n = Math.min(reel.length, restart ? tick - restart + 3 : reel.length), e = m.events.at(-1); clips.push({ team: s.team, p: s.p, a: e?.kind === 'goal' ? e.a : undefined, t: s.t, xg: s.xg, goal: n - 1, fr: reel.slice(-n), own: reelOwn.slice(-n), ps: m.sides.flatMap((x) => x.ps), shot: s, seen: false }); } }
    const c = clips.at(-1); if (c && c.fr.length < c.goal + 7 && c.fr.at(-1) !== reel.at(-1)) { c.fr.push(reel.at(-1)!); c.own.push(null); } if (c && !c.a) c.a = m.events.findLast((e) => e.kind === 'goal' && e.p === c.p && Math.abs(e.t - c.t) < 400)?.a;
  }
  const goals = () => clips.filter((c) => c.shot.end === 'goal' && c.fr.length > 8), clipName = (c: Clip) => { const T = m.sides[c.team].data.players, p = T.find((d) => d.id === c.p), a = T.find((d) => d.id === c.a); const o = c.shot.own && m.events.find((e) => e.own && Math.abs(e.t - c.t) < 1); return o ? `<b>${clockOf(c.t, c.shot.h)}분 ${esc(hitBy(o))}</b>` : `<b>${clockOf(c.t, c.shot.h)}분 ${esc(p ? shortName(p) : '')}</b>${a ? `<span>도움 ${esc(shortName(a))}</span>` : ''}<span>기대 득점 ${c.xg.toFixed(2)}</span>`; };
  function play(c: Clip, secs = 0) {
    const n = c.fr.length - 1, base = c.goal / 5 / 1.05 + (n - c.goal) / 5 + 2.4; c.seen = true; rep = { q: c, pos: 0, rate: secs ? Math.max(1, base / secs) : 1, fresh: true }; $('#gol').hidden = true; if (app.querySelector('#swp .sw1')) { late.push(...m.events.slice(-30).filter((e) => e.io && m.t - e.t < 12)); $('#swp').replaceChildren(); } // 다시보기가 끝난 뒤에 다시 띄운다
   
    const el = $('#rep'); el.innerHTML = `<strong>다시보기</strong>${crest(TEAMS[c.team].id, 24)}${clipName(c)}<button id="rpx">건너뛰기</button>`; el.hidden = false; el.classList.toggle('hi', (c.team ? H - c.shot.y : c.shot.y) > H * 0.5); app.classList.add('replaying'); $('#rpx').onclick = endRep;
  }
  function endRep() { rep = null; const el = app.querySelector<HTMLElement>('#rep'); if (el) el.hidden = true; app.classList.remove('replaying'); }
  function drawRep(dt: number) {
    const r = rep!, end = r.q.fr.length - 1, slow = r.pos > r.q.goal - 7 && r.pos < r.q.goal + 1; r.pos += (dt / DT) * r.rate * (slow ? 0.42 : 1.05); pitch.replay(m, r.q, Math.min(end, r.pos), view, r.fresh); r.fresh = false; if (r.pos > end + 2) endRep();
  }
  /** 세레머니가 끝나면 자동으로 보여준다. 친구 대결에서는 경기가 계속 흐르므로 남은 시간에 맞춰 짧게, 모자라면 건너뛴다 */
  function autoReplay() {
    const c = goals().at(-1); if (!c || c.seen || rep || !autoRep || cen || inRoom || !m.party || m.dead?.kind !== 'kick' || (m.tickN - m.party.at) * DT > 40) return;
    if (!link) { if (m.dead.wait <= partyRest(m.party) + 0.4) play(c, speed > 10 ? 4 : 0); return; }
    const W0 = m.dead.wait, R0 = partyRest(m.party), left = (Math.max(0, W0 - R0) + Math.min(W0, R0) / 2.5) / speed; if ((m.tickN - m.party.at) * DT > 1.6 * speed) { c.seen = true; if (left > 2.6) play(c, left - 0.4); }
  }
  function pace(): { to: number; x: number; skip?: boolean } | null {
    if (mode !== 'full' && tick >= seeTo && hostMe() && !m.over) { scout.run(tick, 5); const to = scout.skipTo(tick); if (to !== null && to > tick + 10) return { to, x: skipRate(to) / speed, skip: true }; }
    if (m.party && m.dead?.kind === 'kick' && m.dead.wait > partyRest(m.party)) return link ? null : { to: tick + Math.ceil((m.dead.wait - partyRest(m.party)) / DT), x: Math.max(2, Math.min(5, speed)) / speed }; // 세레머니는 볼 수 있는 속도로
    return m.dead?.kind === 'kick' && m.dead.wait > 3 ? { to: tick + Math.floor((m.dead.wait - 1) / DT), x: 2.5 } : null; // 스로인이나 코너킥은 엔진이 시계만 빨리 돌리므로 그대로 이어서 보여준다
  }
  /** 한 번 계산하고 그린다. 화면이 가려지면 브라우저가 그리기를 멈추므로, 친구 대결에서는 서버 신호가 올 때도 부른다(방장이 다른 앱을 보러 가도 장면 넘기기가 이어지게) */
  function step(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
    if (stage === 'play') {
      const from = tick;
      if (!link) { skipping = false; autoReplay(); if (!paused && !m.over && !rep) { const q = pace(), rate = speed / DT; if (q) { clock = Math.min(q.to, clock + dt * rate * q.x); skipping = !!q.skip; } else clock += dt * rate; } }
      else {
        const rate = speed / DT, lag = horizon - clock; skipping = lag > rate * 1.2;
        clock = Math.min(horizon, now - heard > 400 ? clock + dt * Math.max(rate, lag * 4) : skipping ? clock + lag * Math.min(1, dt * 6) : clock + dt * Math.max(0, rate + (lag - rate * 0.3) * 1.5));
        if (hostMe() && !room?.pause && room?.phase === 'play') { const q = pace(); if (q && q.to > horizon && (q.to > asked.to + (skipping ? 400 : 0) || asked.to <= horizon) && now - asked.at > 250) { asked = { to: q.to, at: now }; link.send({ k: 'skip', to: q.to, x: q.x }); } }
      }
      const goal = Math.floor(clock); let budget = 1500;
      while (tick < goal && budget-- && !(paused && !link)) { if (goal - tick <= 1) prev = snap(m); const n = m.events.length; advance(); if (!link && skipping && m.events.slice(n).some((e) => e.io && e.team === me)) { seeTo = tick + Math.ceil(11 / DT); skipping = false; clock = tick; prev = snap(m); hud(); break; } if (!link) { if (shown < m.events.length) { hud(); } } } if (!skipping) { gapAt = 0; if (late.length && !inRoom && !rep) { for (const e of late) if (m.t - e.t < 1200) swapped(e); late = []; } }
      if (paused && !link) clock = tick; if (tick !== from) cur = snap(m); else while (queue.length && queue[0].to <= tick) for (const [t, c] of queue.shift()!.c) apply(t, c);
      if (tick !== from && tick % 25 < tick - from && cen) drawCen();
      view.aim = m.over || m.dead?.kind === 'kick' ? 0 : Math.max(0, view.aim - dt);
      if (link) { autoReplay(); if (rep && !m.dead && rep.rate > 1) endRep(); } const jump = Math.hypot(cur.bx - prev.bx, cur.by - prev.by) > 9; app.classList.toggle('skp', skipping && !rep); if (rep) drawRep(dt); else if (!skipping) /* 건너뛰는 동안은 선수들이 휙휙 날아다니지 않게 화면을 어둡게 멈춰 두고, 다음 장면에서 밝아진다 */ pitch.draw(m, jump ? cur : prev, cur, Math.min(1, Math.max(0, clock - tick)), view, clock * DT);
      if (fin && now > fin) toRoom(); { const x = m.ball.x, home = m.poss === 0; crowd.mood(now > roar ? Math.max(0, 1 - (home ? W - x : x) / 45) : 0.5, home, inRoom || (paused && !link) || skipping || m.over); } hud(); showGap();
    } else if (link) $('#net').textContent = on ? '' : '연결이 끊겨 다시 잇는 중입니다.';
  }
  function frame(now: number) { if (!alive) return; step(now); requestAnimationFrame(frame); }
  // 화면이 가려지면 그리기가 멈추고, 휘슬이 울리면 서버 신호도 멈춘다. 그래도 남은 장면을 따라잡아 하프타임과 종료까지 가게 한다
  const beat = setInterval(() => { if (!alive) clearInterval(beat); else if (link && stage === 'play' && performance.now() - last > 400) step(performance.now()); }, 500);
  onkeydown = (e) => {
    if (!alive) return void (onkeydown = null); if (stage !== 'play' || /^(INPUT|SELECT|TEXTAREA)$/.test((e.target as HTMLElement).tagName) || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; const i = speeds.indexOf(speed);
    if (rep && (e.key === ' ' || e.key === 'Escape')) { e.preventDefault(); return endRep(); } if (e.key === ' ') { e.preventDefault(); $('#go').click(); (document.activeElement as HTMLElement)?.blur(); } else if (e.key === '-' || e.key === '[') setSpeed(speeds[i - 1]); else if (e.key === '=' || e.key === '+' || e.key === ']') setSpeed(speeds[i + 1]); else if (e.code === 'KeyM') void setSnd(crowd.on ? 0 : crowd.level); else if (/^[1-4]$/.test(e.key)) setMode((Object.keys(MODES) as Mode[])[Number(e.key) - 1]); else if (e.key === 'Escape') { if (menu) { menu = ''; return drawMenu(); } if (gear) return $('#gr').click(); if (cen) return showCen(''); open = !open; side(); }
  };
  if (first?.phase === 'play' && link) link.on(first); else if (first?.phase === 'draft' && link) link.on(first); else { prep(); if (link && first && hostMe() && !first.seats[opp]) invite(); }
  requestAnimationFrame(frame);
}
// 같은 탭에 초대 링크를 붙여넣으면 주소의 # 뒤만 바뀌어 화면이 그대로라서 새로 연다
addEventListener('hashchange', () => location.reload());
start();
