import { readFileSync } from "node:fs";
import { AGENCY_WHATSAPP, validateConfig } from "./config.mjs";
import { icon } from "./icons.mjs";

const CSS = readFileSync(new URL("./styles.css", import.meta.url), "utf8");
const CLIENT_JS = readFileSync(new URL("./client.js", import.meta.url), "utf8");

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** JSON seguro para meter dentro de <script>: no puede cerrar la etiqueta. */
export function jsonForScript(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function waLink(phone, message) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function readableOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#111111" : "#ffffff";
}

function initials(name) {
  return name.split(/\s+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || name[0].toUpperCase();
}

function page({ title, description, colors, body, indexable, extraHead = "" }) {
  const vars = `--primario:${colors.primario};--acento:${colors.acento};--fondo:${colors.fondo};--texto:${colors.texto};--sobre-primario:${readableOn(colors.primario)};--sobre-acento:${readableOn(colors.acento)}`;
  return `<!doctype html>
<html lang="es-AR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${indexable ? "" : '<meta name="robots" content="noindex, nofollow">'}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta name="theme-color" content="${colors.primario}">
${extraHead}
<style>:root{${vars}}
${CSS}</style>
</head>
<body>
${body}
</body>
</html>
`;
}

function renderSuspended(config) {
  const { nombre } = config.negocio;
  const link = waLink(config.regularizar_whatsapp ?? AGENCY_WHATSAPP, `Hola, quiero regularizar la cuota del sitio de ${nombre}.`);
  return page({
    title: `${nombre} · Sitio suspendido`,
    description: "Sitio temporalmente suspendido.",
    colors: config.marca.colores,
    indexable: false,
    body: `<main class="suspendido">
  <div class="suspendido-caja">
    <span class="logo-mono" aria-hidden="true">${esc(initials(nombre))}</span>
    <h1>Sitio temporalmente suspendido por cuota pendiente</h1>
    <p>El sitio de <strong>${esc(nombre)}</strong> vuelve a estar disponible apenas se regulariza el pago.</p>
    ${config.link_regularizar ? `<a class="boton" href="${esc(config.link_regularizar)}" rel="noopener">Pagar ahora</a>` : ""}
    <a class="boton${config.link_regularizar ? " borde" : ""}" href="${esc(link)}">Regularizar por WhatsApp</a>
  </div>
</main>`,
  });
}

function logo(config) {
  const { nombre } = config.negocio;
  if (config.marca.logo) return `<img class="logo-img" src="${esc(config.marca.logo)}" alt="${esc(nombre)}">`;
  return `<span class="logo-mono" aria-hidden="true">${esc(initials(nombre))}</span><span class="logo-texto">${esc(nombre)}</span>`;
}

function toolMarkup(tool) {
  const options = (items) => items.map((item, i) => `<option value="${i}">${esc(item.nombre)}</option>`).join("");
  if (tool.tipo === "cotizador") {
    return `<div class="tarjeta formulario">
  <label>¿Qué te está pasando?<select id="cot-falla">${options(tool.fallas)}</select></label>
  <label class="check"><input type="checkbox" id="cot-urgente"> Es urgente (hoy)</label>
  <label>Tu barrio<input id="cot-barrio" autocomplete="address-level2" placeholder="Ej. Morón centro"></label>
  <p class="resultado" aria-live="polite">Estimado: <strong id="cot-total"></strong></p>
  <a class="boton" id="cot-enviar" href="#">Pedir visita por WhatsApp</a>
</div>`;
  }
  if (tool.tipo === "catalogo") {
    return `<div class="catalogo">
  <input id="cat-buscar" type="search" placeholder="Buscar producto…" aria-label="Buscar producto">
  <div class="chips" id="cat-chips"></div>
  <div class="productos" id="cat-lista"></div>
  <aside class="tarjeta carrito" aria-live="polite">
    <h3>Tu pedido</h3>
    <ul id="cat-carrito"></ul>
    <p class="resultado">Total: <strong id="cat-total"></strong></p>
    <p class="transferencia" id="cat-transf" hidden></p>
    <a class="boton" id="cat-enviar" href="#">Enviar pedido por WhatsApp</a>
    ${tool.link_sena ? `<a class="boton borde" id="cat-sena" href="${esc(tool.link_sena)}" target="_blank" rel="noopener">Pagar la seña</a>` : ""}
  </aside>
</div>`;
  }
  if (tool.tipo === "armador") {
    return `<div class="tarjeta formulario">
  <label>¿Cuántos invitados?<input id="arm-invitados" type="number" inputmode="numeric" min="1" max="500" value="20"></label>
  <ul class="lista" id="arm-lista"></ul>
  <p class="resultado" aria-live="polite">Total estimado: <strong id="arm-total"></strong></p>
  <a class="boton" id="arm-enviar" href="#">Pedir esta lista por WhatsApp</a>
</div>`;
  }
  return `<div class="tarjeta formulario">
  <label>${esc(tool.etiqueta ?? "Tratamiento")}<select id="tur-prestacion">${options(tool.prestaciones)}</select></label>
  <label>Día<input id="tur-dia" type="date"></label>
  <fieldset><legend>Horario preferido</legend><div class="chips" id="tur-horarios"></div></fieldset>
  <label>Tu nombre<input id="tur-nombre" autocomplete="name"></label>
  <p class="resultado" id="tur-aviso" aria-live="polite"></p>
  <a class="boton" id="tur-enviar" href="#">Pedir turno por WhatsApp</a>
</div>`;
}

function renderActive(config) {
  const { negocio, contacto, textos, herramienta: tool } = config;
  const demo = config.modo === "demo";
  const hello = waLink(contacto.whatsapp, config.mensaje_whatsapp ?? `Hola ${negocio.nombre}, quiero hacer una consulta.`);
  const services = config.servicios
    .map((s) => `<article class="tarjeta"><span class="icono">${icon(s.icono)}</span><h3>${esc(s.nombre)}</h3><p>${esc(s.texto)}</p>${s.precio ? `<p class="precio">${esc(s.precio)}</p>` : ""}</article>`)
    .join("");
  const why = (textos.porque ?? [])
    .map((w) => `<li><span class="icono">${icon(w.icono)}</span><div><strong>${esc(w.titulo)}</strong><p>${esc(w.texto)}</p></div></li>`)
    .join("");
  const faq = (textos.faq ?? []).map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");
  const social = [["instagram", "Instagram"], ["facebook", "Facebook"]]
    .filter(([key]) => contacto[key])
    .map(([key, label]) => `<a href="${esc(contacto[key])}" rel="noopener" target="_blank">${label}</a>`)
    .join("");

  const schema = demo
    ? ""
    : `<link rel="canonical" href="https://${esc(config.dominio)}/">
<script type="application/ld+json">${jsonForScript({
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        name: negocio.nombre,
        description: negocio.descripcion,
        areaServed: negocio.zona,
        address: negocio.direccion,
        telephone: `+${contacto.whatsapp}`,
        url: `https://${config.dominio}/`,
      })}</script>`;

  const data = {
    nombre: negocio.nombre,
    whatsapp: contacto.whatsapp,
    herramienta: tool,
    faq: textos.faq ?? [],
    endpoint: config.asistente?.endpoint ?? null,
    pedidos: config.pedidos ?? null,
  };

  const body = `${demo ? `<div class="cinta">Demo de ejemplo · negocio ficticio y precios de muestra · <a href="${esc(waLink(AGENCY_WHATSAPP, `Hola, vi la demo "${negocio.nombre}" y quiero una web así para mi negocio.`))}">Quiero la mía</a></div>` : ""}
