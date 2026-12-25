import config from "./config.js";
import { PRODUCTOS_EJEMPLO } from "./ejemplos.js";
import {
  ESTADOS, buscarMarcas, clave, cruzarMarcas, dato, decodificar, esEjemplo, fechaLarga, hoyISO,
  leerCodigo, leerCSV, leerRespuestaOFF, nombreVisible,
} from "./nucleo.js";
import { abrirCamara, leerFoto, precargarLector } from "./camara.js";

const app = document.getElementById("app");
const anuncio = document.getElementById("anuncio");
const esIPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const URL_OFF = "https://world.openfoodfacts.org";

let filas = [];
let tablaDisponible = true;
let turno = 0;          // cambia con cada pantalla; evita pintar respuestas antiguas
let alSalir = null;     // apaga la cámara al cambiar de pantalla
const memoria = new Map(); // productos ya consultados en esta visita

// ---------- Piezas de pantalla ----------

const TRAZOS = {
  barras: "M4 5v14M8 5v14M11 5v14M15 5v14M17.5 5v14M20 5v14",
  lupa: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20",
  teclado: "M3 6h18v12H3zM7 10h.01M12 10h.01M17 10h.01M8 14h8",
  flecha: "M4 12h15M13 6l6 6-6 6",
  atras: "M20 12H5M11 6l-6 6 6 6",
  foto: "M4 7h4l1.5-2h5L16 7h4v12H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
  luz: "M9 3h6v5l-1.5 2v11h-3V10L9 8zM12 13v2",
  sinred: "M4 4l16 16M5 12.5a10 10 0 0 1 4-2.4M19 12.5a10 10 0 0 0-5-2.7M8.5 16a5 5 0 0 1 6 0M12 19.5h.01",
  fuera: "M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9",
};
function icono(nombre) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "icono");
  const p = document.createElementNS(ns, "path");
  p.setAttribute("d", TRAZOS[nombre]);
  svg.append(p);
  return svg;
}

