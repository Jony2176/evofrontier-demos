// Validación y normalización de site.config.json.
// El config puede venir generado por un modelo de IA: todo lo que no pase
// esta puerta no llega al HTML.

export const AGENCY_WHATSAPP = "5491121761120";

const TOOL_TYPES = ["cotizador", "catalogo", "armador", "turnos"];
const HEX = /^#[0-9a-fA-F]{6}$/;
const ASSET = /^assets\/[A-Za-z0-9._-]+\.(png|jpe?g|webp|svg|avif)$/;
const WHATSAPP = /^\d{10,15}$/;
const DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function isSlug(value) {
  return typeof value === "string" && value.length <= 60 && SLUG.test(value);
}

export function isHttpsUrl(value) {
  if (typeof value !== "string") return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export function validateConfig(config) {
  const errors = [];
  const need = (ok, message) => {
    if (!ok) errors.push(message);
  };
  const text = (value) => typeof value === "string" && value.trim().length > 0;
  const money = (value) => Number.isFinite(value) && value >= 0;
  const list = (value) => Array.isArray(value) && value.length > 0;

  if (!config || typeof config !== "object") return ["El config no es un objeto JSON."];

  need(["activo", "suspendido"].includes(config.estado), 'estado debe ser "activo" o "suspendido".');
  need(["demo", "produccion"].includes(config.modo), 'modo debe ser "demo" o "produccion".');
  need(["profesional", "catalogo"].includes(config.pack), 'pack debe ser "profesional" o "catalogo".');

  const negocio = config.negocio ?? {};
  for (const key of ["nombre", "rubro", "zona", "descripcion"]) need(text(negocio[key]), `negocio.${key} es obligatorio.`);

  const contacto = config.contacto ?? {};
  need(WHATSAPP.test(contacto.whatsapp ?? ""), "contacto.whatsapp: solo dígitos con código de país (ej. 5491100000000).");
  for (const key of ["instagram", "facebook"]) {
    if (contacto[key]) need(isHttpsUrl(contacto[key]), `contacto.${key} debe ser una URL https.`);
  }

  const colores = config.marca?.colores ?? {};
  for (const key of ["primario", "acento", "fondo", "texto"]) need(HEX.test(colores[key] ?? ""), `marca.colores.${key} debe ser #RRGGBB.`);
  for (const key of ["logo", "portada"]) {
    if (config.marca?.[key]) need(ASSET.test(config.marca[key]), `marca.${key} debe ser un archivo dentro de assets/.`);
  }

  need(text(config.textos?.titulo), "textos.titulo es obligatorio.");
  need(text(config.textos?.subtitulo), "textos.subtitulo es obligatorio.");
  need(list(config.servicios), "servicios necesita al menos un elemento.");
  for (const [i, s] of (config.servicios ?? []).entries()) need(text(s?.nombre) && text(s?.texto), `servicios[${i}] necesita nombre y texto.`);
  for (const [i, f] of (config.textos?.faq ?? []).entries()) need(text(f?.q) && text(f?.a), `textos.faq[${i}] necesita q y a.`);

  if (config.dominio) need(DOMAIN.test(config.dominio), "dominio no es válido (ej. minegocio.com.ar).");
  if (config.modo === "produccion") need(Boolean(config.dominio), "En producción hace falta dominio.");
  if (config.asistente?.endpoint) need(isHttpsUrl(config.asistente.endpoint), "asistente.endpoint debe ser https.");
  if (config.link_regularizar) need(isHttpsUrl(config.link_regularizar), "link_regularizar debe ser una URL https.");
  if (config.pedidos) {
    need(isHttpsUrl(config.pedidos.endpoint), "pedidos.endpoint debe ser una URL https.");
    need(isSlug(config.pedidos.sitio), "pedidos.sitio debe ser un identificador válido (minúsculas, números y guiones).");
  }

  const tool = config.herramienta;
  if (!tool || !TOOL_TYPES.includes(tool.tipo)) {
    errors.push(`herramienta.tipo debe ser uno de: ${TOOL_TYPES.join(", ")}.`);
    return errors;
  }
  need(text(tool.titulo), "herramienta.titulo es obligatorio.");

  if (tool.tipo === "cotizador") {
    need(list(tool.fallas), "herramienta.fallas necesita al menos un elemento.");
    for (const [i, f] of (tool.fallas ?? []).entries()) need(text(f?.nombre) && money(f?.desde) && money(f?.hasta) && f.hasta >= f.desde, `herramienta.fallas[${i}] necesita nombre, desde y hasta.`);
    need(tool.recargo_urgencia === undefined || money(tool.recargo_urgencia), "herramienta.recargo_urgencia debe ser un número (porcentaje).");
  }
  if (tool.tipo === "catalogo") {
    need(list(tool.productos), "herramienta.productos necesita al menos un elemento.");
    if (tool.link_sena) need(isHttpsUrl(tool.link_sena), "herramienta.link_sena debe ser una URL https.");
    if (tool.descuento_transferencia !== undefined) need(Number.isFinite(tool.descuento_transferencia) && tool.descuento_transferencia >= 0 && tool.descuento_transferencia <= 50, "herramienta.descuento_transferencia debe ser un porcentaje entre 0 y 50.");
    if (tool.alias_transferencia) need(/^[A-Za-z0-9._-]{6,30}$/.test(tool.alias_transferencia), "herramienta.alias_transferencia no es un alias válido.");
    for (const [i, p] of (tool.productos ?? []).entries()) {
      need(text(p?.nombre) && text(p?.categoria) && money(p?.precio), `herramienta.productos[${i}] necesita nombre, categoria y precio.`);
      if (p?.link_pago) need(isHttpsUrl(p.link_pago), `herramienta.productos[${i}].link_pago debe ser https.`);
      if (p?.foto) need(ASSET.test(p.foto), `herramienta.productos[${i}].foto debe estar en assets/.`);
    }
  }
  if (tool.tipo === "armador") {
    need(list(tool.items), "herramienta.items necesita al menos un elemento.");
    for (const [i, it] of (tool.items ?? []).entries()) need(text(it?.nombre) && Number.isFinite(it?.por_invitado) && it.por_invitado > 0 && Number.isInteger(it?.unidades_por_pack) && it.unidades_por_pack > 0 && money(it?.precio_pack), `herramienta.items[${i}] necesita nombre, por_invitado, unidades_por_pack y precio_pack.`);
  }
  if (tool.tipo === "turnos") {
    need(list(tool.prestaciones), "herramienta.prestaciones necesita al menos un elemento.");
    for (const [i, p] of (tool.prestaciones ?? []).entries()) need(text(p?.nombre) && Number.isInteger(p?.minutos) && p.minutos > 0, `herramienta.prestaciones[${i}] necesita nombre y minutos.`);
    need(list(tool.horarios) && tool.horarios.every((h) => /^\d{2}:\d{2}$/.test(h)), "herramienta.horarios debe ser una lista HH:MM.");
    need(list(tool.dias) && tool.dias.every((d) => Number.isInteger(d) && d >= 0 && d <= 6), "herramienta.dias debe ser una lista de 0 (domingo) a 6.");
  }

  return errors;
}
