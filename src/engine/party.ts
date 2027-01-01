/**
 * 골 세레머니. 점수와 시간, 넣은 선수에 따라 종류가 달라지고, 종류마다 누가 어디로 가는지가 다르다.
 * 두 화면이 똑같이 계산하도록 경기 난수를 쓰지 않고 선수 번호와 시각으로만 고른다.
 */
import { cos, hypot, sin } from './det.ts';
import { DT, H, W, type Match, type P } from './match.ts';
import { shortName } from './names.ts';
import { PREV as CLUB } from './clubs.ts';

export type Kind = 'grab' | 'pile' | 'fans' | 'bench' | 'slide' | 'flag' | 'plane' | 'assist' | 'line' | 'huddle' | 'calm' | 'quiet' | 'own';
/** 널리 알려진 선수 고유의 세레머니 */
export type Sign = 'cold' | 'zen' | 'mask' | 'temple' | 'ears';
const SIGN: Record<string, Sign> = { 'Cole Palmer': 'cold', 'Erling Haaland': 'zen', 'Viktor Gyökeres': 'mask', 'Marcus Rashford': 'temple', 'Bruno Fernandes': 'ears' };
export interface Party {
  team: 0 | 1; /** 넣은 선수 */ p: number; /** 시작한 순간 */ at: number; kind: Kind; sign?: Sign;
  /** 도운 선수(assist) 또는 공을 들고 뛰는 선수(grab) */ mate: number; /** 함께하는 동료들 */ who: number[]; /** 어느 쪽 옆줄로 가나: -1 위, 1 아래 */ side: number;
  /** 세레머니 길이(초) */ dur: number; /** 다시 시작할 때까지 전체 길이(초)와 경기 시계로 치는 길이 */ real: number; clock: number; /** 공을 집어 들었나 */ got: boolean; /** 중앙에 내려놓았나 */ down?: boolean; hat: boolean; late: boolean; /** 아직 지고 있나, 비겼나, 앞서나 */ gap: number;
}
/** 함께 달려가는 동료 수 */
const CREW: Record<Kind, number> = { grab: 1, pile: 9, fans: 6, bench: 5, slide: 4, flag: 3, plane: 3, assist: 3, line: 4, huddle: 6, calm: 2, quiet: 2, own: 3 };
const SHORT: Kind[] = ['calm', 'quiet'];

export function makeParty(m: Match, team: 0 | 1, id: number, assist: number, pen: boolean, used: Kind[]): Party {
  const s = m.sides[team], hero = s.ps.find((q) => q.d.id === id) ?? s.ps[10], a = s.st.goals, b = m.sides[1 - team].st.goals, gap = a - b, late = m.t > 5160, led = m.led[1 - team];
  let h = Math.imul(id ^ 0x9e3779b9, 2654435761) ^ Math.imul(m.tickN + 11, 1597334677); h = Math.imul(h ^ (h >>> 15), 2246822519); const u = ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  const mates = s.ps.filter((q, i) => i && q !== hero && !q.off && q.hurt !== 2).sort((x, y) => hypot(x.x - hero.x, x.y - hero.y) - hypot(y.x - hero.x, y.y - hero.y)), helper = mates.find((q) => q.d.id === assist);
  const old = !m.sides[0].data.draft && !!hero.d.prev && hero.d.prev !== CLUB[s.data.id] && hero.d.prev === CLUB[m.sides[1 - team].data.id], sign = SIGN[hero.d.en];
  let kind: Kind;
  if (gap < 0) kind = gap < -1 && m.t > 4500 ? 'quiet' : 'grab';
  else if (late && gap < 2) kind = gap === 0 && m.t < 5400 && u < 0.45 ? 'grab' : 'pile';
  else if (old) kind = 'quiet';
  else if (gap === 0 && u < (m.t > 3600 ? 0.75 : 0.4)) kind = 'grab';
  else if (gap === 1 && led) kind = u < 0.65 ? 'fans' : 'bench';
  else {
    const pool: Kind[] = gap > 2 ? ['calm', 'line', 'assist', 'calm'] : ['slide', 'plane', 'flag', 'huddle', 'line', 'bench', 'slide', 'fans', ...(helper ? (['assist', 'assist'] as Kind[]) : []), ...(gap === 2 ? (['calm'] as Kind[]) : [])], fresh = pool.filter((k) => !used.includes(k) && !(pen && k === 'assist')), L = fresh.length ? fresh : pool;
    kind = sign && !used.includes('own') && u < 0.7 ? 'own' : L[Math.floor(u * 997) % L.length];
  }
  const from = m.ball, taker = kind === 'grab' ? [hero, ...mates].sort((x, y) => hypot(x.x - from.x, x.y - from.y) - hypot(y.x - from.x, y.y - from.y))[0] : helper, crew = kind === 'grab' ? mates.filter((q) => q !== taker) : helper && kind !== 'calm' ? [helper, ...mates.filter((q) => q !== helper)] : mates;
  return { team, p: hero.d.id, at: m.tickN, kind, sign: kind === 'own' ? sign : undefined, mate: taker?.d.id ?? -1, who: crew.slice(0, CREW[kind]).map((q) => q.d.id), side: hero.y < H / 2 ? -1 : 1, dur: kind === 'pile' ? 15 : kind === 'grab' ? 12 : SHORT.includes(kind) ? 7 : 12, real: kind === 'pile' ? 25 : kind === 'grab' ? 18 : SHORT.includes(kind) ? 17 : 22, clock: kind === 'grab' ? 34 : SHORT.includes(kind) ? 40 : 48, got: false, hat: hero.goals === 3, late, gap };
}
/** 세레머니가 한창인가 */
export const partying = (m: Match) => (m.party && m.dead?.kind === 'kick' && (m.tickN - m.party.at) * DT < m.party.dur ? m.party : null);
/** 다시 시작을 준비하는 데 남겨 두는 시간(초). 이 앞까지가 볼거리다 */
export const partyRest = (g: Party | null) => (g ? g.real - g.dur : 10);

