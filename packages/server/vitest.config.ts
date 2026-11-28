import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    testTimeout: 15000,
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL || 'postgresql://localhost:5432/futbolapp_test',
      AUTH0_DOMAIN: 'test.auth0.com',
      AUTH0_AUDIENCE: 'https://futbolapp.test/api',
    },
  },
});
