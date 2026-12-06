# evofrontier-demos

Cada carpeta de `sites/<negocio>/` es una demo de Tu Página Lista. Con cada cambio en `main`,
la Action arma todas las páginas y las publica en `https://demos.evofrontier.com/<negocio>/`.

- `sites/<negocio>/site.config.json`: datos de la demo (los escribe n8n, flujo 02).
- `sites/<negocio>/productos.json`: catálogo (lo escribe n8n, flujo 07).
- `estado` en el config: `activo` o `suspendido` (flujo 03).
- `src/`, `build.mjs`, `apply-catalogo.mjs` vienen de `waas-template`; si cambia la plantilla, copiá esos archivos acá.

Este repositorio es público (Pages gratis): no guardar nada privado de clientes.

