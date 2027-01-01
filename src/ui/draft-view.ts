/** 드래프트 화면. 왼쪽은 지금 들고 있는 묶음, 오른쪽은 고른 선수의 정보와 두 사람의 명단 */
import { allowed, LINES, lineOfPlayer, missing, replay, suggestPick, type Board } from '../engine/draft.ts';
import { KO, type Attrs } from '../engine/attrs.ts';
import type { PlayerData, TeamData } from '../engine/match.ts';
import { TRAITS, traitsOf } from '../engine/traits.ts';
import type { State } from '../net/room.ts';
import { shortName, tellApart } from '../engine/names.ts';
interface Kit { img(p: PlayerData): string; star(v: number): string; crest(id: string, n?: number): string; esc(s: string): string; chip(p: PlayerData): string; send(id: number, r: number): void; quit(): void; mark: string }
const POSN: Record<string, string> = { Goalkeeper: '골키퍼', 'Centre-Back': '센터백', 'Left-Back': '왼쪽 풀백', 'Right-Back': '오른쪽 풀백', 'Defensive Midfield': '수비형 미드필더', 'Central Midfield': '중앙 미드필더', 'Attacking Midfield': '공격형 미드필더', 'Left Winger': '왼쪽 윙어', 'Right Winger': '오른쪽 윙어', 'Left Midfield': '왼쪽 미드필더', 'Right Midfield': '오른쪽 미드필더', 'Centre-Forward': '스트라이커', 'Second Striker': '세컨드 스트라이커' };
const KEYS: (keyof Attrs)[][] = [['reflexes', 'handling', 'oneOnOnes', 'aerial', 'positioning', 'kicking'], ['tackling', 'marking', 'positioning', 'heading', 'pace', 'passing'], ['passing', 'vision', 'tackling', 'stamina', 'dribbling', 'longShots'], ['finishing', 'dribbling', 'pace', 'offTheBall', 'crossing', 'heading']];
const age = (p: PlayerData) => Math.floor((Date.parse('2027-01-01') - Date.parse(p.dob)) / 31557600000);
export class DraftView {
  private root: HTMLElement; private all: TeamData[]; private k: Kit; private st!: State; private board!: Board; private sel = 0; private marks = new Set<number>(); private end = 0; private sent = -1; private timer = 0; private clubs = new Map<number, string>(); private show: 0 | 1 = 0; private seen = -1; private seed = 0;
  constructor(root: HTMLElement, all: TeamData[], k: Kit) { this.root = root; this.all = all; this.k = k; for (const t of all) for (const p of t.players) this.clubs.set(p.id, t.id); this.timer = window.setInterval(() => this.tick(), 200); }
  close() { clearInterval(this.timer); }
  /** 서버 소식이 올 때마다 다시 그린다 */
  update(q: State) {
    const d = q.draft!; if (this.seed !== d.seed) { this.seed = d.seed; this.marks.clear(); this.seen = -1; this.sent = -1; } this.st = q; this.board = replay(this.all, d); this.end = performance.now() + d.left * 1000;
    if (this.seen !== this.board.round) { this.seen = this.board.round; this.sel = 0; } if (d.mine) this.sel = d.mine; this.sent = d.done[q.you] ? this.board.round : -1; this.draw();
  }
  private get here() { return this.st.seats.every((s) => s?.on); }
  private get mine() { return this.board.sets[this.st.you]; }
  private get locked() { return this.st.draft!.done[this.st.you] || this.sent === this.board.round; }
  private can(p: PlayerData) { return allowed(this.board.squads[this.st.you], p, this.st.draft!.size); }
  /** 시간이 다 되면 고르던 선수, 찜한 선수, 추천 선수 순으로 대신 뽑는다 */
  private fallback() { const S = this.mine.filter((p) => this.can(p)), own = this.board.squads[this.st.you]; return (S.find((p) => p.id === this.sel) ?? suggestPick(S.filter((p) => this.marks.has(p.id)), own, this.st.draft!.size) ?? suggestPick(S, own, this.st.draft!.size))?.id ?? 0; }
  private pick(id: number) { if (this.locked || !this.here) return; this.sel = id; this.sent = this.board.round; this.k.send(id, this.board.round); this.draw(); }
  private tick() {
    const el = this.root.querySelector<HTMLElement>('#dt'); if (!el || !this.st) return; const d = this.st.draft!;
    if (!this.here) { el.textContent = '멈춤'; return; } const left = Math.max(0, (this.end - performance.now()) / 1000), s = Math.min(d.sec, Math.ceil(left)); if (el.textContent !== String(s)) el.textContent = String(s); el.classList.toggle('low', s <= 5 && !this.locked);
    this.root.querySelector<HTMLElement>('#db')!.style.transform = `scaleX(${Math.min(1, left / d.sec)})`; if (left <= 0 && !this.locked) this.pick(this.fallback());
  }
  private info(p: PlayerData | undefined) {
    const { esc, img, star, crest } = this.k, me = this.st.you; if (!p) return `<div class="dinf none"><p>왼쪽에서 선수를 누르면 능력치가 여기에 나옵니다.</p></div>`;
    const inSet = this.mine.includes(p), no = inSet && !this.can(p), gk = p.sub === 'Goalkeeper', picked = this.locked && this.sel === p.id;
    return `<div class="dinf"><div class="dih">${img(p)}<div><b>${esc(p.name)}</b><span>${POSN[p.sub] ?? ''}, 만 ${age(p)}세, ${p.foot === 'left' ? '왼발' : p.foot === 'both' ? '양발' : '오른발'}, ${p.h}cm</span><span class="dcl">${crest(this.clubs.get(p.id)!, 18)}${star(p.ca)}</span></div></div>
      <div class="attrs">${KEYS[lineOfPlayer(p)].map((a) => `<div><span>${KO[a]}</span><span class="${p.attrs[a] >= 16 ? 'hi' : p.attrs[a] <= 7 ? 'lo' : ''}">${p.attrs[a]}</span></div>`).join('')}</div><p class="note">${traitsOf(p).slice(0, 3).map((t) => TRAITS[t].name).join(', ')}</p>
      ${inSet ? `<div class="dgo"><button id="dk" class="on" ${this.locked || no || !this.here ? 'disabled' : ''}>${picked ? '뽑았습니다' : '이 선수 뽑기'}</button><button id="dm" aria-pressed="${this.marks.has(p.id)}">${this.marks.has(p.id) ? '찜 취소' : '찜하기'}</button></div>${no ? `<p class="note">${gk ? '골키퍼는 두 명까지만 뽑을 수 있습니다.' : '골키퍼가 없어서 마지막 차례에는 골키퍼를 뽑아야 합니다.'}</p>` : ''}` : `<p class="note">${this.board.squads[me].includes(p) ? '내가 뽑은 선수입니다.' : '상대가 뽑은 선수입니다.'}</p>`}</div>`;
  }
  private draw() {
    const q = this.st, d = q.draft!, me = q.you, op = (1 - me) as 0 | 1, B = this.board, { esc, img, star, chip, crest } = this.k, nm = (t: number) => esc(q.seats[t]?.name ?? '친구'), all = [...this.mine, ...B.squads[0], ...B.squads[1]], sp = all.find((p) => p.id === this.sel); tellApart(all);
    const last = B.round ? ([me, op] as const).map((t) => `${t === me ? '나' : nm(t)} <b>${esc(shortName(B.squads[t][B.round - 1]))}</b>${B.auto[B.round - 1][t] ? '(자동)' : ''}`).join(', ') : '', need = missing(B.squads[me]), stat = (t: number) => (!q.seats[t]?.on ? '나감' : d.done[t] || (t === me && this.locked) ? '골랐음' : '고르는 중');
    const row = (p: PlayerData) => { const no = !this.can(p); return `<div class="dc${p.id === this.sel ? ' sel' : ''}${this.locked && p.id === this.sel ? ' got' : ''}${no ? ' no' : ''}"><button data-p="${p.id}">${img(p)}<span><b>${esc(shortName(p))}</b><small>${chip(p)}<i class="ag">${age(p)}세</i>${star(p.ca)}</small></span></button><button class="mk" data-m="${p.id}" aria-pressed="${this.marks.has(p.id)}" aria-label="${esc(shortName(p))} 찜하기">찜</button></div>`; };
    const show = this.show ? op : me, squad = B.squads[show], scroll = this.root.querySelector<HTMLElement>('.dset')?.scrollTop ?? 0;
    this.root.innerHTML = `<div class="dr"><header class="drh">${this.k.mark}<div class="dn"><b>${B.round + 1}번째 차례</b><small>${d.size}명을 뽑습니다</small></div><div class="dtm"><output id="dt" aria-label="남은 시간"></output><i><u id="db"></u></i></div><div class="dst">${([me, op] as const).map((t) => `<span class="${stat(t) === '골랐음' ? 'ok' : ''}">${crest(q.teams[t], 24)}<b>${nm(t)}</b><em>${stat(t)}</em></span>`).join('')}</div><span id="net" class="note"></span><button id="re">나가기</button></header>
      <p class="dl" role="status">${!this.here ? '상대가 나가서 시간을 멈췄습니다. 같은 링크로 돌아오면 이어집니다.' : this.locked ? `${nm(op)} 님이 고르면 묶음을 맞바꿉니다.` : last ? `지난 차례: ${last}. 이제 ${nm(op)} 님이 남긴 묶음입니다.` : '한 명을 뽑으면 남은 묶음은 상대에게 넘어갑니다. 아쉬운 선수는 찜해 두세요. 두 차례 뒤에 돌아옵니다.'}</p>
      <main class="dset">${LINES.map((n, i) => { const l = this.mine.filter((p) => lineOfPlayer(p) === i).sort((a, b) => b.ca - a.ca || a.id - b.id); return `<section><h2>${n} <small>${l.length}명</small></h2>${l.map(row).join('') || '<p class="note">남은 선수가 없습니다.</p>'}</section>`; }).join('')}</main>
      <aside class="dsd">${this.info(sp)}<div class="dsq"><div class="grp">${([me, op] as const).map((t, i) => `<button data-sh="${i}" class="${this.show === i ? 'on' : ''}">${i ? nm(t) : '내 명단'} ${B.squads[t].length}/${d.size}</button>`).join('')}</div>${this.show ? '' : `<p class="note">${need.length ? `아직 빈 자리: ${need.join(', ')}` : '모든 자리를 채웠습니다.'}</p>`}
      ${LINES.map((n, i) => { const l = squad.filter((p) => lineOfPlayer(p) === i); return `<div class="dln"><span>${n}</span><div>${l.map((p) => `<button data-p="${p.id}">${chip(p)}${esc(shortName(p))}</button>`).join('') || '<small>없음</small>'}</div></div>`; }).join('')}</div></aside></div>`;
    const S = this.root.querySelector<HTMLElement>('.dset')!; S.scrollTop = scroll; const on = (s: string, f: (b: HTMLElement) => void) => this.root.querySelectorAll<HTMLElement>(s).forEach((b) => (b.onclick = () => f(b)));
    const mark = (id: number) => { if (!this.marks.delete(id)) this.marks.add(id); this.draw(); };
    on('[data-p]', (b) => { if (this.locked && this.mine.some((p) => p.id === Number(b.dataset.p))) return; this.sel = Number(b.dataset.p); this.draw(); }); on('[data-m]', (b) => mark(Number(b.dataset.m))); on('#dk', () => this.pick(this.sel)); on('#dm', () => mark(this.sel)); on('[data-sh]', (b) => { this.show = Number(b.dataset.sh) as 0 | 1; this.draw(); }); on('#re', () => this.k.quit());
    this.tick();
  }
}
