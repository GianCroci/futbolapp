import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(() => {
  const proxy = {
    '/api': {
      target: process.env.SPRING_API_PROXY_TARGET || 'http://127.0.0.1:8080',
      changeOrigin: true,
    },
  };
  return {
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
      proxy,
    },
    preview: { proxy },
  };
});
