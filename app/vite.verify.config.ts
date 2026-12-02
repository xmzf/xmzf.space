import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The same app, bundled as a classic script so jsdom can run it.
export default defineConfig({
  plugins: [react()],
  define: { "process.env.NODE_ENV": '"production"' },
  build: {
    target: "es2019",
    outDir: "dist-verify",
    emptyOutDir: true,
    rollupOptions: {
      output: { format: "iife", entryFileNames: "app.js", inlineDynamicImports: true },
    },
  },
});
