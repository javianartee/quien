// Pantallas de la lista de la compra. Las piezas comunes (h, boton, pintar…) llegan desde app.js.
import { PAISES, PISTAS, buscarProductos, clasificar, enSuper, esAntiguo, esDe, interpretar, nombreDe, porcentaje, productoDe, resultado, separarArticulos } from "./origenes.js";
import { clave, hoyISO, leerFecha } from "./nucleo.js";
import { mascota } from "./mascota.js";
import { GUIAS, dibujo, enviarFoto, nombreFuente, prepararFoto, tipoDePista } from "./etiqueta.js";

const GUARDADO = "lista-compra";
const HABITUALES = ["Mercadona", "Dia", "Carrefour", "Lidl", "Aldi", "Hipercor", "Supermercado El Corte Inglés", "El Jamón"].map(clave);
const corto = (s) => s.replace(/^Supermercado /, "");
const minus = (t) => t[0].toLowerCase() + t.slice(1);
const juntar = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} y ${l.at(-1)}`);
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export function crearCompra({ h, icono, boton, enlace, pintar, cabecera, barra, ir, volver, fechaLarga, avisoSinRed, datos, envio, conRopa = true, conMejor = true, alEnviar = () => {} }) {
  // Todo se queda en este móvil: la lista, las preferencias y lo que se apunta de las etiquetas.
  const inicial = () => ({ lista: [], origen: "España", segundo: "", supers: null, propios: [] });
  let e = inicial();
  try {
    const g = JSON.parse(localStorage.getItem(GUARDADO) ?? "null");
    if (g && Array.isArray(g.lista)) {
      e = { ...e, ...g, lista: g.lista.filter((x) => x && typeof x.id === "string" && (productoDe(x.id) || typeof x.nombre === "string")),
        propios: Array.isArray(g.propios) ? g.propios.filter((x) => x && typeof x.producto === "string" && (x.supermercado || x.producto.startsWith("c-")) && x.origen && leerFecha(x.fecha)) : [] };
    }
  } catch { /* se empieza de cero */ }
  const guardar = () => { try { localStorage.setItem(GUARDADO, JSON.stringify(e)); } catch { /* sin espacio o en privado */ } };

  // Primero los más habituales; después, los demás por orden alfabético.
  const puesto = (s) => { const i = HABITUALES.indexOf(clave(s)); return i < 0 ? HABITUALES.length : i; };
  const cadenas = () => datos().supers.map((s) => s.nombre).sort((a, b) => puesto(a) - puesto(b));
  // De serie, los supermercados de los que hay algún dato.
  const conDatos = () => cadenas().filter((s) => datos().origenes.some((f) => clave(f.supermercado) === clave(s)));
  const mios = () => (e.supers ? cadenas().filter((s) => e.supers.includes(clave(s))) : conDatos());
  const filas = () => [...e.propios.map((p) => ({ ...p, propio: true, clase: "", detalle: "" })), ...datos().origenes];
  const listo = async () => { await datos().cargados; };
  // De dónde es la empresa del supermercado: un dato aparte de dónde viene lo que vende.
  const empresaDe = (s) => { const pais = datos().supers.find((x) => x.nombre === s)?.datos.sede?.valor; return pais ? h("span", { class: "nota" }, `Empresa con sede en ${pais}`) : null; };

  // ---------- La lista ----------

  let escrito = "";
  async function verLista() {
    const sigue = datos().vigila();
    await listo();
    if (!sigue()) return;
    const zona = h("div", { class: "bloques" }), propuestas = h("ul", { class: "lista propuestas" });
    const error = h("p", { class: "error", role: "alert" });
    const entrada = h("input", { id: "articulo", type: "text", autocomplete: "off", autocapitalize: "sentences", spellcheck: "false", enterkeyhint: "done", maxlength: "200", placeholder: "Gambas, manzanas…",
      oninput: () => { escrito = entrada.value; error.textContent = ""; proponer(); } });
    const anadir = (nuevos) => {
      let n = 0;
      for (const a of nuevos) if (!e.lista.some((x) => x.id === a.id) && e.lista.length < 60) { e.lista.push(a); n++; }
      if (!n && nuevos.length) error.textContent = nuevos.length > 1 ? "Ya los tienes en la lista." : `Ya tienes ${minus(nombreDe(nuevos[0]))} en la lista.`;
      guardar(); entrada.value = escrito = ""; proponer(); refrescar(); entrada.focus();
    };
    const proponer = () => propuestas.replaceChildren(...buscarProductos(entrada.value).map((p) =>
      h("li", {}, h("button", { type: "button", onclick: () => anadir([{ id: p.id }]) }, h("strong", {}, p.nombre), h("em", { class: "etiqueta" }, "Añadir")))));

    const refrescar = () => {
      zona.replaceChildren(...[
        e.lista.length ? h("section", {}, h("h2", {}, plural(e.lista.length, "artículo", "artículos")),
          h("ul", { class: "lista articulos" }, e.lista.map((a) => h("li", {},
            h("button", { type: "button", onclick: () => ir({ v: "comparar", p: a.id }) }, h("strong", {}, nombreDe(a)), h("span", {}, a.en ? `Lo compras en ${corto(a.en)}` : resumen(a))),
            h("button", { type: "button", class: "quitar", "aria-label": `Quitar ${nombreDe(a)}`, onclick: () => { e.lista = e.lista.filter((x) => x.id !== a.id); guardar(); refrescar(); } }, icono("quitar"))))),
          e.lista.length > 1 && h("button", { class: "texto oscuro", type: "button", onclick: () => { e.lista = []; guardar(); refrescar(); entrada.focus(); } }, "Vaciar la lista"))
          : h("p", { class: "nota" }, "Escribe varios a la vez separados por comas: gambas, jamón, manzanas."),
        preferencias(), cercanos(),
      ]);
      pie.replaceChildren(...acciones());
    };
    const resumen = (a) => {
      const n = mios().filter((s) => enSuper(filas(), a.id, s).some((f) => f.origen)).length;
      return n ? `Origen conocido en ${plural(n, "súper", "súper")}` : "Sin datos todavía";
    };
    const acciones = () => (e.lista.length ? [
      conMejor && boton("Mejor súper", () => ir({ v: "mejor" }), { clase: "principal", ic: "tienda" }), boton(conMejor ? "Comparar" : "Comparar supermercados", () => ir({ v: "comparar" }), { clase: conMejor ? "secundario" : "principal", ic: "lista" })].filter(Boolean)
      : [boton("Ver un ejemplo", () => { e.lista = ["Gambas", "Jamón", "Manzanas", "Peras", "Aceitunas"].map(interpretar); guardar(); refrescar(); }, { clase: "secundario", ic: "lista" })]);
    const pie = barra();
    pintar("ficha compra", cabecera(),
      h("main", {}, h("h1", {}, "Lista de la compra"),
        h("form", { onsubmit: (ev) => { ev.preventDefault(); const l = separarArticulos(entrada.value); if (l.length) anadir(l); else error.textContent = "Escribe un producto."; } },
          h("label", { for: "articulo" }, "¿Qué quieres comprar?"),
          h("div", { class: "conboton" }, entrada, h("button", { class: "boton principal", type: "submit", "aria-label": "Añadir a la lista" }, icono("mas")))),
        error, propuestas, avisoSinRed("Usas los últimos datos guardados."), zona),
      pie);
    entrada.value = escrito;
    proponer(); refrescar();
  }

  const selector = (id, texto, valor, opciones, alCambiar) => {
    const s = h("select", { id, onchange: () => alCambiar(s.value) }, opciones.map(([v, t]) => h("option", { value: v }, t)));
    s.value = valor;
    return h("div", { class: "campo" }, h("label", { for: id }, texto), h("div", { class: "eleccion" }, s));
  };
  const paises = () => {
    const vistos = filas().filter((f) => f.origen && !f.clase).flatMap((f) => f.origen.split("/").map((x) => x.trim()));
    return [...PAISES.slice(0, 2), ...[...new Set([...PAISES.slice(2), ...vistos])].filter((p) => !PAISES.slice(0, 2).includes(p)).sort((a, b) => a.localeCompare(b, "es"))];
  };
  const preferencias = (alCambiar = () => {}) => h("section", { class: "preferencias" }, h("h2", {}, "Qué origen prefieres"),
    selector("origen", "Primero", e.origen, paises().map((p) => [p, p]), (v) => { e.origen = v; if (e.segundo === v) e.segundo = ""; guardar(); alCambiar(); }),
    selector("segundo", "Si no hay", e.segundo, [["", "Me da igual"], ...paises().filter((p) => p !== e.origen).map((p) => [p, p])], (v) => { e.segundo = v; guardar(); alCambiar(); }));

  const cercanos = () => {
    const titulo = h("span", {}), poner = () => { const m = mios(); titulo.textContent = m.length ? juntar(m.map(corto)) : "Ninguno elegido"; };
    poner();
    const elegidos = new Set(mios().map(clave));
    return h("details", { class: "plegable cercanos" }, h("summary", {}, h("span", {}, "Mis supermercados", titulo)),
      h("p", { class: "nota" }, "Marca los que tienes en tu ciudad. ", enlace("Verlos en el mapa", "https://www.google.com/maps/search/supermercados")),
      h("div", { class: "casillas" }, cadenas().map((s) => {
        const c = h("input", { type: "checkbox", checked: elegidos.has(clave(s)), onchange: () => { if (c.checked) elegidos.add(clave(s)); else elegidos.delete(clave(s)); e.supers = [...elegidos]; guardar(); poner(); } });
        return h("label", {}, c, h("span", {}, corto(s)), !conDatos().includes(s) && h("small", {}, "Aún sin datos"));
      })));
  };

  // Las dos opciones, siempre a un toque la una de la otra.
  const pestanas = (cual) => conMejor && h("nav", { class: "puertas claras", "aria-label": "Ver" }, [["mejor", "Mejor súper"], ["comparar", "Comparar"]].map(([v, t]) =>
    h("button", { type: "button", "aria-current": v === cual && "page", onclick: () => v !== cual && ir({ v }, { sustituir: true }) }, h("span", {}, t))));
  const vacia = () => pintar("ficha compra", cabecera(), h("main", {}, h("h1", {}, "Tu lista está vacía"), h("p", {}, "Añade algún producto para poder comparar.")),
    barra(boton("Hacer la lista", () => ir({ v: "compra" }), { clase: "principal", ic: "lista" })));
  const barraLista = () => barra(boton("Cambiar la lista", () => ir({ v: "compra" }), { clase: "principal", ic: "lista" }));
  const elegido = () => `de ${e.origen === "Unión Europea" ? "la Unión Europea" : e.origen}`;

  // ---------- Opción 1: el supermercado con más artículos del origen elegido ----------

  async function verMejor() {
    const sigue = datos().vigila();
    await listo();
    if (!sigue()) return;
    if (!e.lista.length) return vacia();
    const zona = h("div", { class: "bloques" });
    const total = e.lista.length;
    const nombres = (x, r) => x.articulos.filter((a) => a.r === r);
    const dichos = (a) => [...new Set(a.filas.filter((f) => f.origen).map((f) => (f.clase === "zona" ? `zona ${f.origen}` : f.clase ? `elaborado en ${f.origen}` : f.origen)))].join(", ");
    const linea = (titulo, l, conOrigen) => l.length > 0 && h("p", {}, h("strong", {}, `${titulo}: `), l.map((a) => minus(nombreDe(a)) + (conOrigen ? ` (${dichos(a)})` : "")).join(", "), ".");
    const tarjeta = (x, i) => h("li", { class: "puesto" },
      h("div", { class: "cabeza" }, h("h3", {}, corto(x.supermercado), empresaDe(x.supermercado)), h("p", { class: "cifra" }, h("strong", {}, `${porcentaje(x.si, total)} %`), h("span", {}, `${x.si} de ${total}`))),
      h("div", { class: "tramos", "aria-hidden": "true" }, [...nombres(x, "si"), ...nombres(x, "puede"), ...nombres(x, "otro"), ...nombres(x, "nada")].map((a) => h("i", { class: a.r }))),
      h("div", { class: "desglose" },
        linea(`Hay ${elegido()}`, nombres(x, "si")), linea("Puede ser", nombres(x, "puede"), true), linea("De otro origen", nombres(x, "otro"), true), linea("Sin dato", nombres(x, "nada")),
        x.segundos > 0 && h("p", {}, h("strong", {}, `De ${e.segundo}: `), x.articulos.filter((a) => a.segundo).map((a) => minus(nombreDe(a))).join(", "), ".")));
    const refrescar = () => {
      const c = clasificar(filas(), e.lista, mios(), e.origen, e.segundo), mejor = c.con[0];
      const empate = mejor ? c.con.filter((x) => x.si === mejor.si) : [];
      zona.replaceChildren(...[
        mejor && mejor.si > 0 ? h("p", { class: "veredicto" }, empate.length > 1 ? [h("strong", {}, juntar(empate.map((x) => corto(x.supermercado)))), " empatan: "] : ["En ", h("strong", {}, corto(mejor.supermercado)), " "],
          mejor.si < total ? `encuentras ${elegido()} al menos ${plural(mejor.si, "artículo", "artículos")} de los ${total} de tu lista.`
            : `encuentras ${elegido()} ${total === 1 ? "el único artículo" : `los ${total} artículos`} de tu lista.`)
          : h("p", { class: "veredicto" }, c.con.length ? `En los supermercados que conocemos no hemos visto nada ${elegido()} de tu lista.` : "Todavía no hay datos suficientes para decirte un súper."),
        c.con.length > 0 && h("ol", { class: "podio" }, c.con.map(tarjeta)),
        c.con.some((x) => x.nada) && h("p", { class: "nota" }, "El porcentaje es sobre toda tu lista. Donde falta algún dato, el real puede ser mayor."),
        c.pocos.length > 0 && h("section", {}, h("h2", {}, "Con pocos datos"), h("p", { class: "nota" }, "Sabemos menos de la mitad de tu lista. No sería justo darles un porcentaje."),
          h("ul", { class: "lista" }, c.pocos.map((x) => h("li", {}, h("p", {}, h("strong", {}, corto(x.supermercado)), h("span", {}, x.conDato === 1 ? `Solo conocemos 1 artículo, y ${x.si ? "" : "no "}es ${elegido()}` : `${x.si} de los ${x.conDato} artículos con dato son ${elegido()}`)))))),
        c.sin.length > 0 && h("p", { class: "nota" }, `Sin datos de tu lista: ${juntar(c.sin.map(corto))}.`),
        preferencias(refrescar),
      ].filter(Boolean));
    };
    pintar("ficha compra", cabecera(), h("main", {}, h("h1", {}, "Mejor súper para tu lista"), pestanas("mejor"), zona), barraLista());
    refrescar();
  }

  // ---------- Opción 2: cada artículo, súper a súper ----------

  async function verComparar({ p } = {}) {
    const sigue = datos().vigila();
    await listo();
    if (!sigue()) return;
    const suelto = p ? e.lista.find((x) => x.id === p) ?? (productoDe(p) && { id: p }) : null;
    const lista = p ? [suelto].filter(Boolean) : e.lista;
    if (!lista.length) return vacia();
    const zona = h("div", { class: "bloques" });
    const refrescar = () => zona.replaceChildren(...lista.map(bloque));
    const bloque = (a) => {
      const todos = mios().map((s) => ({ s, f: enSuper(filas(), a.id, s) }));
      const orden = { si: 0, puede: 1, otro: 2, nada: 3 }, seg = (x) => (e.segundo && resultado(x.f, e.segundo) === "si" ? 0 : 1);
      const con = todos.filter((x) => x.f.length).sort((x, y) => orden[resultado(x.f, e.origen)] - orden[resultado(y.f, e.origen)] || seg(x) - seg(y));
      const sin = todos.filter((x) => !x.f.length).map((x) => corto(x.s)), enLista = e.lista.find((x) => x.id === a.id);
      return h("section", { class: "articulo" }, h("h2", {}, nombreDe(a)),
        con.length > 0 ? h("ul", { class: "origenes" }, con.map(({ s, f }) => h("li", { class: enLista?.en === s && "elegido" },
          h("div", { class: "cabeza" }, h("h3", {}, corto(s), empresaDe(s)), enLista && h("button", { type: "button", class: "elegir", "aria-pressed": String(enLista.en === s), onclick: () => { if (enLista.en === s) delete enLista.en; else enLista.en = s; guardar(); refrescar(); } }, enLista.en === s ? "Elegido" : "Elegir")),
          f.map(ficha)))) : h("p", {}, "Todavía no sabemos de dónde es en ningún súper."),
        sin.length > 0 && con.length > 0 && h("p", { class: "nota" }, `Sin dato: ${juntar(sin)}.`),
        h("p", { class: "nota" }, PISTAS[productoDe(a.id)?.pista ?? "libre"]),
        boton(envio() ? "Enviar una foto de la etiqueta" : "Apuntar lo que pone la etiqueta", () => ir({ v: "apuntar", p: a.id, ...(a.nombre && { n: a.nombre }) }), { clase: "linea", ic: envio() ? "foto" : "etiqueta" }));
    };
    const ficha = (f) => {
      const r = f.origen && !f.clase ? esDe(f.origen, e.origen) : "no";
      const texto = !f.origen ? "No lo dice" : f.clase === "zona" ? `Pescado en: ${f.origen}` : f.clase ? `Elaborado en ${f.origen}` : f.origen.replace(/\s*\/\s*/g, " o ");
      return h("div", { class: "visto" }, h("p", { class: `pais ${!f.origen ? "nada" : r}` }, texto), f.articulo && h("p", {}, f.articulo),
        h("p", { class: "nota" }, f.detalle && `${f.detalle} `,
          f.propio ? [`Lo apuntaste tú el ${fechaLarga(f.fecha)}. `, h("button", { type: "button", class: "enlinea", onclick: () => { e.propios = e.propios.filter((x) => !(x.producto === f.producto && x.supermercado === f.supermercado && x.fecha === f.fecha && x.origen === f.origen)); guardar(); refrescar(); } }, "Borrar")]
            : [enlace(nombreFuente(f.fuente), f.fuente), `, ${fechaLarga(f.fecha)}.`],
          esAntiguo(f.fecha) && h("strong", {}, " Hace más de 3 meses: puede haber cambiado.")));
    };
    pintar("ficha compra", cabecera(), h("main", {}, h("h1", {}, p ? "¿De dónde es?" : "Compara tu lista"), !p && pestanas("comparar"),
      h("p", { class: "nota" }, "El origen cambia con la temporada y la tienda. La etiqueta manda."), zona), barraLista());
    refrescar();
  }

  // ---------- Apuntar lo que pone la etiqueta ----------

  // Lo apuntado al escanear se guarda con su código de barras.
  const apuntado = (codigo) => e.propios.find((x) => x.producto === `c-${codigo}`) ?? null;
  const olvidar = (codigo) => { e.propios = e.propios.filter((x) => x.producto !== `c-${codigo}`); guardar(); };
  // Una sola pantalla: dónde mirarlo, foto y lo que pone. Sirve para un código escaneado y para un artículo de la lista.
  async function verApuntar({ p, n, b, t, en }) {
    const sigue = datos().vigila();
    await listo();
    if (!sigue()) return;
    const codigo = /^\d{8,14}$/.test(b ?? "") ? b : "";
    const a = codigo ? null : productoDe(p) ?? e.lista.find((x) => x.id === p) ?? (n && p?.startsWith("x-") ? { id: p, nombre: String(n).slice(0, 40) } : null);
    if (!codigo && !a) return ir({ v: "compra" }, { sustituir: true });
    const destino = envio(), nombre = codigo ? String(n ?? "").slice(0, 60) : nombreDe(a);
    let tipo = GUIAS[t] ? t : a ? tipoDePista(a.pista, a.id) : "envasado", foto = null, pais = "", donde = cadenas().find((x) => clave(x) === clave(en)) ?? mios()[0] ?? cadenas()[0];
    const error = h("p", { class: "error", role: "alert" }), avisa = (texto) => { error.textContent = texto; return null; };
    const texto = (id, max, otros = {}) => h("input", { id, type: "text", maxlength: String(max), autocomplete: "off", ...otros });
    const cual = texto("cual", 60, { placeholder: a ? "Bandeja de 500 g" : "Marca y producto" }), otro = texto("otro", 40), hueco = h("div", { class: "campo", hidden: true }, h("label", { for: "otro" }, "¿Qué pone?"), otro);

    const guia = h("div", { class: "donde" }), pintarGuia = () => {
      const g = GUIAS[tipo];
      guia.replaceChildren(dibujo(tipo), h("p", { class: "busca" }, "Busca ", ...g.busca.flatMap((x, k) => [k ? " " : "", h("strong", {}, x)]), "."), h("p", {}, g.donde),
        h("p", { class: "novale" }, h("strong", {}, "No valen "), ["ropa", "otro"].includes(tipo) ? "el código de barras ni la dirección de la empresa." : "el código de barras, el óvalo con letras ni la dirección de la empresa.", " No dicen de dónde viene."),
        h("p", { class: "nota" }, g.nota, ...(g.fuente ? [" Fuente: ", enlace(...g.fuente), "."] : [])));
    };
    pintarGuia();
    const cambiarTipo = selector("tipo", "Qué es", tipo, Object.entries(GUIAS).filter(([k]) => conRopa || k !== "ropa").map(([k, g]) => [k, g.nombre]), (v) => { tipo = v; pintarGuia(); });

    const vista = h("div", { class: "vista", hidden: true }), rotulo = h("span", {}, "Hacer la foto"), estado = h("p", { class: "nota", role: "status" });
    const elegida = async (ev) => {
      const archivo = ev.target.files?.[0];
      ev.target.value = "";
      if (!archivo) return;
      error.textContent = ""; estado.textContent = "Preparando la foto…";
      try {
        foto = await prepararFoto(archivo);
        const url = URL.createObjectURL(foto), img = h("img", { src: url, alt: "Tu foto de la etiqueta" });
        img.addEventListener("load", () => URL.revokeObjectURL(url));
        vista.replaceChildren(img); vista.hidden = false; rotulo.textContent = "Repetir la foto"; estado.textContent = "¿Se lee bien? Si sale borrosa, repítela.";
      } catch { foto = null; vista.hidden = true; estado.textContent = ""; avisa("No hemos podido abrir esa foto. Prueba con otra."); }
    };
    const camara = destino && h("section", { class: "paso" }, h("h2", {}, "Haz una foto de esa parte"),
      h("p", {}, "Acércate hasta que se lea bien. Que no salgan personas."), vista,
      h("label", { class: "boton linea" }, icono("foto"), rotulo, h("input", { type: "file", accept: "image/*", capture: "environment", class: "oculto", onchange: elegida })),
      h("label", { class: "otra" }, "Elegir una que ya tengo", h("input", { type: "file", accept: "image/*", class: "oculto", onchange: elegida })), estado);

    const origen = () => { const x = (pais === "otro" ? otro.value : pais).trim(); return clave(x) ? x[0].toUpperCase() + x.slice(1) : ""; };
    const apuntar = () => {
      const o = origen();
      if (!o) return false;
      if (codigo) { olvidar(codigo); e.propios = [{ producto: `c-${codigo}`, supermercado: "", articulo: (nombre || cual.value.trim()).slice(0, 60), origen: o, fecha: hoyISO() }, ...e.propios].slice(0, 300); }
      else {
        e.propios = [{ producto: a.id, supermercado: donde, origen: o, articulo: cual.value.trim(), fecha: hoyISO() },
          ...e.propios.filter((x) => !(x.producto === a.id && x.supermercado === donde && clave(x.articulo) === clave(cual.value)))].slice(0, 300);
        if (e.supers && !e.supers.includes(clave(donde))) e.supers.push(clave(donde));
        if (!e.supers && !conDatos().includes(donde)) e.supers = [...conDatos(), donde].map(clave);
      }
      guardar();
      return true;
    };
    const guardarAqui = () => (apuntar() ? volver() : avisa(pais === "otro" ? "Escribe lo que pone." : "Elige el país."));
    const enviar = () => {
      if (!foto) return avisa("Haz primero la foto de la etiqueta.");
      if (navigator.onLine === false) return avisa("No tienes conexión. Prueba cuando la recuperes.");
      if (a) alEnviar(donde, a.id);
      const guardado = apuntar(), que = [nombre, cual.value.trim()].filter(Boolean).join(", ") || "Producto sin nombre";
      enviarFoto({ destino, foto, asunto: `Etiqueta: ${que}${codigo ? ` (${codigo})` : ""}`, datos: { producto: que, codigo, supermercado: codigo ? "" : corto(donde), tipo: GUIAS[tipo].nombre, pone: origen() || "No lo ha escrito" },
        vuelta: `${location.origin}${location.pathname}?v=gracias${guardado ? "&g=1" : ""}${en ? `&en=${encodeURIComponent(donde)}` : ""}` });
    };
    pintar("ficha compra ayuda", cabecera(),
      h("main", {}, destino ? h("div", { class: "titular" }, h("h1", {}, "Ayúdanos con una foto"), mascota("foto")) : h("h1", {}, "¿Qué origen pone?"),
        h("p", { class: "resumen" }, h("strong", {}, nombre || "Producto"), codigo ? h("span", {}, `Código: ${codigo}`) : en && h("span", {}, corto(donde))),
        h("form", { onsubmit: (ev) => { ev.preventDefault(); if (destino) enviar(); else guardarAqui(); } },
          h("section", { class: "paso" }, h("h2", {}, "Mira dónde lo pone"), cambiarTipo, guia),
          camara,
          h("section", { class: "paso" }, h("h2", {}, destino ? "¿Qué pone? (opcional)" : "¿Qué pone?"),
            a && selector("donde", "Supermercado", donde, [...new Set([...mios(), ...cadenas()])].map((x) => [x, corto(x)]), (v) => { donde = v; }),
            selector("pais", "País de origen", "", [["", "Elige"], ...paises().map((x) => [x, x]), ["otro", "Otro"]], (v) => { pais = v; hueco.hidden = v !== "otro"; error.textContent = ""; if (v === "otro") otro.focus(); }),
            hueco, (a || !nombre) && [h("label", { for: "cual" }, a ? "¿Cuál es? (opcional)" : "¿Qué producto es?"), cual]),
          error,
          destino ? [boton("Enviar la foto", null, { clase: "principal", tipo: "submit" }), boton("Guardarlo solo en este móvil", guardarAqui, { clase: "linea" }),
            h("p", { class: "nota" }, "Nos llega la foto y lo que has escrito, sin tu nombre ni tu ubicación. Podemos publicar la foto como prueba del origen. La envía FormSubmit, un servicio externo."),
            codigo && h("p", { class: "nota" }, "¿Tienes cuenta en Open Food Facts? ", enlace("Escríbelo tú en su ficha", `https://es.openfoodfacts.org/cgi/product.pl?type=edit&code=${codigo}`), " y saldrá aquí al momento.")]
            : [boton("Guardar", null, { clase: "principal", tipo: "submit" }), h("p", { class: "nota" }, "Se guarda solo en este móvil.")])));
  }

  function verGracias({ g, en }) {
    pintar("ficha compra", cabecera(), h("main", {}, h("div", { class: "titular" }, h("h1", {}, "Gracias por la foto"), mascota("saluda")),
      h("p", {}, "La miraremos y, si se lee bien, añadiremos el origen para todo el mundo."), g && h("p", {}, "Mientras tanto, en este móvil ya sale lo que has puesto."),
      en ? boton("Seguir con los que faltan", () => ir({ v: "faltan", en }), { clase: "principal", ic: "foto" }) : boton("Escanear otro", () => ir({ v: "escanear" }), { clase: "principal", ic: "barras" }), boton("Ir a la lista de la compra", () => ir({ v: "compra" }), { clase: "linea", ic: "lista" })));
  }

  return { verLista, verMejor, verComparar, verApuntar, verGracias, apuntado, olvidar };
}
