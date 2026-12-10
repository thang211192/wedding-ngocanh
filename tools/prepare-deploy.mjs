// Build the minimal public directory shared by static hosting providers.
// Personal notes, repository metadata, tests, and tooling are intentionally
// excluded from the generated _site directory.

import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(ROOT, "_site");

if (OUT !== join(ROOT, "_site")) {
  throw new Error(`Refusing to clean unexpected output path: ${OUT}`);
}

const publicPaths = [
  "index.html",
  "thiep-cuoi.html",
  "moi.html",
  "robots.txt",
  "assets/css/style.css",
  "assets/css/wedding.css",
  "assets/js/wedding.js",
  "assets/js/app.js",
  "assets/fonts",
  "assets/images/wedding",
  "assets/images/og/wedding-moi.jpg",
  "assets/images/favicon.svg",
  "assets/images/favicon-180.png",
];

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

for (const path of publicPaths) {
  const destination = join(OUT, path);
  await mkdir(dirname(destination), { recursive: true });
  await cp(join(ROOT, path), destination, { recursive: true });
}

for (const config of ["_headers", "_redirects"]) {
  await cp(join(ROOT, "cloudflare", config), join(OUT, config));
}

console.log(`Prepared ${OUT}`);
