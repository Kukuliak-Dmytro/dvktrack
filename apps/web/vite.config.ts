import path from "node:path";
import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig(({ command }) => {
  const isDev = command === "serve";

  return {
    plugins: [
      vinext(),
      cloudflare({
        viteEnvironment: {
          name: "rsc",
          childEnvironments: ["ssr"],
        },
        ...(!isDev
          ? {
              persistState: {
                path: "../api/.wrangler/state",
              },
              auxiliaryWorkers: [
                {
                  configPath: "../api/wrangler.jsonc",
                },
              ],
            }
          : {}),
      }),
    ],
    ...(isDev
      ? {
          server: {
            proxy: {
              "/api": "http://127.0.0.1:4000",
            },
          },
        }
      : {}),
    optimizeDeps: {
      exclude: ["@tanstack/react-query"],
    },
    resolve: {
      dedupe: ["@tanstack/react-query"],
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
        "next-intl/config": path.resolve(import.meta.dirname, "./i18n.ts"),
      },
    },
  };
});
