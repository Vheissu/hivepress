import { defineConfig } from 'vite';
import aurelia from '@aurelia/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { resolve } from 'path';

export default defineConfig({
  server: {
    port: 3000,
    proxy: {
      '/api': 'http://127.0.0.1:3001',
    },
  },
  esbuild: { target: 'es2022' },
  plugins: [
    aurelia({ useDev: true }),
    tailwindcss(),
    nodePolyfills(),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            return undefined;
          }

          if (id.includes('@hiveio/dhive')) {
            return 'dhive';
          }

          if (
            id.includes('/aurelia/') ||
            id.includes('@aurelia/')
          ) {
            return 'aurelia';
          }

          if (id.includes('marked') || id.includes('dompurify')) {
            return 'content-tools';
          }

          return 'vendor';
        },
      },
    },
  },
  resolve: {
    alias: {
      '@hivepress/core': resolve(__dirname, '../core/src'),
    },
  },
});
