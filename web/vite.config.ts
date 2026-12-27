import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  build: { target: 'esnext' },
  server: {
    host: '127.0.0.1', port: 5173,
    // Keep Host aligned with the browser's Origin for local cradle requests.
    proxy: { '/api': {
      target: `http://127.0.0.1:${process.env.KOLKO_SERVER_PORT || process.env.PORT || 3001}`,
      changeOrigin: false,
    } },
  },
  test: { include: ['test/**/*.test.ts'] },
});