// Crea un elemento. El texto siempre entra como texto, nunca como HTML.
function h(etiqueta, props = {}, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...hijos.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
const boton = (texto, alPulsar, { clase = "", ic, tipo = "button" } = {}) =>
  h("button", { class: `boton ${clase}`, type: tipo, onclick: alPulsar }, ic && icono(ic), h("span", {}, texto));
const enlace = (texto, href) =>
  h("a", { href, target: "_blank", rel: "noopener noreferrer" }, texto, icono("fuera"));

function pintar(clase, ...contenido) {
  app.className = clase;
  app.replaceChildren(...contenido.flat().filter(Boolean));
  scrollTo(0, 0);
  const titulo = app.querySelector("h1");
  if (titulo) {
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
    document.title = titulo.textContent === config.nombre ? config.nombre : `${titulo.textContent} – ${config.nombre}`;
  }
}
const cabecera = () =>
  h("header", { class: "cabecera" },
    h("button", { class: "volver", type: "button", onclick: volver }, icono("atras"), h("span", {}, "Volver")));
const barra = (...botones) => h("nav", { class: "barra", "aria-label": "Acciones" }, ...botones);
const barraHabitual = (texto = "Escanear otro") => barra(
  boton(texto, () => ir({ v: "escanear" }), { clase: "principal", ic: "barras" }),
  boton("Buscar", () => ir({ v: "buscar" }), { clase: "secundario", ic: "lupa" }));

// ---------- Navegación ----------

let actual = {};
let profundidad = 0;
function ir(destino, { sustituir = false } = {}) {
  actual = destino;
  if (!sustituir) profundidad++;
  try {
    const q = new URLSearchParams(destino).toString();
    history[sustituir ? "replaceState" : "pushState"]({ destino, profundidad }, "", q ? `?${q}` : location.pathname);
  } catch { /* sin historial la web sigue funcionando */ }
  mostrar();
}
function volver() {
  if (profundidad > 0 && history.state?.profundidad > 0) history.back();
  else ir({}, { sustituir: true });
}
addEventListener("popstate", (e) => {
  actual = e.state?.destino ?? Object.fromEntries(new URLSearchParams(location.search));
  profundidad = e.state?.profundidad ?? 0;
  mostrar();
});

function mostrar() {
  alSalir?.();
  alSalir = null;
  turno++;
  if (actual.c) return verProducto(actual.c);
  if (actual.m) return verMarca(actual.m);
  ({ escanear: verEscaner, buscar: verBuscador, codigo: verTeclado, info: verInfo, mensaje: verMensaje }[actual.v] ?? verInicio)();
}

// ---------- Inicio ----------

function verInicio() {
  pintar("inicio",
    h("div", { class: "barras", "aria-hidden": "true" },
      [3, 1, 2, 1, 1, 4, 1, 2, 3, 1, 1, 2, 4, 1, 2, 1, 3, 1, 2, 2, 1, 4, 1, 1, 3, 2, 1, 2].map((n) => h("i", { class: `b${n}` }))),
    h("main", {},
      h("h1", {}, config.nombre),
      h("p", {}, "Escanea un producto o busca una marca y mira a qué empresa pertenece."),
      avisoSinRed("Puedes buscar marcas. Para escanear productos hace falta conexión.")),
    h("nav", { class: "acciones", "aria-label": "Empezar" },
      boton("Escanear producto", () => ir({ v: "escanear" }), { clase: "principal enorme", ic: "barras" }),
      h("div", { class: "pareja" },
        boton("Buscar marca", () => ir({ v: "buscar" }), { clase: "claro", ic: "lupa" }),
        boton("Escribir código", () => ir({ v: "codigo" }), { clase: "claro", ic: "teclado" })),
      h("button", { class: "texto", type: "button", onclick: () => ir({ v: "info" }) }, "De dónde salen los datos")));
}
const avisoSinRed = (texto) => navigator.onLine ? null
  : h("p", { class: "sinred" }, icono("sinred"), h("span", {}, h("strong", {}, "Sin conexión. "), texto));

// ---------- Escáner ----------

function verEscaner() {
  const mio = turno;
  const video = h("video", { playsinline: true, muted: true, autoplay: true, "aria-label": "Imagen de la cámara" });
  video.muted = true;
  const pista = h("p", { class: "pista", role: "status" }, "Encendiendo la cámara…");
  const luz = h("div", { class: "luz" });
  pintar("escaner", 
    h("header", { class: "cabecera" },
      h("button", { class: "volver", type: "button", onclick: volver }, icono("atras"), h("span", {}, "Volver")), luz),
    h("main", {}, h("h1", { class: "oculto" }, "Escanear"), video, h("div", { class: "marco", "aria-hidden": "true" }), pista),
    barra(boton("Escribir código", () => ir({ v: "codigo" }, { sustituir: true }), { clase: "principal", ic: "teclado" }), botonFoto()));

  let control = null, reloj;
  const encender = async () => {
    try {
      const c = await abrirCamara(video, (codigo) => ir({ c: codigo }, { sustituir: true }));
      if (mio !== turno || document.hidden) return c.parar();
      control = c;
      pista.textContent = "Pon el código dentro del marco";
      reloj = setTimeout(() => { pista.textContent = "¿No lo lee? Aléjalo un poco o escribe el código"; }, 8000);
      luz.replaceChildren();
      if (c.linterna) {
        const b = boton("Luz", async () => {
          try { b.setAttribute("aria-pressed", String(await c.linterna())); } catch { b.remove(); }
        }, { clase: "claro", ic: "luz" });
        b.setAttribute("aria-pressed", "false");
        luz.append(b);
      }
    } catch (e) {
      if (mio === turno) verCamaraNoDisponible(e.motivo);
    }
  };
  const alCambiarVisibilidad = () => {
    if (document.hidden) { control?.parar(); control = null; clearTimeout(reloj); }
    else if (!control) encender();
  };
  document.addEventListener("visibilitychange", alCambiarVisibilidad);
  alSalir = () => {
    document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    clearTimeout(reloj);
    control?.parar();
  };
  encender();
}

function botonFoto() {
  const entrada = h("input", {
    type: "file", accept: "image/*", capture: "environment", class: "oculto", "aria-label": "Hacer una foto del código",
    onchange: async () => {
      const archivo = entrada.files[0];
      if (!archivo) return;
      alSalir?.(); alSalir = null;
      const mio = ++turno;
      pintar("ficha", cabecera(), h("main", {}, h("h1", {}, "Leyendo la foto…")));
      const codigo = await leerFoto(archivo).catch(() => null);
      if (mio !== turno) return;
      if (codigo) return ir({ c: codigo }, { sustituir: true });
      pintar("ficha", cabecera(),
        h("main", {}, h("h1", {}, "No hemos podido leer el código de la foto"),
          h("p", {}, "Acércate, evita los reflejos y que se vean todas las barras. También puedes escribir los números.")),
        barra(boton("Escribir código", () => ir({ v: "codigo" }, { sustituir: true }), { clase: "principal", ic: "teclado" }), botonFoto()));
    },
  });
  return h("label", { class: "boton secundario" }, entrada, icono("foto"), h("span", {}, "Hacer foto"));
}

function verCamaraNoDisponible(motivo) {
  const textos = {
    denegada: ["La cámara está bloqueada", [
      "Puedes seguir sin ella: escribe los números que hay debajo de las barras.",
      esIPhone
        ? "Para activarla en iPhone: toca el botón que hay junto a la dirección de la web, entra en los ajustes del sitio y permite la cámara. Si no aparece, mira en Ajustes, Safari, Cámara."
        : "Para activarla en Android: toca el icono que hay junto a la dirección de la web, entra en Permisos y permite la cámara.",
    ]],
    "sin-camara": ["No encontramos ninguna cámara", ["Escribe los números que hay debajo de las barras."]],
    ocupada: ["No se ha podido encender la cámara", ["Puede que otra aplicación la esté usando. Ciérrala y vuelve a intentarlo, o escribe los números."]],
    "no-compatible": ["Este navegador no deja usar la cámara", ["Abre la web en Safari o en Chrome, o escribe los números que hay debajo de las barras."]],
  };
  const [titulo, parrafos] = textos[motivo] ?? textos.ocupada;
  alSalir?.(); alSalir = null;
  pintar("ficha", cabecera(),
    h("main", {}, h("h1", {}, titulo), parrafos.map((t) => h("p", {}, t)),
      motivo !== "no-compatible" && boton("Volver a intentarlo", () => mostrar(), { clase: "linea" })),
    barra(boton("Escribir código", () => ir({ v: "codigo" }, { sustituir: true }), { clase: "principal", ic: "teclado" }), botonFoto()));
}

// ---------- Escribir código ----------

function verTeclado() {
  const error = h("p", { class: "error", id: "error-codigo", role: "alert" });
  const entrada = h("input", {
    id: "codigo", inputmode: "numeric", autocomplete: "off", maxlength: "20", "aria-describedby": "error-codigo", enterkeyhint: "search",
    oninput: () => { error.textContent = ""; entrada.removeAttribute("aria-invalid"); },
  });
  const enviar = (e) => {
    e.preventDefault();
    const r = leerCodigo(entrada.value);
    if (r.codigo) return ir({ c: r.codigo }, { sustituir: true });
    error.textContent = r.error;
    entrada.setAttribute("aria-invalid", "true");
    entrada.focus();
  };
  pintar("ficha", cabecera(),
    h("main", {},
      h("h1", {}, "Escribe el código"),
      h("form", { onsubmit: enviar, novalidate: true },
        h("label", { for: "codigo" }, "Los números que hay debajo de las barras"),
        entrada, error,
        boton("Ver empresa", null, { clase: "principal", tipo: "submit" })),
      config.mostrarEjemplos && h("section", { class: "pruebas" },
        h("h2", {}, "Códigos de ejemplo"),
        h("ul", { class: "lista" }, Object.entries(PRODUCTOS_EJEMPLO).map(([codigo, p]) =>
          h("li", {}, h("button", { type: "button", onclick: () => ir({ c: codigo }, { sustituir: true }) },
            h("strong", {}, p.titulo), h("span", {}, codigo))))))));
  entrada.focus();
}

// ---------- Buscador ----------

let ultimaBusqueda = "";
function verBuscador() {
  const resultados = h("div", { "aria-live": "polite" });
  const entrada = h("input", {
    id: "marca", type: "search", autocomplete: "off", autocapitalize: "words", spellcheck: "false", enterkeyhint: "search",
    oninput: () => { ultimaBusqueda = entrada.value; actualizar(); },
  });
  const lista = (items) => h("ul", { class: "lista" }, items.map(({ fila }) =>
    h("li", {}, h("button", { type: "button", onclick: () => ir({ m: clave(fila.marca) }) },
      h("strong", {}, nombreVisible(fila.marca)),
      h("span", {}, dato(fila, "grupo").valor || ESTADOS[dato(fila, "grupo").estado]),
      esEjemplo(fila.marca) && h("em", { class: "etiqueta" }, "Ejemplo")))));
  const actualizar = () => {
    const texto = entrada.value.trim();
    if (!tablaDisponible && !filas.length) {
      return resultados.replaceChildren(h("h2", {}, "No se ha podido cargar la lista de marcas"),
        h("p", {}, "Comprueba tu conexión."), boton("Reintentar", async () => { await cargarTabla(); actualizar(); }, { clase: "linea" }));
    }
    if (!clave(texto)) {
      const primeras = [...filas].sort((a, b) => a.marca.localeCompare(b.marca, "es")).slice(0, 8).map((fila) => ({ fila }));
      return resultados.replaceChildren(...(primeras.length
        ? [h("h2", {}, filas.length > 8 ? "Algunas marcas" : "Marcas disponibles"), lista(primeras)]
        : [h("p", {}, "Todavía no hay marcas en la lista.")]));
    }
    const hallados = buscarMarcas(texto, filas);
    if (!hallados.length) {
      return resultados.replaceChildren(
        h("h2", {}, `Todavía no tenemos «${texto}»`),
        h("p", {}, "Prueba con otra parte del nombre o pídenos que la investiguemos."),
        boton("Solicitar esta marca", () => ir({ v: "mensaje", tipo: "marca", marca: texto }), { clase: "linea" }));
    }
    const parecidos = hallados.every((x) => x.aproximado);
    resultados.replaceChildren(...[
      parecidos && h("h2", {}, "¿Quizá buscas…?"), lista(hallados),
      parecidos && boton(`No es ninguna: solicitar «${texto}»`, () => ir({ v: "mensaje", tipo: "marca", marca: texto }), { clase: "linea" }),
    ].filter(Boolean));
  };
  pintar("ficha buscador", cabecera(),
    h("main", {}, h("h1", {}, "Buscar marca"),
      h("form", { role: "search", onsubmit: (e) => { e.preventDefault(); entrada.blur(); } },
        h("label", { for: "marca" }, "Nombre de la marca"), entrada),
      avisoSinRed("Buscas en la última lista guardada."), resultados));
  entrada.value = ultimaBusqueda;
  const mio = turno;
  tablaLista.then(() => { if (mio === turno) actualizar(); });
  entrada.focus();
}

// ---------- Producto ----------

async function consultarProducto(codigo) {
  if (config.mostrarEjemplos && PRODUCTOS_EJEMPLO[codigo]) {
    const p = PRODUCTOS_EJEMPLO[codigo];
    return p.inexistente ? { tipo: "no-existe", ejemplo: true } : { tipo: "encontrado", ejemplo: true, producto: p.producto, marcas: p.marcas };
  }
  if (memoria.has(codigo)) return memoria.get(codigo);
  if (!navigator.onLine) return { tipo: "sin-red" };
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), 10000);
  try {
    const campos = "code,product_name,product_name_es,brands,last_modified_t";
    const r = await fetch(`${URL_OFF}/api/v3/product/${codigo}?fields=${campos}`, { signal: corte.signal });
    const resultado = leerRespuestaOFF(r.status, await r.json().catch(() => null));
    if (resultado.tipo === "encontrado") memoria.set(codigo, resultado);
    return resultado;
  } catch {
    return { tipo: navigator.onLine ? "fallo" : "sin-red" };
  } finally { clearTimeout(reloj); }
}

