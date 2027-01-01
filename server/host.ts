/** 같은 공유기 안의 친구와 하기: npm run host → 화면에 나온 주소로 접속 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { attach } from './ws.ts';
const root = fileURLToPath(new URL('../dist', import.meta.url)), port = Number(process.env.PORT ?? 5190), type: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const http = createServer(async (q, a) => {
  try { const u = decodeURIComponent(new URL(q.url ?? '/', 'http://x').pathname), f = normalize(join(root, u === '/' ? 'index.html' : u)); if (!f.startsWith(root + sep)) throw 0; const b = await readFile(f); a.writeHead(200, { 'content-type': type[extname(f)] ?? 'application/octet-stream' }).end(b); } catch { a.writeHead(404).end('없는 주소입니다.'); }
});
attach(http);
http.listen(port, () => { console.log(`이 컴퓨터: http://localhost:${port}`); for (const l of Object.values(networkInterfaces()).flat()) if (l?.family === 'IPv4' && !l.internal) console.log(`같은 공유기의 친구: http://${l.address}:${port}`); });
