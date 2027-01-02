import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { clean } from '../src/engine/clean.ts';
import { CLUBS } from '../src/engine/clubs.ts';
import { Match, Side } from '../src/engine/match.ts';
import { gap, kitsOf } from '../src/ui/kits.ts';
import { clone, Scout } from '../src/engine/scout.ts';
import { advise } from '../src/engine/talk.ts';
import { MANAGERS } from '../src/engine/tactics.ts';
import { copy } from '../src/engine/ai.ts';
import { allowed, draftTactic, draftTeam, replay, sets } from '../src/engine/draft.ts';
import { HALF_SEC, POOLS, Room, type Cmd, type Frame, type Plan, type State, type ToClient, type ToServer } from '../src/net/room.ts';
const T = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8')), ids = (t: number) => new Set<number>(T[t].players.map((p: { id: number }) => p.id));
const mk = (seed = 5) => new Match(new Side(T[0], MANAGERS.ars().tactic), new Side(T[1], MANAGERS.liv().tactic), seed), plan = (t: 0 | 1): Plan => { const s = mk().sides[t]; return { xi: s.ps.map((p) => p.d.id), tac: copy(s.tac) }; };

/** 화면 하나를 흉내 낸다: 받은 순서대로만 경기를 진행한다 */
class Client {
  m: Match | null = null; tick = 0; q: Frame[] = []; to = 0; st: State | null = null; got: ToClient[] = [];
  on(x: ToClient) { this.got.push(x); if (x.k === 'state') { this.st = x; if (x.phase === 'play' && x.log && x.plans) { const tm = [0, 1].map((t) => (x.draft ? draftTeam(T[t], replay(T, x.draft).squads[t], '팀') : T[t])), id = (t: number) => new Set<number>(tm[t].players.map((p: { id: number }) => p.id)), side = (t: 0 | 1) => new Side(tm[t], clean(x.plans![t].tac, id(t), id(1 - t)), x.plans![t].xi.map((i) => tm[t].players.find((p: { id: number }) => p.id === i))); this.m = new Match(side(0), side(1), x.seed); this.tick = 0; this.q = [...x.log]; this.to = x.to; } } else if (x.k === 'f') { this.to = x.to; if (x.c.length) this.q.push(x); } }
  private apply() { while (this.q.length && this.q[0].to <= this.tick) for (const [t, c] of this.q.shift()!.c) { const m = this.m!; if (c.k === 'tac') m.setTactic(t, clean(c.tac, ids(t), ids(1 - t))); else if (c.k === 'talk') m.talk(t, c.tone, c.v); else if (c.k === 'one') m.talkOne(t, c.id, c.kind); else if (c.k === 'sub') m.sub(t, c.o, c.i); else m.swap(t, c.a, c.b); } }
  run() { if (!this.m) return; while (this.tick < this.to) { this.apply(); this.m.step(); this.tick++; } this.apply(); }
}
function pair(seed = 0.4) {
  const c = [new Client(), new Client(), new Client()], room = new Room((id, m) => c[id].on(JSON.parse(JSON.stringify(m))), () => seed); let now = 0;
  const say = (i: number, m: ToServer) => room.receive(i, JSON.stringify(m), now), wait = (ms: number) => { for (const e = now + ms; now < e; ) { now += 150; room.poll(now); } };
  return { c, room, say, wait, cmd: (i: number, k: Cmd) => say(i, { k: 'cmd', c: k }) };
}
const kick = (p: ReturnType<typeof pair>) => { p.say(0, { k: 'join', token: 'aa', name: '가', team: 0 }); p.say(1, { k: 'join', token: 'bb', name: '나' }); p.say(0, { k: 'set', speed: 6 }); p.say(0, { k: 'ready', on: true, plan: plan(0) }); p.say(1, { k: 'ready', on: true, plan: plan(1) }); };

