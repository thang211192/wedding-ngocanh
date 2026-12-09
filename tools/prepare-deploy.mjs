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
  "robots.txt",
  "assets/css/style.css",
  "assets/css/invitations.css",
  "assets/css/invitation-atelier.css",
  "assets/js/app.js",
  "assets/js/invitations.js",
  "assets/js/invitation-catalogue.js",
  "assets/js/invitation-art.js",
  "assets/fonts",
  "assets/images/favicon.svg",
  "assets/images/favicon-180.png",
  "assets/images/invitations",
  "assets/images/og/wedding-invitation-v1.jpg",
];

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

for (const path of publicPaths) {
  const destination = join(OUT, path);
  await mkdir(dirname(destination), { recursive: true });
  await cp(join(ROOT, path), destination, { recursive: true });
}

await cp(join(ROOT, "cloudflare", "_headers"), join(OUT, "_headers"));

console.log(`Prepared ${OUT}`);
