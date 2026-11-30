import path from "node:path";
import * as dotenv from "dotenv";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { joinUrlPath } from "@plane/utils";

dotenv.config({ path: path.resolve(__dirname, ".env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const DEV_VITE_DEFAULTS: Record<string, string> = {
  VITE_API_BASE_URL: "http://localhost:8000",
  VITE_WEB_BASE_URL: "http://localhost:3000",
  VITE_ADMIN_BASE_URL: "http://localhost:3001",
  VITE_ADMIN_BASE_PATH: "/god-mode",
  VITE_SPACE_BASE_URL: "http://localhost:3002",
  VITE_SPACE_BASE_PATH: "/spaces",
  VITE_LIVE_BASE_URL: "http://localhost:3100",
  VITE_LIVE_BASE_PATH: "/live",
};

const basePath = joinUrlPath(process.env.VITE_ADMIN_BASE_PATH ?? "/god-mode", "/") ?? "/";

export default defineConfig(({ command }) => {
  // Expose only vars starting with VITE_; apply localhost defaults in dev serve mode only
  const viteEnv = Object.keys(process.env)
    .filter((k) => k.startsWith("VITE_"))
    .reduce<Record<string, string>>(
      (a, k) => {
        a[k] = process.env[k] ?? "";
        return a;
      },
      command === "serve" ? { ...DEV_VITE_DEFAULTS } : {}
    );

  return {
    base: basePath,
    define: {
      "process.env": JSON.stringify(viteEnv),
    },
    build: {
      assetsInlineLimit: 0,
    },
    plugins: [reactRouter(), tsconfigPaths({ projects: [path.resolve(__dirname, "tsconfig.json")] })],
    resolve: {
      alias: {
        // Next.js compatibility shims used within admin
        "next/link": path.resolve(__dirname, "app/compat/next/link.tsx"),
        "next/navigation": path.resolve(__dirname, "app/compat/next/navigation.ts"),
      },
      dedupe: ["react", "react-dom"],
    },
    server: {
      host: "127.0.0.1",
    },
    // No SSR-specific overrides needed; alias resolves to ESM build
  };
});