async function verProducto(texto) {
  const mio = turno;
  const { codigo } = leerCodigo(texto);
  if (!codigo) return ir({ v: "codigo" }, { sustituir: true });
  pintar("ficha", cabecera(), h("main", {}, h("h1", { class: "cargando" }, "Buscando el producto…"), h("p", {}, `Código ${codigo}`)), barraHabitual());
  const [r] = await Promise.all([consultarProducto(codigo), tablaLista]);
  if (mio !== turno) return;

  if (r.tipo === "encontrado") {
    const cruce = cruzarMarcas(r.marcas, filas);
    const principal = cruce.find((x) => x.fila);
    const origen = { codigo, ...r };
    if (principal) return pintarFicha(principal.fila, origen, cruce.filter((x) => x !== principal));
    if (r.marcas.length) return pintarDesconocida(r.marcas, origen);
    return pantalla("Este producto no tiene marca anotada",
      [r.producto && `Producto: ${r.producto}.`, "Open Food Facts lo conoce, pero no indica la marca. Mírala en el envase y búscala por nombre."],
      boton("Buscar marca", () => ir({ v: "buscar" }), { clase: "linea" }), fuenteProducto(origen));
  }
  const reintentar = boton("Reintentar", () => mostrar(), { clase: "linea" });
  if (r.tipo === "no-existe") {
    return pantalla("No encontramos este código",
      [`El código ${codigo} no está en Open Food Facts, la base de datos de productos que usamos.`, "Mira la marca en el envase y búscala por nombre."],
      boton("Buscar marca", () => ir({ v: "buscar" }), { clase: "linea" }),
      r.ejemplo && h("p", { class: "nota" }, "Código de EJEMPLO: simula un producto que no existe."));
  }
  if (r.tipo === "sin-red") {
    const alVolver = () => { if (mio === turno) mostrar(); };
    addEventListener("online", alVolver, { once: true });
    alSalir = () => removeEventListener("online", alVolver);
    return pantalla("Sin conexión", [`No podemos consultar el código ${codigo}. Si dejas esta pantalla abierta, lo buscaremos en cuanto vuelva la conexión.`, "Mientras tanto puedes buscar la marca por su nombre."],
      boton("Buscar marca", () => ir({ v: "buscar" }), { clase: "linea" }), reintentar);
  }
  if (r.tipo === "saturado") return pantalla("Demasiadas consultas seguidas", ["Open Food Facts pide esperar un poco. Prueba otra vez dentro de un minuto."], reintentar);
  return pantalla("No hemos podido consultar el producto", ["Open Food Facts no responde ahora mismo. Vuelve a intentarlo o busca la marca por su nombre."], reintentar,
    boton("Buscar marca", () => ir({ v: "buscar" }), { clase: "linea" }));
}
const pantalla = (titulo, parrafos, ...resto) =>
  pintar("ficha", cabecera(), h("main", {}, h("h1", {}, titulo), parrafos.filter(Boolean).map((t) => h("p", {}, t)), ...resto), barraHabitual());

