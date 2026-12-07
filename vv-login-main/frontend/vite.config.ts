import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const projectRoot = fileURLToPath(new URL(".", import.meta.url));

  return {
    plugins: [react()],
    server: {
      proxy: {
        "/api": {
          target: env.API_PROXY_TARGET || "http://rajani.duckdns.org:3000",
          changeOrigin: true,
        },
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: resolve(projectRoot, "index.html"),
          dashboard: resolve(projectRoot, "dashboard.html"),
        },
      },
    },
  };
});
