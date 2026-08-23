import tailwind from "bun-plugin-tailwind";
import { rm } from "node:fs/promises";
import path from "node:path";

const outdir = path.join(process.cwd(), "dist");
await rm(outdir, { recursive: true, force: true });

const entrypoints = [...new Bun.Glob("src/**/*.html").scanSync()];

const backendUrl = process.env.BACKEND_URL || "http://localhost:8000";
const wsUrl = process.env.WEBSOCKET_URL || (backendUrl.startsWith("https://") ? backendUrl.replace(/^https:\/\//, "wss://") : backendUrl.replace(/^http:\/\//, "ws://"));

const result = await Bun.build({
  entrypoints,
  outdir,
  plugins: [tailwind],
  minify: true,
  target: "browser",
  sourcemap: "linked",
  define: {
    "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV || "production"),
    "process.env.BACKEND_URL": JSON.stringify(backendUrl),
    "process.env.WEBSOCKET_URL": JSON.stringify(wsUrl),
    "process.env.VITE_BACKEND_URL": JSON.stringify(backendUrl),
    "process.env.VITE_WEBSOCKET_URL": JSON.stringify(wsUrl),
  },
});

for (const output of result.outputs) {
  console.log(` ${path.relative(process.cwd(), output.path)}  ${(output.size / 1024).toFixed(1)} KB`);
}
