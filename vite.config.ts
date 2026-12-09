import { defineConfig } from "vitest/config";

// Project site: https://<owner>.github.io/nfchome/
export default defineConfig({
  base: process.env.VITE_BASE ?? "/nfchome/",
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.ts"],
    exclude: ["test/rules/**", "node_modules/**"],
  },
});
