import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/*
  The site's address, for the picture in link previews. Once your own domain is
  set in wrangler.jsonc, it comes from there. Until then, from SITE_URL.
*/
function siteAddress() {
  const live = readFileSync(new URL("./wrangler.jsonc", import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
  const value = (key) => live.match(new RegExp(`"${key}":\\s*"([^"]+)"`))?.[1] || "";
  const at = value("zone_name") ? value("zone_name") + value("base_path") : process.env.SITE_URL || "";
  return at.trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");
}

/*
  npm run build          the website. File names change with their content, so
                         browsers can keep them for a year.
  npm run build:claude   the copy that runs inside Claude, in dist-claude/.
                         Fixed file names, and no website-only tags.
*/
export default defineConfig(({ mode }) => {
  const claude = mode === "claude";
  const host = siteAddress();
  if (!claude && !host && process.env.WORKERS_CI) console.warn("Link previews won't show a picture yet. Add the SITE_URL build variable. CLOUDFLARE.md has the steps.");
  const head = {
    name: "head",
    transformIndexHtml: (html) => (claude ? html.replace(/\s*<!-- website -->[\s\S]*<!-- \/website -->/, "") : html.replace(/\s*<!-- claude -->[\s\S]*<!-- \/claude -->/, "").replaceAll("%SITE%", host ? "https://" + host : ".")),
  };
  return {
    plugins: [react(), head],
    base: "./", // so the finished site runs from any folder
    build: claude ? { outDir: "dist-claude", rollupOptions: { output: { entryFileNames: "assets/app.js", chunkFileNames: "assets/[name].js", assetFileNames: "assets/[name][extname]" } } } : {},
  };
});
