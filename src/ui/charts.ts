/** 경기 중에 모으는 자리와 패스 기록, 그것으로 그리는 히트맵, 패스맵, 슛 지도. 좌표는 모두 오른쪽으로 공격하는 기준이다 */
import { clockOf, H, W, type Match, type Shot } from '../engine/match.ts';
import { shortName } from '../engine/names.ts';
const NX = 42, NY = 27, esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export interface Spot { team: 0 | 1; grid: Float32Array; n: number; x: number; y: number; k: number; sec: number }
export class Track {
  on = new Map<number, Spot>();
  /** 공이 살아 있는 동안 1초마다 부른다 */
  see(m: Match) {
    if (m.dead) return;
    m.sides.forEach((s, t) => s.ps.forEach((p) => {
      if (p.off) return; let q = this.on.get(p.d.id); if (!q) this.on.set(p.d.id, (q = { team: t as 0 | 1, grid: new Float32Array(NX * NY), n: 0, x: 0, y: 0, k: 0, sec: 0 }));
      const x = m.fx(t, p.x), y = m.fy(t, p.y), i = Math.max(0, Math.min(NX - 1, Math.floor((x / W) * NX))), j = Math.max(0, Math.min(NY - 1, Math.floor((y / H) * NY))); q.grid[j * NX + i]++; q.n++;
      if (m.poss === t) { q.x += x; q.y += y; q.k++; }
    }));
  }
}
const lines = '<g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".35"><path d="M.2 .2H104.800V67.800H.2zM52.500 0V68M0 13.800H16.500V54.200H0M105 13.800H88.500V54.200H105M0 24.800H5.500V43.200H0M105 24.800H99.500V43.200H105"/><circle cx="52.500" cy="34" r="9.150"/></g>';
const frame = (body: string, label: string, turf = '#1f4a35') => `<svg class="map" viewBox="-1 -1 107 73" role="img" aria-label="${esc(label)}"><rect width="105" height="68" fill="${turf}"/>${body}<path d="M44 70.300H60M57.500 69.100L60.500 70.300L57.500 71.500" fill="none" stroke="#b7c1d2" stroke-width=".5"/><text class="dir" x="42.500" y="71">공격 방향</text></svg>`;
const HOT = ['#2a6b4a', '#4f8f45', '#93ab3c', '#dcb93a', '#ee8a34', '#e2492f'];
/** 넓게 번지게 한 뒤 여섯 단계 색으로 칠한다 */
export function heat(tr: Track, ids: number[], label: string): string {
  const g = new Float32Array(NX * NY); let any = false; for (const id of ids) { const q = tr.on.get(id); if (q) { any = true; q.grid.forEach((v, i) => (g[i] += v)); } } if (!any) return frame(lines, label);
  let a = g; for (const [dx, dy] of [[1, 0], [0, 1], [1, 0], [0, 1]]) { const b = new Float32Array(a.length); for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { let s = 0, w = 0; [0.12, 0.23, 0.3, 0.23, 0.12].forEach((k, n) => { const X = x + dx * (n - 2), Y = y + dy * (n - 2); if (X >= 0 && Y >= 0 && X < NX && Y < NY) { s += a[Y * NX + X] * k; w += k; } }); b[y * NX + x] = s / w; } a = b; }
  const sorted = [...a].sort((p, q) => p - q), top = sorted[Math.floor(sorted.length * 0.995)] || 1, cw = W / NX, ch = H / NY; let out = '';
  HOT.forEach((c, k) => { let d = ''; for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (a[y * NX + x] / top > 0.1 + k * 0.155) d += `M${(x * cw).toFixed(2)} ${(y * ch).toFixed(2)}h${(cw + 0.05).toFixed(2)}v${(ch + 0.05).toFixed(2)}h-${(cw + 0.05).toFixed(2)}z`; if (d) out += `<path d="${d}" fill="${c}"/>`; });
  return frame(`<defs><filter id="soft" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation="1.3"/></filter><clipPath id="turf"><rect width="105" height="68"/></clipPath></defs><g clip-path="url(#turf)"><g filter="url(#soft)">${out}</g></g>${lines}`, label);
}
export interface Net { nodes: { id: number; no: number; name: string; x: number; y: number; n: number }[]; links: { a: number; b: number; n: number }[]; total: number }
/** 지금 뛰는 열한 명의 평균 자리와 서로 주고받은 성공한 패스 */
export function network(m: Match, t: 0 | 1, tr: Track): Net {
  const s = m.sides[t], ids = new Set(s.ps.filter((p) => !p.off).map((p) => p.d.id)), L = new Map<string, number>(), N = new Map<number, number>(); let total = 0;
  for (const g of s.segs) for (const p of g.passes) if (p.ok && ids.has(p.a) && ids.has(p.b)) { const k = p.a < p.b ? `${p.a}.${p.b}` : `${p.b}.${p.a}`; L.set(k, (L.get(k) ?? 0) + 1); N.set(p.a, (N.get(p.a) ?? 0) + 1); N.set(p.b, (N.get(p.b) ?? 0) + 1); total++; }
  return { total, nodes: s.ps.filter((p) => !p.off).map((p) => { const q = tr.on.get(p.d.id), k = q?.k || 1; return { id: p.d.id, no: p.d.no, name: shortName(p.d), x: Math.max(4.5, Math.min(W - 4.5, q?.k ? q.x / k : m.fx(t, p.x))), y: Math.max(4.5, Math.min(H - 7, q?.k ? q.y / k : m.fy(t, p.y))), n: N.get(p.d.id) ?? 0 }; }), links: [...L].map(([k, n]) => { const [a, b] = k.split('.').map(Number); return { a, b, n }; }).sort((a, b) => b.n - a.n) };
}
/** 원이 겹치면 서로 조금 밀어내고, 이름은 원이나 다른 이름을 덮지 않는 쪽(아래, 위, 오른쪽, 왼쪽, 대각선)에 쓴다 */
export function spread(q: Net): (Net['nodes'][number] & { r: number; lx: number; ly: number; w: number })[] {
  const top = Math.max(1, ...q.nodes.map((n) => n.n)), P = q.nodes.map((n) => ({ ...n, r: 2 + (n.n / top) * 2.1, lx: n.x, ly: n.y, w: [...n.name].length * 2.5 + 0.8 }));
  for (let k = 0; k < 60; k++) { let hit = false; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], dx = b.x - a.x || 0.01 * (j - i), dy = b.y - a.y || 0.01, d = Math.hypot(dx, dy), push = (a.r + b.r + 1 - d) / 2; if (push <= 0.01) continue; hit = true; a.x -= (dx / d) * push; a.y -= (dy / d) * push; b.x += (dx / d) * push; b.y += (dy / d) * push; } for (const p of P) { p.x = Math.max(4.5, Math.min(W - 4.5, p.x)); p.y = Math.max(4.5, Math.min(H - 4.5, p.y)); } if (!hit) break; }
  const over = (a: number[], b: number[]) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), box = (p: (typeof P)[number], x: number, y: number) => [x - p.w / 2, y - 2.3, x + p.w / 2, y + 0.7], done: number[][] = [];
  for (const p of [...P].sort((a, b) => b.n - a.n)) {
    const s = p.r + p.w / 2 + 0.4, d = p.r * 0.7 + p.w / 2, tries = [[0, p.r + 2.7], [0, -p.r - 1.1], [s, 0.8], [-s, 0.8], [d, p.r + 1.9], [-d, p.r + 1.9], [d, -p.r - 0.5], [-d, -p.r - 0.5], [0, p.r + 5.2], [0, -p.r - 3.6]];
    let best = Infinity; for (const [k, [dx, dy]] of tries.entries()) { const b = box(p, p.x + dx, p.y + dy), out = Math.max(0, 0.5 - b[0]) + Math.max(0, b[2] - W + 0.5) + Math.max(0, 0.5 - b[1]) + Math.max(0, b[3] - H + 0.5), c = out * 20 + done.reduce((v, e) => v + over(b, e) * 3, 0) + P.reduce((v, e) => v + (e === p ? 0 : over(b, [e.x - e.r, e.y - e.r, e.x + e.r, e.y + e.r]) * 2), 0) + k * 0.05; if (c < best) { best = c; p.lx = p.x + dx; p.ly = p.y + dy; } }
    done.push(box(p, p.lx, p.ly));
  }
  return P;
}
export function passMap(q: Net, col: string, ink: string, label: string): string {
  const P = spread(q), at = new Map(P.map((n) => [n.id, n])), max = q.links[0]?.n ?? 1, min = Math.max(2, max * 0.14);
  return frame(`${lines}${q.links.filter((l) => l.n >= min).reverse().map((l) => { const a = at.get(l.a)!, b = at.get(l.b)!, k = l.n / max; return `<path d="M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}" stroke="${k > 0.6 ? '#f5c044' : '#f4f1e6'}" stroke-opacity="${(0.3 + k * 0.65).toFixed(2)}" stroke-width="${(0.35 + k * 1.9).toFixed(2)}" stroke-linecap="round"/>`; }).join('')}${P.map((n) => `<circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${n.r.toFixed(2)}" fill="${col}" stroke="#fff" stroke-width=".45"/><text class="no" x="${n.x.toFixed(1)}" y="${(n.y + 0.95).toFixed(1)}" style="fill:${ink}">${n.no || ''}</text>`).join('')}${P.map((n) => `<text class="nm" x="${n.lx.toFixed(1)}" y="${n.ly.toFixed(1)}">${esc(n.name)}</text>`).join('')}`, label);
}
/** 두 팀의 슛. 점수판과 같은 쪽에 그 팀의 슛을 둔다. 원이 클수록 좋은 기회, 채운 노란 원은 골 */
export function shotMap(l: Shot[], cols: string[], names: string[]): string {
  return `<p class="smt">${names.map((n, t) => `<span><b>${esc(n)}</b> 슛 ${l.filter((s) => s.team === t && s.end !== 'off' && !s.own).length}</span>`).join('')}</p><svg class="map" viewBox="-1 -1 107 70" role="img" aria-label="두 팀의 슛 위치"><rect width="105" height="68" fill="#16302a"/>${lines}${[...l].sort((a, b) => b.xg - a.xg).map((s) => { const x = s.team ? s.x : W - s.x, y = s.team ? s.y : H - s.y, goal = s.end === 'goal'; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.9 + Math.sqrt(s.xg) * 3.6).toFixed(2)}" fill="${goal ? '#f5c044' : cols[s.team]}" fill-opacity="${goal || s.end === 'save' ? 1 : 0}" stroke="${goal ? '#fff' : cols[s.team]}" stroke-width="${goal ? 0.7 : 0.45}"><title>${clockOf(s.t, s.h)}분, 기대 득점 ${s.xg.toFixed(2)}, ${{ goal: '골', save: '막힘', block: '수비에 걸림', miss: '빗나감', off: '취소' }[s.end]}</title></circle>`; }).join('')}</svg>`;
}