function fuenteProducto(origen) {
  if (origen.ejemplo) {
    return h("section", { class: "fuente" }, h("h2", {}, "Producto"), h("p", {}, origen.producto), h("p", { class: "nota" }, "Producto de EJEMPLO. No existe y no procede de Open Food Facts."));
  }
  return h("section", { class: "fuente" },
    h("h2", {}, "Producto"),
    h("p", {}, origen.producto || "Sin nombre anotado", origen.marcas.length ? `. Marca: ${origen.marcas.join(", ")}` : ""),
    h("p", { class: "nota" }, "Fuente: ", enlace("Open Food Facts", `${URL_OFF}/product/${origen.codigo}`),
      ` (licencia ODbL). Consultado el ${fechaLarga(hoyISO())}.`, origen.editado && ` Editado allí el ${fechaLarga(origen.editado)}.`));
}

// ---------- Ficha de marca ----------

async function verMarca(k) {
  const mio = turno;
  await tablaLista;
  if (mio !== turno) return;
  const fila = filas.find((f) => clave(f.marca) === clave(k));
  if (fila) return pintarFicha(fila);
  pantalla("Esta marca no está en la lista", ["Puede que haya cambiado de nombre."], boton("Buscar marca", () => ir({ v: "buscar" }), { clase: "linea" }));
}

