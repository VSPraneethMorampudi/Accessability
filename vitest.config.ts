import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: { __A11YW_VERSION__: JSON.stringify('test') },
  test: {
    include: ['packages/*/test/**/*.test.ts'],
    environment: 'happy-dom',
    restoreMocks: true,
  },
});
