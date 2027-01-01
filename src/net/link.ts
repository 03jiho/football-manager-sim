/** 방과의 연결. 끊기면 다시 붙고, 새로고침해도 같은 자리로 돌아온다 */
import type { ToClient, ToServer } from './room.ts';
export const newCode = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(8)); return [...b].map((v) => a[v % a.length]).join(''); };
/** 저장이 막힌 브라우저에서도 방에는 들어갈 수 있게 한다 */
const mem = new Map<string, string>(), keep = { getItem: (k: string) => { try { return sessionStorage.getItem(k) ?? mem.get(k) ?? null; } catch { return mem.get(k) ?? null; } }, setItem: (k: string, v: string) => { mem.set(k, v); try { sessionStorage.setItem(k, v); } catch { /* 이 탭이 열려 있는 동안만 기억한다 */ } } };
export class Link {
  private ws: WebSocket | null = null; private dead = false; private wait = 500; private last = 0; private beat: ReturnType<typeof setInterval>; private code: string; private name: string; private team?: 0 | 1; private teams?: [string, string];
  on: (m: ToClient) => void = () => {}; status: (ok: boolean) => void = () => {};
  constructor(code: string, name: string, team?: 0 | 1, teams?: [string, string]) { this.code = code; this.name = name; this.team = team; this.teams = teams; const s = keep.getItem('tl-' + code + '-t')?.split(','); if (!teams && s?.length === 3) { this.team = s[0] === '1' ? 1 : 0; this.teams = [s[1], s[2]]; } this.open(); this.beat = setInterval(() => this.check(), 2000); addEventListener('online', this.check); document.addEventListener('visibilitychange', this.check); }
  /** 경기 중에는 서버가 3초마다 묻는다. 10초 넘게 조용하면 끊긴 것으로 보고 새로 잇는다 */
  private check = () => { const w = this.ws; if (this.dead || !this.last || !w || w.readyState !== 1 || performance.now() - this.last < 10000) return; w.onclose = w.onmessage = null; w.close(); this.last = 0; this.status(false); this.open(); };
  /** 이 탭에서 들어갔던 방인가 */
  static known(code: string) { return keep.getItem('tl-' + code + '-t') ? 'host' : keep.getItem('tl-' + code) ? 'guest' : ''; }
  private open() {
    if (this.dead) return;
    const key = 'tl-' + this.code, token = keep.getItem(key) ?? newCode() + newCode(); keep.setItem(key, token);
    const ws = (this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${this.code}`));
    ws.onopen = () => { this.wait = 500; this.status(true); this.send({ k: 'join', token, name: this.name, team: this.team, teams: this.teams }); };
    ws.onmessage = (e) => { const m = JSON.parse(e.data as string) as ToClient; if (m.k === 'ping') { this.last = performance.now(); return this.send({ k: 'pong' }); } if (this.last) this.last = m.k === 'state' && m.phase !== 'play' && m.phase !== 'draft' ? 0 : performance.now(); if (m.k === 'err') this.dead = true; else if (m.k === 'state' && this.teams) { this.team = m.you; this.teams = m.teams; keep.setItem('tl-' + this.code + '-t', [m.you, ...m.teams].join()); } this.on(m); };
    ws.onclose = () => { if (this.dead) return; this.last = 0; this.status(false); setTimeout(() => this.open(), this.wait); this.wait = Math.min(5000, this.wait * 1.7); };
  }
  send(m: ToServer) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  close() { this.dead = true; clearInterval(this.beat); removeEventListener('online', this.check); document.removeEventListener('visibilitychange', this.check); this.ws?.close(); }
}
