/** 옛 주소(touchline)에 남기는 연결부. 화면은 새 주소로 넘기고, 이미 열려 있던 화면의 친구 대결은 새 주소와 같은 방으로 잇는다 */
import site, { MatchRoom } from './index.ts';
export { MatchRoom };
const TO = 'https://gameplan.aot-life-sim.workers.dev';
export default {
  async fetch(q: Request, env: { ROOMS: any; ASSETS: { fetch(q: Request): Promise<Response> } }): Promise<Response> {
    const u = new URL(q.url); return u.pathname.startsWith('/ws/') ? site.fetch(q, env) : Response.redirect(TO + u.pathname + u.search, 302); // #초대 코드는 브라우저가 그대로 들고 간다
  },
};
