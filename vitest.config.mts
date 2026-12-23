import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "packages/shared/src/**/*.test.ts",
      "apps/api/src/**/*.test.ts",
    ],
    exclude: ["**/node_modules/**", "**/dist/**", "**/generated/**"],
  },
});