const linea = (texto, clase = "") => h("span", { class: `eslabon ${clase}` }, icono("flecha"), h("span", {}, texto));
const talla = (t) => (t.length > 34 ? "largo" : t.length > 20 ? "medio" : "");

function pintarFicha(fila, origen = null, otras = []) {
  const marca = nombreVisible(fila.marca);
  const grupo = dato(fila, "grupo"), sede = dato(fila, "sede"), fabricante = dato(fila, "fabricante");
  const textoGrupo = grupo.valor || { no_publica: "La empresa no publica a qué grupo pertenece", no_encontrado: "No hemos encontrado a qué grupo pertenece" }[grupo.estado];
  const textoSede = sede.valor ? `Sede en ${sede.valor}`
    : !grupo.valor ? "" : sede.estado === "no_publica" ? "No publica dónde está su sede" : "No hemos encontrado su sede";

  const filaDato = (nombre, d, nota) => h("div", {},
    h("dt", {}, nombre),
    h("dd", {},
      d.valor && h("strong", {}, d.valor),
      h("span", { class: `estado ${d.estado}` }, ESTADOS[d.estado]),
      nota && d.valor && h("span", { class: "nota" }, nota),
      h("span", { class: "nota" }, d.fuente ? ["Fuente: ", enlace(new URL(d.fuente).hostname.replace(/^www\./, ""), d.fuente), ". "] : "Sin fuente. ",
        d.fecha ? `Comprobado el ${fechaLarga(d.fecha)}.` : "Sin fecha de comprobación.")));

  pintar("ficha resultado", cabecera(),
    h("main", {},
      esEjemplo(fila.marca) && h("p", { class: "ejemplo" }, h("strong", {}, "EJEMPLO."), " Marca y empresa inventadas para probar la web."),
      h("h1", { class: "respuesta" },
        h("span", { class: "marca" }, marca), " ",
        linea(textoGrupo, `grupo ${grupo.valor ? talla(textoGrupo) : "vacio"}`), " ",
        textoSede && linea(textoSede, "sede")),
      h("dl", { class: "datos" },
        filaDato("Grupo", grupo),
        filaDato("País de la sede", sede),
        filaDato("Fabricante", fabricante, origen ? "Dato general de la marca. Puede variar según el producto: compruébalo en el envase." : "Puede variar según el producto.")),
      origen && fuenteProducto(origen),
      otras.length > 0 && h("section", { class: "fuente" }, h("h2", {}, "El producto indica más marcas"),
        h("ul", { class: "lista" }, otras.map(({ nombre, fila: f }) => h("li", {}, f
          ? h("button", { type: "button", onclick: () => ir({ m: clave(f.marca) }) }, h("strong", {}, nombre), h("span", {}, "Ver ficha"))
          : h("p", {}, h("strong", {}, nombre), h("span", {}, "Aún no está en la lista")))))),
      boton("Avisar de un error", () => ir({ v: "mensaje", tipo: "error", marca, ...(origen && { codigo: origen.codigo }) }), { clase: "linea" })),
    barraHabitual(origen ? "Escanear otro" : "Escanear"));
}

