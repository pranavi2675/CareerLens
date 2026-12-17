import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig(({ mode }) => ({
  resolve: { preserveSymlinks: true },
  plugins: [react(), tailwind()],
  server: {
    proxy: {
      "/api": loadEnv(mode, ".", "").API_TARGET || "http://127.0.0.1:8000",
    },
  },
}));