test('둘 다 준비해야 시작하고, 그 전에는 상대 구성을 보내지 않는다', () => {
  const p = pair(); p.say(0, { k: 'join', token: 'aa', name: '가', team: 0 }); p.say(1, { k: 'join', token: 'bb', name: '나' }); p.say(0, { k: 'ready', on: true, plan: plan(0) });
  expect(p.room.phase).toBe('lobby'); expect(p.c[1].got.some((x) => 'plans' in x)).toBe(false); p.say(1, { k: 'ready', on: true, plan: plan(1) }); expect(p.room.phase).toBe('play'); expect(p.c[0].st!.plans).toHaveLength(2);
  p.say(2, { k: 'join', token: 'cc', name: '다' }); expect(p.c[2].got[0].k).toBe('err');
});
test('경기 전 대화 시간에는 시계가 멈추고, 둘 다 준비하거나 시간이 지나면 흐른다', () => {
  const p = pair(); kick(p); p.wait(3000); expect(p.c[0].to).toBe(0); p.say(0, { k: 'ready', on: true }); p.wait(600); expect(p.c[0].to).toBe(0); p.say(1, { k: 'ready', on: true }); p.wait(3000); expect(p.c[0].to).toBeGreaterThan(50);
  const q = pair(); kick(q); q.wait(HALF_SEC * 1000 + 2000); expect(q.c[0].to).toBeGreaterThan(10);
});
test('지시가 오가도 두 화면과 다시 들어온 화면의 경기가 같다', () => {
  const p = pair(); kick(p); p.cmd(0, { k: 'talk', tone: 'fire', v: 3 }); p.cmd(1, { k: 'talk', tone: 'calm', v: 9 }); p.say(0, { k: 'ready', on: true }); p.say(1, { k: 'ready', on: true }); p.wait(20000); p.c[0].run();
  const t = copy(p.c[0].m!.sides[0].tac); t.out.line = 5; t.mentality = 5; p.cmd(0, { k: 'tac', tac: t }); p.say(0, { k: 'set', speed: 3 }); p.wait(9000); p.c[1].run(); const s = p.c[1].m!.sides[1]; p.cmd(1, { k: 'sub', o: s.ps[9].d.id, i: s.bench.find((b) => b.sub !== 'Goalkeeper')!.id }); p.wait(45000); // 경기가 멈춰야 바뀐다
  p.room.leave(1, 1e9); p.c[2].on({ k: 'split' }); p.room.receive(2, JSON.stringify({ k: 'join', token: 'bb', name: '나' }), 1e9); for (const c of p.c) c.run();
  expect(p.c[0].tick).toBeGreaterThan(800); expect(p.c[0].m!.sides[0].tac.out.line).toBe(5); expect(p.c[1].m!.sides[1].subs).toBe(4); expect(p.c[0].m!.sum()).toBe(p.c[1].m!.sum()); expect(p.c[2].tick).toBe(p.c[0].tick); expect(p.c[2].m!.sum()).toBe(p.c[0].m!.sum());
});
test('이상한 값이 와도 무너지지 않는다', () => {
  const p = pair(); for (const raw of ['', '{', 'null', '[]', '{"k":"cmd"}', '{"k":"join"}', 'x'.repeat(20000)]) p.room.receive(0, raw, 0); kick(p); p.say(0, { k: 'cmd', c: { k: 'zzz' } } as never); p.say(1, { k: 'set', speed: 1 }); expect(p.room.speed).toBe(6);
  for (const raw of [null, 5, {}, { in: { shape: '9-9-9', tempo: 99, focus: '__proto__' }, out: null, players: { 1: { in: 'x' } }, mentality: 1e9, pos: { in: { 3: [NaN, 1] } } }]) { const t = clean(raw, ids(0), ids(1)); const m = new Match(new Side(T[0], t), new Side(T[1], MANAGERS.liv().tactic), 3); for (let i = 0; i < 400; i++) m.step(); expect(Number.isFinite(m.ball.x)).toBe(true); expect(t.mentality).toBeLessThanOrEqual(5); }
});
test('복제한 경기는 원본과 똑같이 진행된다', () => { const m = mk(11); for (let i = 0; i < 3000; i++) m.step(); const c = clone(m); for (let i = 0; i < 3000; i++) { m.step(); c.step(); } expect(c.sum()).toBe(m.sum()); });
test('핵심 장면 보기는 대부분을 건너뛰되 골, 퇴장, VAR 앞뒤는 보여준다', () => {
  for (const seed of [21, 22]) {
    const m = mk(seed), s = new Scout(); s.reset(m, 0, 3, null); let tick = 0; const skipped: [number, number][] = [];
    while (!m.over) { s.run(tick, 1e6); const to = s.skipTo(tick); if (to !== null && to > tick + 10) skipped.push([tick, to]); const end = Math.max(tick + 1, to ?? 0); while (tick < end && !m.over) { m.step(); tick++; } }
    const big = m.events.filter((e) => (e.w ?? 0) >= 3 && e.kind !== 'half' && e.kind !== 'full'); expect(big.length).toBeGreaterThan(0);
    let n = 0; const c = mk(seed), at = new Map<string, number>(); while (!c.over) { const k = c.events.length; c.step(); n++; for (const e of c.events.slice(k)) at.set(e.kind + e.t, n); }
    for (const e of big) { const k = at.get(e.kind + e.t)!; expect(skipped.some(([a, b]) => a < k && b > k - 15)).toBe(false); } expect(skipped.reduce((a, [x, y]) => a + y - x, 0)).toBeGreaterThan(tick * 0.5);
  }
}, 30000);
test('팀 대화는 정해진 때 한 번만, 추천은 경기에 영향을 주지 않는다', () => {
  const m = mk(8), a = m.sum(); for (const w of ['pre', 'half', 'full'] as const) advise(m, 0, w); expect(m.sum()).toBe(a); expect(m.talk(0, 'fire')).toBe(true); expect(m.talk(0, 'fire')).toBe(false); expect(m.talks[0].replies).toHaveLength(11); while (m.half === 1) m.step(); expect(m.canTalk(0)).toBe(true); m.talk(0, 'trust'); expect(m.talkOne(0, m.sides[0].ps[3].d.id, 'lift')).toBe(true);
  expect(m.sides[0].ps.every((p) => Math.abs(p.mood) <= 1)).toBe(true); while (!m.over) m.step(); expect(m.talk(0, 'praise')).toBe(true);
});
test('첫 사람이 두 팀을 정하고, 각자 자기 팀만 바꾸며, 같은 팀이나 없는 팀은 거절한다', () => {
  const p = pair(); p.say(0, { k: 'join', token: 'aa', name: '가', team: 1, teams: ['tot', 'new'] }); p.say(1, { k: 'join', token: 'bb', name: '나', teams: ['ars', 'liv'] });
  expect(p.c[0].st!.you).toBe(1); expect(p.c[1].st!.teams).toEqual(['tot', 'new']);
  p.say(1, { k: 'ready', on: true, plan: plan(0) }); p.say(1, { k: 'team', id: 'new' }); expect(p.c[0].st!.teams).toEqual(['tot', 'new']); p.say(1, { k: 'team', id: 'xxx' }); expect(p.c[0].st!.teams).toEqual(['tot', 'new']);
  expect(p.c[0].st!.seats[0]!.ready).toBe(true); p.say(1, { k: 'team', id: 'mci' }); expect(p.c[0].st!.teams).toEqual(['mci', 'new']); expect(p.c[0].st!.seats[0]!.ready).toBe(false);
  p.say(0, { k: 'set', flip: true }); expect(p.c[0].st!.teams).toEqual(['new', 'mci']); expect(p.c[0].st!.you).toBe(0);
  const q = pair(); q.say(0, { k: 'join', token: 'aa', name: '가', teams: ['ars', 'ars'] }); expect(q.c[0].st!.teams).toEqual(['ars', 'liv']);
});
test('어떤 두 팀이 만나도 네 유니폼 색이 서로 구별된다', () => {
  for (const a of CLUBS) for (const b of CLUBS) if (a !== b) { const k = kitsOf(a.id, b.id).map((x) => x[0]); for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) expect(gap(k[i], k[j]), `${a.id} ${b.id} ${i}${j}`).toBeGreaterThan(155); }
});
test('방이 비워진 뒤 친구가 먼저 들어와도, 돌아온 방장이 자리와 팀을 되찾는다', () => {
  for (const team of [0, 1] as const) {
    const p = pair(); p.say(1, { k: 'join', token: 'bb', name: '친구' }); p.say(1, { k: 'ready', on: true, plan: plan(0) }); p.say(0, { k: 'join', token: 'aa', name: '방장', team, teams: ['tot', 'new'] });
    expect(p.c[0].st!.you).toBe(team); expect(p.c[1].st!.you).toBe(1 - team); expect(p.c[1].st!.host).toBe(team); expect(p.c[1].st!.teams).toEqual(['tot', 'new']); expect(p.c[1].st!.seats[1 - team]!.ready).toBe(false);
  }
});
test('대기실에서 상대가 전술을 짜는 중인지 알려주고, 나가면 지운다', () => {
  const p = pair(); p.say(0, { k: 'join', token: 'aa', name: '가', team: 0 }); p.say(1, { k: 'join', token: 'bb', name: '나' }); p.say(0, { k: 'ready', on: true, plan: plan(0) }); p.say(1, { k: 'at', tac: true });
  expect(p.c[0].st!.seats[1]!.tac).toBe(true); expect(p.c[0].st!.seats[0]!.ready).toBe(true); p.room.leave(1, 0); expect(p.c[0].st!.seats[1]).toMatchObject({ on: false, tac: false });
});

