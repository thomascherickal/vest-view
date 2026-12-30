import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup.js'],
    include: ['tests/{core,rules,screens}/**/*.test.js'],
    restoreMocks: true,
    testTimeout: 30000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js', 'sw.js'],
      reporter: ['text', 'json-summary'],
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
    },
  },
});
