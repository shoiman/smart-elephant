import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In dev the app calls /api on its own origin (like production behind Caddy), and Vite forwards it
// to the backend. One origin means the session and CSRF cookies work without any CORS settings.
// Inside a container the backend is on the host: VITE_PROXY_TARGET=http://host.docker.internal:8080
const proxyTarget = process.env.VITE_PROXY_TARGET ?? "http://localhost:8080";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    watch: {
      usePolling: true,
    },
    proxy: {
      "/api": {
        target: proxyTarget,
        changeOrigin: true,
      },
    },
  },
});