function pintarDesconocida(marcas, origen) {
  const parecidas = [...new Map(marcas.flatMap((m) => buscarMarcas(m, filas, 3)).map((x) => [x.fila.marca, x])).values()].slice(0, 3);
  pintar("ficha resultado", cabecera(),
    h("main", {},
      h("h1", { class: "respuesta" }, h("span", { class: "marca" }, marcas[0]), " ", linea("Todavía no tenemos esta marca", "grupo vacio")),
      h("p", {}, "No sabemos qué empresa está detrás. Si la solicitas, la investigaremos."),
      boton("Solicitar esta marca", () => ir({ v: "mensaje", tipo: "marca", marca: marcas[0], codigo: origen.codigo }), { clase: "linea" }),
      parecidas.length > 0 && h("section", {}, h("h2", {}, "Marcas de nombre parecido"),
        h("p", { class: "nota" }, "Pueden no tener relación con este producto."),
        h("ul", { class: "lista" }, parecidas.map(({ fila }) => h("li", {}, h("button", { type: "button", onclick: () => ir({ m: clave(fila.marca) }) }, h("strong", {}, nombreVisible(fila.marca))))))),
      fuenteProducto(origen)),
    barraHabitual());
}

// ---------- Avisos y solicitudes ----------

function verMensaje() {
  const esError = actual.tipo === "error";
  const marca = (actual.marca ?? "").slice(0, 80), codigo = leerCodigo(actual.codigo).codigo;
  const asunto = esError ? `Error en la ficha de ${marca}` : `Solicitud de marca: ${marca}`;
  const detalle = h("textarea", { id: "detalle", rows: "4", maxlength: "1000" });
  const texto = () => [
    asunto, codigo && `Código de barras: ${codigo}`,
    `Fecha: ${fechaLarga(hoyISO())}`,
    detalle.value.trim() && `\n${detalle.value.trim()}`,
  ].filter(Boolean).join("\n");
  const aviso = h("p", { class: "nota", role: "status" });
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto()); aviso.textContent = "Texto copiado."; }
    catch {
      const copia = h("textarea", { readonly: true, rows: "6", "aria-label": "Texto para copiar" });
      copia.value = texto();
      aviso.replaceChildren("Mantén pulsado el texto para copiarlo:", copia);
      copia.select();
    }
  };
  pintar("ficha", cabecera(),
    h("main", {},
      h("h1", {}, esError ? "Avisar de un error" : "Solicitar una marca"),
      h("p", { class: "resumen" }, "Marca: ", h("strong", {}, marca), codigo && h("span", {}, `Código: ${codigo}`)),
      h("form", { onsubmit: (e) => e.preventDefault() },
        h("label", { for: "detalle" }, esError ? "¿Qué dato está mal? Si tienes un enlace que lo demuestre, pégalo aquí." : "¿Quieres añadir algo? (opcional)"),
        detalle),
      config.correo
        ? [boton("Abrir el correo con el mensaje", () => {
            location.href = `mailto:${config.correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(texto())}`;
            aviso.textContent = "Revisa el mensaje y pulsa enviar en tu correo.";
          }, { clase: "principal" }),
          boton("Copiar el texto", copiar, { clase: "linea" }),
          h("p", { class: "nota" }, `Si no se abre tu correo, copia el texto y envíalo a ${config.correo}.`)]
        : [boton("Copiar el texto", copiar, { clase: "principal" }),
          h("p", { class: "nota" }, "Esta web aún no tiene un correo de contacto. Quien la administra puede añadirlo en config.js.")],
      aviso));
}

