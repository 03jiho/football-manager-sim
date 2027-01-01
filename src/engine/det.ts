/**
 * 어느 브라우저에서도 끝자리까지 같은 값을 내는 수학 함수.
 * Math.exp, Math.cos 등은 구현마다 마지막 자리가 달라 친구 대결에서 두 화면이 갈라진다.
 * 사칙연산과 Math.sqrt는 IEEE 754로 결과가 정해져 있으므로 그것만 쓴다.
 */
const LN2 = 0.6931471805599453, HI = 0.693147180369123816490, LO = 1.90821492927058770002e-10;
const P2: number[] = []; { let a = 1; for (let i = 0; i <= 1000; i++) { P2.push(a); a *= 2; } }
const buf = new DataView(new ArrayBuffer(8));
export const PI = 3.141592653589793;
export const hypot = (x: number, y: number) => Math.sqrt(x * x + y * y);
export function exp(x: number): number {
  if (x > 690) return P2[995]; if (x < -690) return 0;
  const k = Math.floor(x / LN2 + 0.5), r = x - k * HI - k * LO;
  let s = 1; for (let i = 13; i > 0; i--) s = 1 + (r * s) / i;
  return k >= 0 ? s * P2[k] : s / P2[-k];
}
/** x > 0 인 정상 범위 값만 */
export function log(x: number): number {
  buf.setFloat64(0, x); const h = buf.getUint32(0); let e = ((h >>> 20) & 2047) - 1023;
  buf.setUint32(0, (h & 0xfffff) | (1023 << 20)); let m = buf.getFloat64(0); if (m > 1.4142135623730951) { m /= 2; e++; }
  const z = (m - 1) / (m + 1), q = z * z; let s = 0; for (let i = 21; i > 0; i -= 2) s = s * q + 1 / i;
  return e * HI + (2 * z * s + e * LO);
}
export const pow = (x: number, y: number) => (x <= 0 ? 0 : exp(y * log(x)));
export function sin(x: number): number {
  x -= Math.floor(x / (2 * PI) + 0.5) * 2 * PI; if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x;
  const q = x * x; let s = 1; for (let i = 20; i > 0; i -= 2) s = 1 - (q * s) / (i * (i + 1)); return x * s;
}
export const cos = (x: number) => sin(x + PI / 2);
function atan(x: number): number {
  if (x < 0) return -atan(-x); if (x > 1) return PI / 2 - atan(1 / x);
  if (x > 0.4142135623730951) return PI / 4 + atan((x - 1) / (x + 1));
  const q = x * x; let s = 0; for (let i = 41; i > 0; i -= 2) s = 1 / i - q * s; return x * s;
}
export const atan2 = (y: number, x: number) => (x > 0 ? atan(y / x) : x < 0 ? atan(y / x) + (y >= 0 ? PI : -PI) : y > 0 ? PI / 2 : y < 0 ? -PI / 2 : 0);
