// Builds the website, then copies the finished files into desktop/web so they can be packed into the app.
import { execSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

const here = import.meta.dirname;
const root = path.join(here, "..");
const { build, web, only } = JSON.parse(readFileSync(path.join(here, "app.json"), "utf8"));
const run = (command) => execSync(command, { cwd: root, stdio: "inherit" });

if (build) {
  if (existsSync(path.join(root, "package-lock.json")) && !existsSync(path.join(root, "node_modules"))) run("npm ci");
  run(build);
}

const from = path.join(root, web);
const to = path.join(here, "web");
if (!existsSync(path.join(from, "index.html"))) {
  console.error(`No index.html in ${from}. Check "web" and "build" in desktop/app.json.`);
  process.exit(1);
}
rmSync(to, { recursive: true, force: true });
// "only" lists what belongs to the site when it shares its folder with other files.
if (only) {
  for (const name of only) cpSync(path.join(from, name), path.join(to, name), { recursive: true });
} else cpSync(from, to, { recursive: true });
console.log(`Website copied from ${path.relative(root, from) || "the main folder"} to desktop/web.`);
