import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true, // describe / it / expect available without imports
    include: ['tests/**/*.test.js'],
    // The integration tests share one database, so test files must not run at the same time.
    fileParallelism: false,
  },
});
