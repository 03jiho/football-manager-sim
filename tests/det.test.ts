import { expect, it } from 'vitest';
import * as d from '../src/engine/det.ts';
it('직접 만든 수학 함수가 표준 함수와 같은 값을 낸다', () => {
  for (let i = -200; i <= 200; i++) { const x = i * 0.137;
    expect(Math.abs(d.exp(x) / Math.exp(x) - 1)).toBeLessThan(1e-13); expect(d.sin(x)).toBeCloseTo(Math.sin(x), 12); expect(d.cos(x)).toBeCloseTo(Math.cos(x), 12);
    for (const y of [-3, -0.4, 0, 0.7, 9]) expect(d.atan2(x, y)).toBeCloseTo(Math.atan2(x, y), 12);
    if (x > 0) { expect(d.log(x)).toBeCloseTo(Math.log(x), 12); expect(d.pow(x, 1.6) / x ** 1.6).toBeCloseTo(1, 12); } }
  expect(d.log(1e-6)).toBeCloseTo(Math.log(1e-6), 12);
});
