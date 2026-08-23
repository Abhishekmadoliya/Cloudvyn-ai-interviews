import tailwind from "bun-plugin-tailwind";
import { rm, writeFile, readFile } from "node:fs/promises";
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
  publicPath: "/",
  define: {
    "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV || "production"),
    "process.env.BACKEND_URL": JSON.stringify(backendUrl),
    "process.env.WEBSOCKET_URL": JSON.stringify(wsUrl),
    "process.env.VITE_BACKEND_URL": JSON.stringify(backendUrl),
    "process.env.VITE_WEBSOCKET_URL": JSON.stringify(wsUrl),
  },
});

// Ensure dist/index.html uses absolute asset paths (/chunk-... instead of ./chunk-...)
const distIndexPath = path.join(outdir, "index.html");
try {
  let htmlContent = await readFile(distIndexPath, "utf8");
  // Replace any remaining relative ./ asset paths with absolute /
  htmlContent = htmlContent
    .replace(/src="\.\//g, 'src="/')
    .replace(/href="\.\//g, 'href="/');
  await writeFile(distIndexPath, htmlContent, "utf8");
} catch (e) {
  console.warn("Could not post-process dist/index.html:", e);
}

// Emit SPA rewrite configuration for Vercel, Cloudflare Pages, and Netlify
await writeFile(path.join(outdir, "_redirects"), "/* /index.html 200\n", "utf8");
await writeFile(
  path.join(outdir, "vercel.json"),
  JSON.stringify(
    {
      rewrites: [
        {
          source: "/(.*)",
          destination: "/index.html",
        },
      ],
    },
    null,
    2
  ),
  "utf8"
);

for (const output of result.outputs) {
  console.log(` ${path.relative(process.cwd(), output.path)}  ${(output.size / 1024).toFixed(1)} KB`);
}
