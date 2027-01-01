import { defineConfig } from 'vite';
import { attach } from './server/ws.ts';
export default defineConfig(({ mode }) => ({ plugins: [
  { name: 'rooms', configureServer(s) { if (s.httpServer) attach(s.httpServer as never); } },
  // 공개용 빌드에는 선수 사진 주소를 아예 싣지 않는다
  { name: 'no-photos', enforce: 'pre', transform(code, id) { return mode === 'public' && id.endsWith('teams.json') ? JSON.stringify(JSON.parse(code), (k, v) => (k === 'img' ? undefined : v)) : null; } },
] }));