/** 원정 팬들은 왼쪽 관중석 위쪽에 모여 앉는다 */
const crowdSpot = (g: Party): [number, number] => (g.team ? [0.6, 11] : [W - 0.6, g.side < 0 ? 14 : H - 14]);
export function partyMove(m: Match, g: Party, t: 0 | 1, home: (i: number) => [number, number]) {
  const s = m.sides[t], u = (m.tickN - g.at) * DT, go = (p: P, x: number, y: number, e: number) => { p.tx = x; p.ty = y; p.effort = e; }, X = (x: number) => m.fx(g.team, x), back = (p: P, i: number, e: number) => { const [x, y] = home(i); go(p, x, y, e); };
  if (t !== g.team) return s.ps.forEach((p, i) => { // 먹힌 쪽: 한동안 멈춰 섰다가 고개를 숙이고 돌아간다. 극장골이면 주저앉아 오래 못 일어난다
    const still = (g.kind === 'pile' ? 8 : 3.5) + ((p.d.id % 5) - 2) * 0.5; if (u < still) go(p, p.x, p.y, 0.1); else back(p, i, g.kind === 'grab' ? 0.3 : 0.22); });
  const hero = s.ps.find((p) => p.d.id === g.p); if (!hero) return s.ps.forEach((p, i) => back(p, i, 0.5));
  const mate = s.ps.find((p) => p.d.id === g.mate), top = g.side < 0, Y = (d: number) => (top ? d : H - d);
  s.ps.forEach((p, i) => {
    const k = g.who.indexOf(p.d.id), a = k * (6.283 / Math.max(1, g.who.length)) + 0.4, star = p === hero, near = (r: number, e = 0.92, turn = 0) => go(p, hero.x + cos(a + turn) * r, hero.y + sin(a + turn) * r, e);
    if (!i) return g.late && g.kind === 'pile' && u < 8 ? go(p, X(50), H / 2, 1) : go(p, X(u < 7 ? 20 : 6), H / 2, 0.5);
    if (g.kind === 'grab') {
      if (p === mate) return g.got ? go(p, W / 2, H / 2, 1) : go(p, Math.max(-1, Math.min(W + 1, m.ball.x)), m.ball.y, 1);
      return star && u < 1.4 ? go(p, p.x, p.y, 0.2) : back(p, i, 0.8);
    }
    if (!star && k < 0) return u < 2.5 ? go(p, p.x + (X(W / 2) - p.x) * 0.02, p.y, 0.3) : back(p, i, 0.32);
    if (g.kind === 'pile') return star ? go(p, X(W - 7), Y(6), u < 5 ? 1 : 0.4) : go(p, hero.x + cos(k < 4 ? k * 1.571 : (k - 4) * 1.257 + 0.5) * (k < 4 ? 1.9 : 3.9), hero.y + sin(k < 4 ? k * 1.571 : (k - 4) * 1.257 + 0.5) * (k < 4 ? 1.9 : 3.9), 1);
    if (g.kind === 'fans') { const [x, y] = crowdSpot(g); if (g.team && hypot(hero.x - x, hero.y - y) > 60 && star) return go(p, X(W - 3), Y(12), 0.95); return star ? go(p, x, y, 0.95) : u < 2 ? near(2.6) : go(p, hero.x - (x > W / 2 ? 1 : -1) * (1.7 + (k % 2) * 2), hero.y + (k - 2.5) * 2.1, 0.95); }
    if (g.kind === 'bench') return star ? go(p, W / 2 + (t ? 8 : -8), H - 0.9, 0.95) : go(p, hero.x + cos(-0.15 - k * 0.71) * 2.9, hero.y + sin(-0.15 - k * 0.71) * 2.9, 0.92); // 벤치 앞을 반원으로 둘러싼다
    if (g.kind === 'slide') return star ? go(p, X(W - 8), Y(7), u < 4 ? 1 : 0.5) : u < 3.2 ? near(6, 0.85) : near(2.5);
    if (g.kind === 'flag') return star ? (hypot(p.x - X(W - 2.4), p.y - Y(2.4)) < 5 && u > 2 ? go(p, X(W - 2.4) + cos(u * 1.6) * 1.5 * (X(1) > 50 ? 1 : -1), Y(2.4 + 1.5 * (1 + sin(u * 1.6)) * 0.5), 0.81) : go(p, X(W - 3.4), Y(3.4), 0.95)) : near(3, 0.85);
    if (g.kind === 'plane') return star ? go(p, X(W - 10 - Math.max(0, u - 3.5) * 5), Y(7 + sin(u * 1.7) * 4.5), 0.9) : u < 4 ? near(7, 0.8) : near(2.6, 0.95);
    if (g.kind === 'assist') { if (!mate) return star ? go(p, X(W - 12), Y(12), 0.8) : near(2); if (star) return u < 1 ? go(p, p.x, p.y, 0.2) : go(p, mate.x, mate.y, hypot(mate.x - p.x, mate.y - p.y) < 1.7 ? 0.1 : 0.85); return p === mate ? go(p, hero.x, hero.y, hypot(hero.x - p.x, hero.y - p.y) < 1.7 ? 0.1 : 0.95) : u < 4 ? near(5, 0.7) : near(2.1, 0.85); }
    if (g.kind === 'line') return go(p, X(W - 12 - (star ? 0 : (k + 1) * 2.8)), Y(3.4), 0.95);
    if (g.kind === 'huddle') return star ? go(p, X(W - 17), Y(17), 0.85) : near(2.5, u < 4 ? 0.95 : 0.82, u > 4 ? u * 0.55 : 0);
    if (g.kind === 'own') return star ? go(p, X(W - 7), Y(10), 0.9) : u < 5.5 ? near(6.5, 0.75) : near(1.9, 0.85);
    // calm, quiet: 걸어서 돌아가고 가까운 동료만 어깨를 두드린다
    return star ? (u < 1.2 ? go(p, p.x, p.y, 0.1) : go(p, X(W / 2 + 6), H / 2 + (p.y - H / 2) * 0.8, 0.34)) : near(1.9, 0.8);
  });
}

