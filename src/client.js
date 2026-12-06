(() => {
  const sitio = JSON.parse(document.getElementById("sitio").textContent);
  const tool = sitio.herramienta;
  const $ = (id) => document.getElementById(id);
  const pesos = (n) => "$" + Math.round(n).toLocaleString("es-AR");
  const wa = (mensaje) => `https://wa.me/${sitio.whatsapp}?text=${encodeURIComponent(mensaje)}`;
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const chip = (label, onClick) => el("button", { type: "button", className: "chip", textContent: label, onclick: onClick });

  const herramientas = {
    cotizador() {
      const falla = $("cot-falla"), urgente = $("cot-urgente"), barrio = $("cot-barrio");
      const update = () => {
        const f = tool.fallas[falla.value];
        const factor = urgente.checked ? 1 + (tool.recargo_urgencia ?? 0) / 100 : 1;
        const rango = `${pesos(f.desde * factor)} a ${pesos(f.hasta * factor)}`;
        $("cot-total").textContent = rango;
        $("cot-enviar").href = wa(`Hola ${sitio.nombre}, necesito: ${f.nombre}.${urgente.checked ? " Es urgente." : ""}${barrio.value ? ` Estoy en ${barrio.value}.` : ""} Vi el estimado de ${rango}.`);
      };
      [falla, urgente, barrio].forEach((n) => n.addEventListener("input", update));
      update();
    },

    catalogo() {
      const carrito = new Map();
      let categoria = "Todo";
      const conTransferencia = (monto) => monto * (1 - (tool.descuento_transferencia ?? 0) / 100);
      const categorias = ["Todo", ...new Set(tool.productos.map((p) => p.categoria))];
      const cambiar = (i, delta) => {
        const n = (carrito.get(i) ?? 0) + delta;
        if (n > 0) carrito.set(i, n);
        else carrito.delete(i);
        pintarCarrito();
      };
      let pedido = { items: [], total: 0 };
      // Aviso al panel de pedidos (n8n). Es opcional y nunca bloquea el WhatsApp.
      $("cat-enviar").addEventListener("click", () => {
        if (!sitio.pedidos || !pedido.items.length) return;
        try {
          fetch(sitio.pedidos.endpoint, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ sitio: sitio.pedidos.sitio, ...pedido }) }).catch(() => {});
        } catch {}
      });
      const pintarLista = () => {
        const q = $("cat-buscar").value.trim().toLowerCase();
        const visibles = tool.productos
          .map((p, i) => [p, i])
          .filter(([p]) => (categoria === "Todo" || p.categoria === categoria) && p.nombre.toLowerCase().includes(q));
        $("cat-lista").replaceChildren(
          ...(visibles.length ? visibles.map(([p, i]) => {
            const card = el("article", { className: "tarjeta producto" });
            if (p.foto) card.append(el("img", { src: p.foto, alt: p.nombre, loading: "lazy" }));
            card.append(
              el("small", { textContent: p.categoria }),
              el("h3", { textContent: p.nombre }),
              el("p", { className: "precio", textContent: pesos(p.precio) }),
              ...(tool.descuento_transferencia ? [el("p", { className: "transferencia", textContent: `${pesos(conTransferencia(p.precio))} con transferencia` })] : []),
              el("button", { type: "button", className: "boton chico", textContent: "Agregar", onclick: () => cambiar(i, 1) }),
            );
            if (p.link_pago) card.append(el("a", { className: "pago", href: p.link_pago, target: "_blank", rel: "noopener", textContent: "Pagar online" }));
            return card;
          }) : [el("p", { textContent: "No encontramos ese producto. Consultanos por WhatsApp." })]),
        );
      };
      const pintarCarrito = () => {
        let total = 0;
        const lineas = [];
        const items = [...carrito].map(([i, n]) => {
          const p = tool.productos[i];
          total += p.precio * n;
          lineas.push(`${n} x ${p.nombre} (${pesos(p.precio * n)})`);
          return el("li", {}, el("span", { textContent: `${n} × ${p.nombre}` }), el("span", {}, chip("−", () => cambiar(i, -1)), chip("+", () => cambiar(i, 1))));
        });
        $("cat-carrito").replaceChildren(...(items.length ? items : [el("li", { textContent: "Todavía no agregaste productos." })]));
        $("cat-total").textContent = pesos(total);
        const transf = $("cat-transf");
        transf.hidden = !(tool.descuento_transferencia && total > 0);
        if (!transf.hidden) transf.textContent = `${pesos(conTransferencia(total))} si pagás por transferencia${tool.alias_transferencia ? ` (alias ${tool.alias_transferencia})` : ""}`;
        pedido = { items: [...carrito].map(([i, n]) => ({ producto: tool.productos[i].nombre, cantidad: n, precio: tool.productos[i].precio })), total };
        $("cat-enviar").href = wa(lineas.length ? `Hola ${sitio.nombre}, quiero hacer este pedido:\n${lineas.join("\n")}\nTotal: ${pesos(total)}${tool.descuento_transferencia ? `\nCon transferencia: ${pesos(conTransferencia(total))}` : ""}` : `Hola ${sitio.nombre}, quiero hacer un pedido.`);
      };
      $("cat-chips").replaceChildren(...categorias.map((c) => {
        const boton = chip(c, () => {
          categoria = c;
          [...$("cat-chips").children].forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
          pintarLista();
        });
        boton.setAttribute("aria-pressed", String(c === categoria));
        return boton;
      }));
      $("cat-buscar").addEventListener("input", pintarLista);
      pintarLista();
      pintarCarrito();
    },

    armador() {
      const input = $("arm-invitados");
      const update = () => {
        const invitados = Math.min(500, Math.max(1, Math.floor(Number(input.value) || 1)));
        let total = 0;
        const lineas = tool.items.map((item) => {
          const packs = Math.ceil((invitados * item.por_invitado) / item.unidades_por_pack);
          total += packs * item.precio_pack;
          return `${packs} pack${packs > 1 ? "s" : ""} de ${item.nombre} (x${item.unidades_por_pack})`;
        });
        $("arm-lista").replaceChildren(...lineas.map((l) => el("li", { textContent: l })));
        $("arm-total").textContent = pesos(total);
        $("arm-enviar").href = wa(`Hola ${sitio.nombre}, armé una lista para ${invitados} invitados:\n${lineas.join("\n")}\nTotal estimado: ${pesos(total)}`);
      };
      input.addEventListener("input", update);
      update();
    },

    turnos() {
      const prestacion = $("tur-prestacion"), dia = $("tur-dia"), nombre = $("tur-nombre");
      let horario = null;
      const hoy = new Date();
      dia.min = new Date(hoy.getTime() - hoy.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      const update = () => {
        const p = tool.prestaciones[prestacion.value];
        const fecha = dia.value ? new Date(`${dia.value}T12:00:00`) : null;
        const abierto = !fecha || tool.dias.includes(fecha.getDay());
        const completo = fecha && abierto && horario;
        $("tur-aviso").textContent = !abierto ? "Ese día no atendemos. Elegí otro." : `Duración aproximada: ${p.minutos} min. El turno se confirma por WhatsApp.`;
        const boton = $("tur-enviar");
        boton.setAttribute("aria-disabled", String(!completo));
        boton.textContent = completo ? "Pedir turno por WhatsApp" : "Elegí día y horario";
        boton.href = completo ? wa(`Hola ${sitio.nombre}, quiero un turno para ${p.nombre} el ${fecha.toLocaleDateString("es-AR")} a las ${horario}.${nombre.value ? ` Soy ${nombre.value}.` : ""}`) : "#herramienta";
      };
      $("tur-horarios").replaceChildren(...tool.horarios.map((h) => {
        const boton = chip(h, () => {
          horario = h;
          [...$("tur-horarios").children].forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
          update();
        });
        boton.setAttribute("aria-pressed", "false");
        return boton;
      }));
      [prestacion, dia, nombre].forEach((n) => n.addEventListener("input", update));
      update();
    },
  };
  herramientas[tool.tipo]();

  // Asistente: contesta solo con las preguntas frecuentes del negocio. Si hay
  // un endpoint propio (n8n) consulta ahí; ante cualquier falla deriva a WhatsApp.
  const chat = $("chat"), mensajes = $("chat-mensajes"), abrir = $("chat-abrir");
  const decir = (texto, quien = "bot") => {
    mensajes.append(el("p", { className: quien, textContent: texto }));
    mensajes.scrollTop = mensajes.scrollHeight;
  };
  const derivar = (consulta) => {
    mensajes.append(el("p", { className: "bot" }, el("a", { href: wa(`Hola ${sitio.nombre}, tengo esta consulta: ${consulta}`), textContent: "Seguir por WhatsApp →" })));
    mensajes.scrollTop = mensajes.scrollHeight;
  };
  const normalizar = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const buscarFaq = (consulta) => {
    const palabras = normalizar(consulta).split(/\W+/).filter((w) => w.length > 3);
    let mejor = null, puntaje = 0;
    for (const f of sitio.faq) {
      const texto = normalizar(f.q);
      const n = palabras.filter((w) => texto.includes(w)).length;
      if (n > puntaje) [mejor, puntaje] = [f, n];
    }
    return mejor;
  };
  const responder = async (consulta) => {
    decir(consulta, "yo");
    if (sitio.endpoint) {
      try {
        const res = await fetch(sitio.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sitio: sitio.nombre, pregunta: consulta }), signal: AbortSignal.timeout(12000) });
        const data = res.ok ? await res.json() : null;
        if (data?.respuesta) {
          decir(String(data.respuesta));
          return derivar(consulta);
        }
      } catch { /* sigue con las preguntas frecuentes */ }
    }
    const f = buscarFaq(consulta);
    decir(f ? f.a : "Eso prefiero que te lo conteste una persona, así no te doy un dato equivocado.");
    derivar(consulta);
  };
  const mostrar = (visible) => {
    chat.hidden = !visible;
    abrir.setAttribute("aria-expanded", String(visible));
    if (visible && !mensajes.childElementCount) decir(`¡Hola! Soy el asistente de ${sitio.nombre}. ¿En qué te ayudo?`);
    if (visible) $("chat-texto").focus();
  };
  abrir.addEventListener("click", () => mostrar(chat.hidden));
  $("chat-cerrar").addEventListener("click", () => mostrar(false));
  $("chat-opciones").replaceChildren(...sitio.faq.slice(0, 3).map((f) => chip(f.q, () => { decir(f.q, "yo"); decir(f.a); })));
  $("chat-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const consulta = $("chat-texto").value.trim();
    if (!consulta) return;
    $("chat-texto").value = "";
    responder(consulta);
  });
})();
