#!/usr/bin/env node
// Aplica el catálogo que el cliente cargó en la planilla (NocoDB) a su sitio.
//
//   <JSON> | node apply-catalogo.mjs <slug> [--sites sites] [--out dist]
//
// Entrada (stdin): { "productos": [{ nombre, categoria, precio, link_pago?, foto?, activo? }],
//                    "descuento_transferencia"?, "alias_transferencia"?, "link_sena"? }
// Los productos con activo=false se omiten. Todo se valida con la misma
// puerta que el resto del sitio; si algo no pasa, no se toca nada.
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isSlug, validateConfig } from "./src/config.mjs";
import { buildSite } from "./build.mjs";

export function applyCatalogo(slug, input, { sites = "sites", out = "dist" } = {}) {
  if (!isSlug(slug)) throw new Error(`"${slug}" no es un identificador válido (minúsculas, números y guiones).`);
  const siteDir = join(resolve(sites), slug);
  const file = join(siteDir, "site.config.json");
  const config = JSON.parse(readFileSync(file, "utf8"));
  if (config.herramienta?.tipo !== "catalogo") throw new Error("Este sitio no tiene herramienta de catálogo.");
  if (!input || !Array.isArray(input.productos)) throw new Error("Falta la lista productos.");

  const productos = input.productos
    .filter((p) => p && p.activo !== false)
    .map((p) => {
      const item = { nombre: String(p.nombre ?? "").trim(), categoria: String(p.categoria ?? "").trim(), precio: Number(p.precio) };
      if (p.link_pago) item.link_pago = String(p.link_pago).trim();
      if (p.foto) item.foto = String(p.foto).trim();
      return item;
    });

  const next = { ...config, herramienta: { ...config.herramienta, productos } };
  for (const key of ["descuento_transferencia", "alias_transferencia", "link_sena"]) {
    if (input[key] === null || input[key] === "") delete next.herramienta[key];
    else if (input[key] !== undefined) next.herramienta[key] = key === "descuento_transferencia" ? Number(input[key]) : String(input[key]).trim();
  }

  const errors = validateConfig(next);
  if (errors.length) throw new Error(`Catálogo inválido:\n- ${errors.join("\n- ")}`);

  const tmp = `${file}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(next, null, 2)}\n`);
  renameSync(tmp, file);
  return { ...buildSite(siteDir, resolve(out)), productos: productos.length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const take = (flag, fallback) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args.splice(i, 2)[1] : fallback;
  };
  const sites = take("--sites", "sites");
  const out = take("--out", "dist");
  try {
    const r = applyCatalogo(args[0], JSON.parse(readFileSync(0, "utf8")), { sites, out });
    console.log(`OK ${r.slug}: ${r.productos} productos (${r.outDir})`);
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exit(1);
  }
}
