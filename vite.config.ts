import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

const apiProxy = process.env.DEV_API_PROXY
  ? {
      target: process.env.DEV_API_PROXY,
      changeOrigin: true,
      // note: the live API answers 403 to the tailnet origin, so don't forward it
      configure: (proxy: import("vite").HttpProxy.Server) => {
        proxy.on("proxyReq", (req) => req.removeHeader("origin"));
      },
    }
  : undefined;

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: apiProxy ? { "/api": apiProxy, "/uploads": apiProxy } : undefined,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
