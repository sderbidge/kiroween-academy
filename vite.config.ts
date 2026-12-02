import { defineConfig } from 'vite';

// GitHub Pages serves the game from /kiroween-academy/, so built files need that base path. Local dev stays at /.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/kiroween-academy/' : '/',
  build: { chunkSizeWarningLimit: 2000 },
}));
