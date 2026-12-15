// import { defineConfig } from 'vite';
// import react from '@vitejs/plugin-react';

// export default defineConfig({
//   plugins: [react()],
//   server: {
//     proxy: {
//       '/api': {
//         target: 'https://myinvoice-hskf.onrender.com',
//         changeOrigin: true,
//         secure: true,
//       },
//     },
//   },
//   build: {
//     outDir: 'dist',   // ✅ use dist (default)
//   }
// });


import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import dns from 'node:dns';

// Prevents Node from hanging on IPv6 connections
dns.setDefaultResultOrder('ipv4first');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', 'VITE_');

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target: env.VITE_API_PROXY_TARGET || 'https://myinvoice-hskf.onrender.com',
          changeOrigin: true,
          secure: true,
          timeout: 60000,
          proxyTimeout: 60000,
        },
      },
    },
    build: {
      outDir: 'dist',
    },
  };
});