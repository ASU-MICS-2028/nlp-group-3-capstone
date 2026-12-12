/// <reference types="vitest/config" />
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// The shared contracts (WP0) live outside web/. They are imported, never copied.
const contracts = fileURLToPath(new URL("../shared/contracts", import.meta.url));
const gateway = "http://127.0.0.1:8000";

export default defineConfig(({ command }) => ({
  // The gateway serves the built workspace at /studio; the dev server serves it at /.
  base: command === "build" ? "/studio/" : "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: /^@contracts$/, replacement: contracts + "/ts/contracts.ts" },
      { find: /^@examples\//, replacement: contracts + "/examples/" },
    ],
  },
  server: {
    // API calls, the SSE stream and the previews all go to the FastAPI gateway.
    proxy: { "/api": gateway, "/p": gateway },
    fs: { allow: [".."] },
  },
  test: { environment: "node" },
}));