// ---------- Información ----------

function verInfo() {
  pintar("ficha", cabecera(),
    h("main", {},
      h("h1", {}, "De dónde salen los datos"),
      h("h2", {}, "Los productos"),
      h("p", {}, "El nombre y la marca de cada producto vienen de ", enlace("Open Food Facts", "https://es.openfoodfacts.org"),
        ", una base de datos abierta y colaborativa, disponible bajo la ", enlace("licencia ODbL", "https://opendatacommons.org/licenses/odbl/1-0/"), ". Puede contener errores."),
      h("h2", {}, "Las empresas"),
      h("p", {}, "La relación entre marca, grupo, sede y fabricante es una lista propia, revisada a mano. Cada dato lleva su fuente, la fecha en que se comprobó y uno de estos estados:"),
      h("ul", { class: "leyenda" },
        h("li", {}, h("span", { class: "estado confirmado" }, ESTADOS.confirmado), "Hay una fuente que lo respalda."),
        h("li", {}, h("span", { class: "estado no_publica" }, ESTADOS.no_publica), "Lo hemos buscado y la empresa no lo hace público."),
        h("li", {}, h("span", { class: "estado no_encontrado" }, ESTADOS.no_encontrado), "No tenemos una fuente fiable.")),
      h("h2", {}, "El código de barras y el país"),
      h("p", {}, "Los primeros números del código no indican dónde se ha fabricado un producto. Por eso esta web nunca deduce de ellos el país."),
      h("h2", {}, "Tu privacidad"),
      h("p", {}, "No hay cuentas ni publicidad. La imagen de la cámara se analiza en tu móvil y no se envía. Al buscar un producto, su código se consulta en Open Food Facts.")),
    barraHabitual("Escanear"));
}

// ---------- Arranque ----------

async function cargarTabla() {
  try {
    const r = await fetch("marcas.csv", { cache: "no-cache" });
    if (!r.ok) throw new Error();
    const { filas: leidas, error } = leerCSV(decodificar(await r.arrayBuffer()));
    if (error) throw new Error(error);
    filas = leidas.filter((f) => clave(f.marca) && (config.mostrarEjemplos || !esEjemplo(f.marca)));
    tablaDisponible = true;
  } catch (e) {
    tablaDisponible = false;
    console.error("No se ha podido leer marcas.csv.", e.message);
  }
}
const tablaLista = cargarTabla();

for (const tipo of ["online", "offline"]) {
  addEventListener(tipo, () => {
    anuncio.textContent = tipo === "online" ? "Vuelves a tener conexión." : "Sin conexión.";
    if (!actual.v && !actual.c && !actual.m) verInicio();
  });
}
actual = Object.fromEntries(new URLSearchParams(location.search));
ir(actual, { sustituir: true });
precargarLector();
try { navigator.serviceWorker?.register("sw.js").catch(() => {}); } catch { /* opcional */ }
