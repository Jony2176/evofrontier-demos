#!/usr/bin/env node
// Arma todas las páginas de sites/ en dist/. Si un sitio trae productos.json
// (el catálogo que n8n sincroniza desde NocoDB) se aplica antes de armarlo;
// si el catálogo es inválido, ese sitio se arma con su catálogo anterior.
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { applyCatalogo } from "./apply-catalogo.mjs";
import { buildSite } from "./build.mjs";

const out = "dist";
mkdirSync(out, { recursive: true });
let failed = 0;
const slugs = readdirSync("sites", { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const urls = [];

for (const slug of slugs) {
  const dir = join("sites", slug);
  try {
    const catalogo = join(dir, "productos.json");
    if (existsSync(catalogo)) {
      try {
        applyCatalogo(slug, JSON.parse(readFileSync(catalogo, "utf8")), { sites: "sites", out });
      } catch (error) {
        console.warn(`AVISO ${slug}: catálogo no aplicado (${error.message})`);
      }
    }
    const r = buildSite(dir, out);
    urls.push(r.slug);
    console.log(`OK ${r.slug} (${r.estado})`);
  } catch (error) {
    failed += 1;
    console.error(`ERROR ${slug}: ${error.message}`);
  }
}

writeFileSync(join(out, "index.html"), '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=https://evofrontier.com/servicios/desarrollo-web"><title>EvoFrontier</title>');
writeFileSync(join(out, "404.html"), '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Demo no encontrada</title><p style="font-family:sans-serif;padding:2rem">Esta demo no existe o ya no está disponible. <a href="https://evofrontier.com/servicios/desarrollo-web">Pedí la tuya gratis</a>.</p>');
writeFileSync(join(out, "CNAME"), "demos.evofrontier.com\n");
writeFileSync(join(out, ".nojekyll"), "");
console.log(`${urls.length} sitios armados, ${failed} con error.`);
process.exit(failed && !urls.length ? 1 : 0);
