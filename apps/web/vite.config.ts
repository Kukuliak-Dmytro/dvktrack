import path from "node:path";
import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  plugins: [
    vinext(),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
      persistState: {
        path: "../api/.wrangler/state",
      },
      auxiliaryWorkers: [
        {
          configPath: "../api/wrangler.jsonc",
        },
      ],
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "next-intl/config": path.resolve(import.meta.dirname, "./i18n.ts"),
    },
  },
});
