/** Node용 연결부: 개발 서버와 npm run host가 함께 쓴다 */
import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocketServer, type WebSocket } from 'ws';
import { Room } from '../src/net/room.ts';
export function attach(http: Pick<Server, 'on'>) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16384 }), rooms = new Map<string, { room: Room; socks: Map<number, WebSocket>; idle: number }>(); let next = 1;
  setInterval(() => { const now = Date.now(); for (const [code, r] of rooms) { if (r.room.live) r.room.poll(now); if (r.socks.size) r.idle = now; else if (now - r.idle > 600000) rooms.delete(code); } }, 150).unref();
  http.on('upgrade', (req: IncomingMessage, sock: Duplex, head: Buffer) => {
    const code = /^\/ws\/([a-z0-9]{6,12})$/.exec(req.url ?? '')?.[1]; if (!code) return; // 다른 경로는 Vite 몫
    let r = rooms.get(code);
    if (!r) { if (rooms.size >= 200) return void sock.destroy(); const socks = new Map<number, WebSocket>(); r = { socks, idle: Date.now(), room: new Room((id, m) => socks.get(id)?.send(JSON.stringify(m)), Math.random, (id) => socks.get(id)?.terminate()) }; rooms.set(code, r); }
    const R = r;
    wss.handleUpgrade(req, sock, head, (ws) => {
      const id = next++; R.socks.set(id, ws);
      ws.on('message', (d) => R.room.receive(id, String(d), Date.now()));
      ws.on('close', () => { R.socks.delete(id); R.room.leave(id, Date.now()); }); ws.on('error', () => ws.close());
    });
  });
}
