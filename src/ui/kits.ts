/** 두 팀이 입을 유니폼. 홈 팀은 늘 홈 색, 원정 팀은 색이 겹칠 때만 다른 색을 입는다. 골키퍼는 네 색이 모두 구별되게 고른다 */
import { clubOf, type Kit } from '../engine/clubs.ts';
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** 눈에 보이는 색 차이(0..약 760) */
export const gap = (a: string, b: string) => { const [p, q] = [rgb(a), rgb(b)], r = (p[0] + q[0]) / 2, d = p.map((v, i) => v - q[i]); return Math.sqrt((2 + r / 256) * d[0] ** 2 + 4 * d[1] ** 2 + (2 + (255 - r) / 256) * d[2] ** 2); };
const GK: Kit[] = [['#f0b429', '#1a1a1a', '#d89b12'], ['#62b5f0', '#0c1a2a', '#3f93cf'], ['#e79bd0', '#2a1023', '#cf78b5'], ['#ff8a4c', '#2a1206', '#e06d2f'], ['#b7a4ea', '#1c1433', '#977fd6'], ['#37424f', '#ffffff', '#27303a']];
const memo = new Map<string, [Kit, Kit, Kit, Kit]>();
/** [홈, 원정, 홈 골키퍼, 원정 골키퍼] */
export function kitsOf(home: string, away: string): [Kit, Kit, Kit, Kit] {
  const key = home + away, hit = memo.get(key); if (hit) return hit;
  const a = clubOf(home).home, w = clubOf(away), b = [w.home, w.away].find((k) => gap(a[0], k[0]) > 210) ?? (gap(a[0], w.home[0]) > gap(a[0], w.away[0]) ? w.home : w.away);
  const used = [a[0], b[0]], next = () => { const k = GK.find((g) => used.every((u) => gap(g[0], u) > 170)) ?? GK[2]; used.push(k[0]); return k; }, r: [Kit, Kit, Kit, Kit] = [a, b, next(), next()];
  memo.set(key, r); return r;
}
