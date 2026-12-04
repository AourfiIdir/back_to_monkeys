import { defineConfig } from 'vite';

const SERVER = 'http://localhost:3000';

export default defineConfig({
  server: {
    port: 5173,
    host: true, // reachable from other machines on the LAN
    allowedHosts: true, // allow tunnel hostnames (cloudflared, ngrok…) in dev
    proxy: {
      // game server (Socket.IO, incl. websockets) runs on :3000 in dev
      '/socket.io': { target: SERVER, ws: true },
      '/health': SERVER,
      // photo souvenir (Instagram sharing through the server)
      '/api': SERVER,
    },
  },
  build: {
    outDir: 'dist',
    chunkSizeWarningLimit: 2000, // Phaser is big, that's expected
  },
});
