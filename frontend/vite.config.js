import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Read only VITE_ variables so backend secrets in the root env file are not loaded.
  const env = loadEnv(mode, '..', 'VITE_');
  const apiTarget =
    process.env.VITE_API_PROXY_TARGET ||
    env.VITE_API_PROXY_TARGET ||
    'http://127.0.0.1:5000';
  const proxy = {
    '/api': {
      target: apiTarget,
      changeOrigin: true,
    },
  };

  return {
    plugins: [react()],
    // Load env files from the repository root. The project secrets are written
    // to the root .env.local file. Only VITE_ variables reach the browser.
    envDir: '..',
    server: {
      host: '0.0.0.0',
      port: 5173,
      proxy,
    },
    preview: {
      host: '0.0.0.0',
      port: 4173,
      proxy,
    },
  };
});
