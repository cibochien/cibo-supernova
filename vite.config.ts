import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { devInspectorPlugin } from './vite/devInspectorPlugin';

export default defineConfig({
  base: './',
  plugins: [react(), devInspectorPlugin()],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
        },
      },
    },
  },
});
