import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    host: true, // reachable from other machines on the LAN (handy for testing with teammates)
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 2000, // Phaser is big, that's expected
  },
});
