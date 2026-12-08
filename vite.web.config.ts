import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { nimiAppVitePlugin } from '@nimiplatform/app-tools/vite';

export default defineConfig(({ mode }) => ({
  base: './',
  cacheDir: '.vite',
  build: {
    outDir: 'dist-web',
    emptyOutDir: true,
  },
  plugins: [
    {
      name: 'inscape-web-entry',
      transformIndexHtml: {
        order: 'pre',
        handler(html: string) {
          // Desktop's index.html enforces connect-src 'none' for offline isolation.
          // Hosted/dev Web uses browser coordination and WebRTC to reach the user's primary PC Runtime.
          return html.replace(/<meta\s+http-equiv="Content-Security-Policy"[^>]*>\s*/u, '');
        },
      },
    },
    nimiAppVitePlugin({
      root: import.meta.dirname,
      env: { ...loadEnv(mode, import.meta.dirname, ''), ...process.env },
      release: mode === 'web-release',
    }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    dedupe: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
  },
}));
