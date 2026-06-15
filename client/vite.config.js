import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: {
    port: 5173,
    host: true,          // bind to 0.0.0.0 so localhost AND 127.0.0.1 work
    strictPort: false,   // try next port if 5173 is busy
    proxy: {
      // All /api/sis/* → SIS server (port 4001)
      '/api/sis': {
        target: 'http://localhost:4001',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api\/sis/, '/api'),
        configure: (proxy) => {
          proxy.on('error', (err) => console.error('[SIS Proxy Error]', err.message));
          proxy.on('proxyReq', (_, req) => console.log('[SIS]', req.method, req.url));
        },
      },
      // All /api/fims/* → FIMS server (port 4002)
      '/api/fims': {
        target: 'http://localhost:4002',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api\/fims/, '/api'),
        configure: (proxy) => {
          proxy.on('error', (err) => console.error('[FIMS Proxy Error]', err.message));
          proxy.on('proxyReq', (_, req) => console.log('[FIMS]', req.method, req.url));
        },
      },
      '/api/nfs': {
        target: 'http://localhost:4003',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api\/nfs/, '/api'),
        configure: (proxy) => {
          proxy.on('error', (err) => console.error('[NFS Proxy Error]', err.message));
          proxy.on('proxyReq', (_, req) => console.log('[NFS]', req.method, req.url));
        },
      },
      // FastAPI admin service — handles all admin stats and data fetching
      '/api/admin': {
        target: 'http://localhost:4004',
        changeOrigin: true,
        secure: false,
        configure: (proxy) => {
          proxy.on('error', (err) => console.error('[ADMIN Proxy Error]', err.message));
          proxy.on('proxyReq', (_, req) => console.log('[ADMIN-FastAPI]', req.method, req.url));
        },
      },
    },
  },
  preview: {
    port: 5173,
    proxy: {
      '/api/sis':  { target: 'http://localhost:4001', changeOrigin: true, rewrite: p => p.replace(/^\/api\/sis/, '/api') },
      '/api/fims': { target: 'http://localhost:4002', changeOrigin: true, rewrite: p => p.replace(/^\/api\/fims/, '/api') },
    },
  },
});