<header class="barra">
  <a class="marca" href="#inicio">${logo(config)}</a>
  <a class="boton chico" href="${esc(hello)}">WhatsApp</a>
</header>
<main id="inicio">
  <section class="portada"${config.marca.portada ? ` style="background-image:linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.55)),url('${esc(config.marca.portada)}')"` : ""}>
    <span class="portada-icono" aria-hidden="true">${icon(config.marca.icono)}</span>
    <p class="etiqueta">${esc(negocio.rubro)} · ${esc(negocio.zona)}</p>
    <h1>${esc(textos.titulo)}</h1>
    <p class="bajada">${esc(textos.subtitulo)}</p>
    <div class="acciones">
      <a class="boton" href="#herramienta">${esc(textos.cta ?? tool.titulo)}</a>
      <a class="boton borde" href="${esc(hello)}">Escribinos</a>
    </div>
  </section>
  <section id="herramienta" class="bloque">
    <h2>${esc(tool.titulo)}</h2>
    ${tool.bajada ? `<p class="intro">${esc(tool.bajada)}</p>` : ""}
    ${toolMarkup(tool)}
  </section>
  <section class="bloque">
    <h2>${esc(textos.titulo_servicios ?? "Qué hacemos")}</h2>
    <div class="grilla">${services}</div>
  </section>
  <section class="bloque">
    <h2>Sobre ${esc(negocio.nombre)}</h2>
    <p class="intro">${esc(negocio.descripcion)}</p>
    ${why ? `<ul class="porque">${why}</ul>` : ""}
  </section>
  ${faq ? `<section class="bloque"><h2>Preguntas frecuentes</h2>${faq}</section>` : ""}
</main>
<footer>
  <strong>${esc(negocio.nombre)}</strong>
  <p>${esc([negocio.direccion, negocio.zona].filter(Boolean).join(" · "))}</p>
  ${negocio.horarios ? `<p>${esc(negocio.horarios)}</p>` : ""}
  <nav>${social}<a href="${esc(hello)}">WhatsApp</a></nav>
</footer>
<button class="chat-boton" id="chat-abrir" aria-controls="chat" aria-expanded="false">${icon("chat")}<span class="oculto">Abrir asistente</span></button>
<section class="chat" id="chat" hidden aria-label="Asistente">
  <header><strong>Asistente · ${esc(negocio.nombre)}</strong><button id="chat-cerrar" aria-label="Cerrar">×</button></header>
  <div class="chat-mensajes" id="chat-mensajes" aria-live="polite"></div>
  <div class="chips" id="chat-opciones"></div>
  <form id="chat-form"><input id="chat-texto" aria-label="Tu mensaje" placeholder="Escribí tu consulta…" autocomplete="off"><button class="boton chico">Enviar</button></form>
</section>
<script type="application/json" id="sitio">${jsonForScript(data)}</script>
<script>${CLIENT_JS}</script>`;

  return page({
    title: `${negocio.nombre} · ${negocio.rubro} en ${negocio.zona}`,
    description: textos.subtitulo,
    colors: config.marca.colores,
    indexable: !demo,
    extraHead: schema,
    body,
  });
}

export function renderSite(config) {
  const errors = validateConfig(config);
  if (errors.length) throw new Error(`site.config.json inválido:\n- ${errors.join("\n- ")}`);
  return config.estado === "suspendido" ? renderSuspended(config) : renderActive(config);
}
