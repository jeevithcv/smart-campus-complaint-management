import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (/node_modules\/(react|react-dom|react-router|react-router-dom)\//.test(id)) return 'framework';
          if (/node_modules\/(recharts|d3-[^/]+)\//.test(id)) return 'charts';
          if (id.includes('node_modules/framer-motion/')) return 'motion';
          if (id.includes('node_modules/lucide-react/')) return 'icons';
        },
      },
    },
  },
});
