import { defineConfig } from 'vitest/config';
import { devInspectorPlugin } from './vite/devInspectorPlugin';

export default defineConfig({
  plugins: [devInspectorPlugin()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