/** 세레머니를 말로. 조사가 어긋나지 않게 이름 뒤에서 끊는다 */
export function partyText(m: Match, g: Party): string {
  const nm = (id: number) => { const p = m.sides[g.team].ps.find((q) => q.d.id === id); return p ? shortName(p.d) : ''; }, h = nm(g.p), b = nm(g.mate), hat = g.hat ? '해트트릭! ' : '';
  const say: Record<Kind, string> = {
    grab: g.gap < 0 ? `${b}, 골망에서 공을 꺼내 들고 중앙으로 뜁니다. 아직 따라가야 합니다.` : `${b}, 공을 안고 곧장 중앙으로 달립니다. 한 골 더 넣겠다는 뜻입니다.`,
    pile: g.gap ? `${h} 위로 동료들이 몸을 던집니다! 골키퍼까지 뛰쳐나왔습니다!` : `${h}, 동료들에게 파묻힙니다! 패배 직전에 팀을 살렸습니다!`,
    fans: `${h}, 팬들 앞으로 달려가 함께 소리칩니다!`, bench: `${h}, 벤치로 달려가 감독과 얼싸안습니다!`, slide: `${h}, 코너 쪽으로 무릎으로 미끄러집니다!`, flag: `${h}, 코너 깃발 앞에서 춤을 춥니다.`, plane: `${h}, 두 팔을 벌리고 비행기처럼 내달립니다.`,
    assist: b ? `${h}, 도움을 준 ${b}에게 달려갑니다. 둘이 활짝 웃습니다.` : `${h}, 동료들을 부릅니다.`, line: `${h}, 동료들과 나란히 서서 팬들에게 인사합니다.`, huddle: '어깨를 걸고 다 함께 빙글빙글 돕니다!', calm: `${h}, 동료들과 손을 마주치며 차분히 돌아갑니다.`,
    quiet: g.gap < 0 ? `${h}, 웃지 않습니다. 아직 지고 있습니다.` : `${h}, 두 손을 들어 보입니다. 예전 소속팀을 상대로 넣은 골이라 기뻐하지 않습니다.`,
    own: { cold: `${h}, 양팔을 문지르며 추운 척합니다! 자기만의 세리머니입니다.`, zen: `${h}, 잔디에 앉아 명상하듯 눈을 감습니다.`, mask: `${h}, 두 손으로 얼굴을 가립니다. 가면 세리머니입니다!`, temple: `${h}, 손가락으로 관자놀이를 가리킵니다.`, ears: `${h}, 두 손을 귀에 대고 더 큰 함성을 요구합니다.` }[g.sign ?? 'ears'],
  };
  return hat + say[g.kind];
}
