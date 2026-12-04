import {defineConfig} from 'vitest/config';
import {stylexForSiteCode} from './stylex.plugin.mjs';

export default defineConfig({
  // Site components use stylex.create, which must be compiled.
  plugins: [stylexForSiteCode()],
  test: {
    include: ['tests/site/**/*.test.{ts,tsx}'],
    environment: 'node',
    testTimeout: 60_000,
  },
});