test('방 서버가 하프타임과 경기 끝 신호를 거부하지 않는다', async () => {
  const { HALF_MIN, OVER_MIN } = await import('../src/net/room.ts'), { Match, Side } = await import('../src/engine/match.ts'), { MANAGERS } = await import('../src/engine/tactics.ts');
  const all = JSON.parse(readFileSync(new URL('../src/data/teams.json', import.meta.url), 'utf8'));
  for (let i = 0; i < 4; i++) { const [a, b] = [all[i * 4], all[i * 5 + 1]], m = new Match(new Side(a, MANAGERS[a.id]().tactic), new Side(b, MANAGERS[b.id]().tactic), 300 + i); let n = 0, half = 0; while (!m.over && n < 60000) { m.step(); n++; if (!half && m.half === 2) half = n; } expect(half).toBeGreaterThan(HALF_MIN * 1.15); expect(n).toBeGreaterThan(OVER_MIN * 1.15); }
}, 60000);

/** 드래프트 방: 둘이 들어와 준비까지 마친 상태 */
const drafting = (size = 14, sec = 15) => { const p = pair(); p.say(0, { k: 'join', token: 'aa', name: '가', team: 0 }); p.say(1, { k: 'join', token: 'bb', name: '나' }); p.say(0, { k: 'set', draft: { size, sec, pool: 'mix' } }); p.say(0, { k: 'ready', on: true }); p.say(1, { k: 'ready', on: true }); return p; };
const boardOf = (p: ReturnType<typeof pair>, i = 0) => replay(T, p.c[i].st!.draft!), firstOk = (p: ReturnType<typeof pair>, t: 0 | 1) => { const b = boardOf(p, t); return b.sets[t].find((x) => allowed(b.squads[t], x, p.c[t].st!.draft!.size))!.id; };
test('드래프트: 방장만 켜고, 둘 다 준비하면 동시에 뽑고, 끝나면 뽑은 팀으로 경기한다', () => {
  const p = pair(); p.say(0, { k: 'join', token: 'aa', name: '가', team: 0 }); p.say(1, { k: 'join', token: 'bb', name: '나' }); p.say(1, { k: 'set', draft: { size: 14, sec: 15, pool: 'mix' } }); expect(p.c[0].st!.draft).toBe(null);
  p.say(0, { k: 'set', draft: { size: 99, sec: 15, pool: 'mix' } }); expect(p.c[0].st!.draft).toBe(null);
  const q = drafting(); expect(q.room.phase).toBe('draft'); const seen = new Set<number>();
  for (let r = 0; r < 14; r++) {
    const before = boardOf(q), a = firstOk(q, 0), b = firstOk(q, 1); q.say(0, { k: 'pick', id: a, r }); expect(q.c[1].st!.draft!.done).toEqual([true, false]); expect(q.c[1].st!.draft!.mine).toBe(null); expect(JSON.stringify(q.c[1].st!.draft!.picks)).not.toContain(String(a)); // 상대가 고른 선수는 라운드가 끝나야 보인다
    q.say(0, { k: 'pick', id: b, r }); q.say(1, { k: 'pick', id: b, r }); const now = boardOf(q, 1); expect(now.round).toBe(r + 1); expect(now.squads[0].at(-1)!.id).toBe(a); expect(now.squads[1].at(-1)!.id).toBe(b); if (!now.done) expect(now.sets[1].map((x) => x.id)).toEqual(before.sets[0].filter((x) => x.id !== a).map((x) => x.id)); seen.add(a); seen.add(b);
  }
  expect(seen.size).toBe(28); expect(q.room.phase).toBe('lobby'); expect(boardOf(q)).toEqual(boardOf(q, 1)); const B = boardOf(q);
  for (const s of B.squads) { expect(s.length).toBe(14); expect(s.some((x) => x.sub === 'Goalkeeper')).toBe(true); const t = draftTeam(T[0], s, '팀'); expect(new Set(t.players.map((x) => x.no)).size).toBe(14); }
  const side = (t: 0 | 1) => new Side(draftTeam(T[t], B.squads[t], '팀'), draftTactic(B.squads[t])), m = new Match(side(0), side(1), 3); for (let i = 0; i < 30000 && !m.over; i++) m.step(); expect(m.over).toBe(true);
  const mk2 = (t: 0 | 1): Plan => { const s = side(t); return { xi: s.ps.map((x) => x.d.id), tac: s.tac }; }; q.say(0, { k: 'ready', on: true, plan: mk2(0) }); q.say(1, { k: 'ready', on: true, plan: mk2(1) }); expect(q.room.phase).toBe('play'); expect(q.c[1].st!.draft!.picks[0]).toHaveLength(14);
});
test('드래프트: 시간이 지나면 자동으로 뽑고, 한쪽이 나가면 시간이 멈추고, 돌아오면 이어진다', () => {
  const p = drafting(); p.wait(10000); expect(p.c[0].st!.draft!.picks[0]).toHaveLength(0); p.wait(10000); expect(p.c[0].st!.draft!.picks[0]).toEqual([0]); expect(boardOf(p).auto[0]).toEqual([true, true]);
  p.say(0, { k: 'pick', id: firstOk(p, 0), r: 0 }); expect(p.c[0].st!.draft!.done[0]).toBe(false); // 지난 차례의 지명은 버린다
  p.room.leave(1, 20100); p.wait(60000); expect(p.c[0].st!.draft!.picks[0]).toHaveLength(1); p.say(1, { k: 'join', token: 'bb', name: '나' }); expect(p.c[1].st!.phase).toBe('draft'); expect(p.c[1].st!.draft!.left).toBeGreaterThan(5); p.wait(17500); expect(p.c[0].st!.draft!.picks[0]).toHaveLength(2);
  p.wait(17500 * 13); expect(p.room.phase).toBe('lobby'); expect(boardOf(p).done).toBe(true);
});
test('드래프트: 홈과 원정을 바꿔도 뽑은 팀은 그대로고, 다시 뽑거나 끌 수 있다', () => {
  const p = drafting(); p.wait(17500 * 15); const d = p.c[0].st!.draft!; expect(d.swap).toBe(false); p.say(0, { k: 'set', flip: true }); expect(p.c[0].st!.you).toBe(1); expect(p.c[0].st!.draft!.swap).toBe(true); expect(p.c[0].st!.draft!.picks).toEqual(d.picks);
  p.say(0, { k: 'set', draft: { size: 16, sec: 30, pool: 'star' } }); expect(p.c[0].st!.draft!.picks[0]).toHaveLength(0); expect(p.c[0].st!.draft!.swap).toBe(false); p.say(0, { k: 'set', draft: null }); expect(p.c[0].st!.draft).toBe(null);
  p.say(0, { k: 'ready', on: true }); expect(p.c[0].st!.seats[1]!.ready).toBe(false); // 구단 대결은 전술 없이 준비할 수 없다
});
test('드래프트: 묶음은 겹치지 않고 비슷하며, 상대가 골키퍼만 뽑아도 골키퍼를 구한다', () => {
  for (const pool of POOLS) for (let s = 1; s <= 40; s++) { const [a, b] = sets(T, s * 7919, pool), avg = (l: { ca: number }[]) => l.reduce((x, y) => x + y.ca, 0) / l.length; expect(new Set([...a, ...b].map((x) => x.id)).size).toBe(40); expect(Math.abs(avg(a) - avg(b))).toBeLessThan(2);
    const picks: [number[], number[]] = [[], []]; for (let r = 0; r < 14; r++) { const B = replay(T, { seed: s * 7919, pool, size: 14, picks }), g = (t: 0 | 1, gk: boolean) => { const l = B.sets[t].filter((x) => allowed(B.squads[t], x, 14)); return (l.find((x) => (x.sub === 'Goalkeeper') === gk) ?? l[0]).id; }; picks[0].push(g(0, true)); picks[1].push(g(1, false)); }
    const B = replay(T, { seed: s * 7919, pool, size: 14, picks }); for (const q of B.squads) expect(q.filter((x) => x.sub === 'Goalkeeper').length).toBeGreaterThan(0); expect(B.auto.flat().some(Boolean)).toBe(false); }
});

