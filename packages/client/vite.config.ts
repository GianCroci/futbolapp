import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: { include: ['@futbolapp/contracts'] },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const path = id.replace(/\\/g, '/');
          if (path.includes('/node_modules/jspdf/')) return 'pdf-engine';
          if (path.includes('/node_modules/html2canvas/')) return 'pdf-canvas';
          if (path.includes('/node_modules/@auth0/')) return 'authentication';
          if (
            ['react', 'react-dom', 'scheduler'].some((name) =>
              path.includes(`/node_modules/${name}/`),
            )
          )
            return 'react-core';
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
