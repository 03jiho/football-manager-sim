/** Cloudflare용 연결부. 방 하나가 Durable Object 하나다 */
import { Room } from '../src/net/room.ts';
declare const WebSocketPair: new () => { 0: any; 1: any };
export class MatchRoom {
  private socks = new Map<number, any>(); private next = 1; private timer: ReturnType<typeof setInterval> | null = null;
  private room = new Room((id, m) => { try { this.socks.get(id)?.send(JSON.stringify(m)); } catch { /* 닫히는 중 */ } }, Math.random, (id) => { try { this.socks.get(id)?.close(1000, 'silent'); } catch { /* 이미 닫힘 */ } });
  async fetch(): Promise<Response> {
    const pair = new WebSocketPair(), ws = pair[1], id = this.next++; ws.accept(); this.socks.set(id, ws);
    const end = () => { if (!this.socks.delete(id)) return; this.room.leave(id, Date.now()); this.clock(); };
    ws.addEventListener('message', (e: { data: unknown }) => { if (typeof e.data === 'string') this.room.receive(id, e.data, Date.now()); this.clock(); }); ws.addEventListener('close', end); ws.addEventListener('error', end);
    return new Response(null, { status: 101, webSocket: pair[0] } as ResponseInit);
  }
  /** 경기 중이고 누군가 있을 때만 시계를 돌린다 */
  private clock() { const on = this.room.live && this.socks.size > 0; if (on && !this.timer) this.timer = setInterval(() => { this.room.poll(Date.now()); this.clock(); }, 150); else if (!on && this.timer) { clearInterval(this.timer); this.timer = null; } }
}
export default {
  async fetch(q: Request, env: { ROOMS: any; ASSETS: { fetch(q: Request): Promise<Response> } }): Promise<Response> {
    const code = /^\/ws\/([a-z0-9]{6,12})$/.exec(new URL(q.url).pathname)?.[1]; if (!code) return env.ASSETS.fetch(q);
    if (q.headers.get('upgrade') !== 'websocket') return new Response('웹소켓 주소입니다.', { status: 426 });
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(q);
  },
};