test('대답 없이 조용해진 쪽은 나간 것으로 보고 멈추고, 같은 자리로 돌아온다', () => {
  const got: ToClient[][] = [[], [], [], []], dropped: number[] = [], room = new Room((id, m) => got[id].push(m), () => 0.4, (id) => dropped.push(id)); let now = 0; const mute = new Set<number>(), done = [0, 0, 0, 0];
  const say = (i: number, m: ToServer) => room.receive(i, JSON.stringify(m), now), wait = (ms: number) => { for (const e = now + ms; now < e; ) { now += 150; room.poll(now); for (const i of [0, 1, 2, 3]) { for (; done[i] < got[i].length; done[i]++) if (got[i][done[i]].k === 'ping' && !mute.has(i)) say(i, { k: 'pong' }); } } }, last = (i: number) => got[i].filter((m): m is State => m.k === 'state').at(-1)!;
  say(0, { k: 'join', token: 'aa', name: '가', team: 0 }); say(1, { k: 'join', token: 'bb', name: '나' }); say(0, { k: 'ready', on: true, plan: plan(0) }); say(1, { k: 'ready', on: true, plan: plan(1) }); say(0, { k: 'ready', on: true }); say(1, { k: 'ready', on: true }); wait(30000); expect(dropped).toEqual([]); expect(last(0).seats[1]!.on).toBe(true);
  mute.add(1); wait(15000); expect(dropped).toEqual([1]); expect(last(0).seats[1]!.on).toBe(false); const f = () => (got[0].filter((m) => m.k === 'f').at(-1) as { to: number }).to, at = f(); wait(9000); expect(f()).toBe(at);
  say(2, { k: 'join', token: 'zz', name: '나' }); expect(last(2).you).toBe(1); expect(last(2).plans).toBeTruthy(); wait(5000); expect(f()).toBeGreaterThan(at); say(3, { k: 'join', token: 'yy', name: '다' }); expect(got[3].some((m) => m.k === 'err')).toBe(true);
  got[3].length = done[3] = 0; say(3, { k: 'join', token: 'xx', name: '나' }); expect(last(3).you).toBe(1); expect(got[2].some((m) => m.k === 'err')).toBe(true); expect(dropped).toEqual([1, 2]); wait(3000); expect(last(0).seats[1]!.on).toBe(true);
});
test('쉬는 시간이 열리기 직전에 둘 다 준비를 눌러도 후반이 바로 시작한다', async () => {
  const { HALF_MIN } = await import('../src/net/room.ts'), run = (both: boolean) => { const p = pair(); kick(p); p.say(0, { k: 'ready', on: true }); p.say(1, { k: 'ready', on: true }); while (p.c[0].to < HALF_MIN + 50) p.wait(2000); p.say(0, { k: 'ready', on: true }); if (both) p.say(1, { k: 'ready', on: true }); p.say(0, { k: 'half' }); p.say(1, { k: 'half' }); const at = p.c[0].to; p.wait(3000); return [p, at] as const; };
  const [p, at] = run(true); expect(p.c[0].to).toBeGreaterThan(at + 50); expect(p.c[0].st!.seats.every((s) => !s!.ready)).toBe(true);
  const [q, a2] = run(false); expect(q.c[0].to - a2).toBeLessThan(10); q.say(1, { k: 'ready', on: true }); q.wait(3000); expect(q.c[0].to).toBeGreaterThan(a2 + 50);
});
