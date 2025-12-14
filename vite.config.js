import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // Default to Vite's usual port to avoid conflicts with apps on 3000
    // Listen on all interfaces so you can test from phone/LAN
    host: true,
    port: Number(process.env.PORT) || 5173,
    // stay on this port; fail if it's taken
    strictPort: true,
  },
});