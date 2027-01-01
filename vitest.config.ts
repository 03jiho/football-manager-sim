import { defineConfig } from 'vitest/config';
// 한 판을 끝까지 돌리는 시험이 있어, 컴퓨터가 바쁠 때 시간 초과로 떨어지지 않게 넉넉히 둔다
export default defineConfig({ test: { testTimeout: 30000 } });
