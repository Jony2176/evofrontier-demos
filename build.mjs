#!/usr/bin/env node
// Uso:
//   node build.mjs sites/<cliente> [--out dist]
//   node build.mjs --all [--out dist]
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isSlug } from "./src/config.mjs";
import { renderSite } from "./src/render.mjs";

export function buildSite(siteDir, outRoot) {
  const slug = basename(resolve(siteDir));
  if (!isSlug(slug)) throw new Error(`"${slug}" no sirve como subdominio: usá minúsculas, números y guiones.`);
  const config = JSON.parse(readFileSync(join(siteDir, "site.config.json"), "utf8"));
  const html = renderSite(config);
  const outDir = join(outRoot, slug);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "index.html"), html);
  const assets = join(siteDir, "assets");
  // Un sitio suspendido no publica los archivos del cliente.
  if (config.estado === "activo" && existsSync(assets)) cpSync(assets, join(outDir, "assets"), { recursive: true });
  return { slug, outDir, estado: config.estado, bytes: Buffer.byteLength(html) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const outIndex = args.indexOf("--out");
  const out = resolve(outIndex >= 0 ? args.splice(outIndex, 2)[1] : "dist");
  const sites = args.includes("--all")
    ? readdirSync("sites", { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => join("sites", d.name))
    : args;
  if (!sites.length) {
    console.error("Indicá la carpeta del sitio (sites/<cliente>) o --all.");
    process.exit(1);
  }
  let failed = false;
  for (const site of sites) {
    try {
      const r = buildSite(site, out);
      console.log(`OK ${r.slug} (${r.estado}, ${(r.bytes / 1024).toFixed(1)} KB) -> ${r.outDir}`);
    } catch (error) {
      failed = true;
      console.error(`ERROR ${site}: ${error.message}`);
    }
  }
  process.exit(failed ? 1 : 0);
}
