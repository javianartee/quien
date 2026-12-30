import config from "./config.js";
import { PRODUCTOS_EJEMPLO } from "./ejemplos.js";
import {
  BASES, ESTADOS, buscarMarcas, clave, cruzarMarcas, dato, decodificar, esEjemplo, fechaLarga, hoyISO,
  enlaceWikipedia, leerCodigo, leerCSV, leerRespuestaOFF, nombreVisible,
  buscarSupermercados, leerSupermercados, paisesDe, separarLista,
  nacionalidad, nacimiento, textoNacimiento, fraseDirectivo, lugarSede,
  esRopa, conFuentePropia, normalizar, ordenCompradores, empresaDeLaTabla,
} from "./nucleo.js";
import { abrirCamara, leerFoto, precargarLector } from "./camara.js";
import { crearRopa } from "./ropa.js";
import { crearCompra } from "./compra.js";
import { mascota } from "./mascota.js";
import { crearFaltan } from "./faltan.js";
import { enSuper, esAntiguo, leerOrigenes, procedencia, productoDe, tipoProducto } from "./origenes.js";
import { GUIAS, destinoFotos, nombreFuente, tipoDe } from "./etiqueta.js";
import { paginaWikidata, preguntarGrupo } from "./abierta.js";

const app = document.getElementById("app");
const anuncio = document.getElementById("anuncio");
const esIPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

let filas = [];
let supers = [];
let origenes = [];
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
  tienda: "M5 11v9h14v-9M5 4h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM10 20v-5h4v5",
  carro: "M3 4h3l2.5 11h9L20 8H7M10 19.5h.01M16 19.5h.01",
  camiseta: "M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0Z",
  etiqueta: "M4 4h8l8 8-8 8-8-8ZM8.5 8.5h.01",
  pegar: "M9 3h6v4H9zM9 5H6v15h12V5h-3M9 12h6M9 16h4",
  mas: "M12 5v14M5 12h14",
  quitar: "M6 6l12 12M18 6 6 18",
  lista: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  fuera: "M9 5H5v14h14v-4M13 5h6v6M19 5l-9 9",
  bien: "M5 12.5 10 17.5 19.5 7",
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
    document.title = titulo.textContent === config.nombre ? `${config.nombre}: ${config.lema[0].toLowerCase()}${config.lema.slice(1)}` : `${titulo.textContent} – ${config.nombre}`;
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
  if (actual.s) return verSupermercado(actual.s);
  if (actual.w) return verAbierta(actual.w, actual.q);
  // La ropa y «Mejor súper» se encienden y se apagan en config.js.
  const deRopa = config.ropa ? { moda: verModa, etiqueta: ropa.verEtiqueta, pegar: ropa.verPegar, prenda: () => ropa.verPrenda(actual), fibras: ropa.verFibras, fibra: () => ropa.verFibra(actual) } : {};
  ({ escanear: verEscaner, buscar: verBuscador, codigo: verTeclado, info: verInfo, supermercados: verSupermercados, mensaje: verMensaje, ...deRopa, faltan: () => faltan.verFaltan(actual),
    compra: compra.verLista, mejor: config.mejorSuper ? compra.verMejor : () => compra.verComparar({}), comparar: () => compra.verComparar(actual), apuntar: () => compra.verApuntar(actual), gracias: () => compra.verGracias(actual) }[actual.v] ?? verInicio)();
}

// ---------- Inicio ----------

// Dos puertas: el súper y la ropa. Se abre por la última que usaste en este móvil.
const PUERTAS = { super: ["Súper", "carro"], ropa: ["Ropa", "camiseta"] };
function puertaActual() {
  if (!config.ropa) return "super";
  if (Object.hasOwn(PUERTAS, actual.z ?? "")) return actual.z;
  try { return localStorage.getItem("puerta") === "ropa" ? "ropa" : "super"; } catch { return "super"; }
}
function verInicio() {
  const puerta = puertaActual(), deRopa = puerta === "ropa";
  const cambiar = (z) => {
    try { localStorage.setItem("puerta", z); } catch { /* solo se pierde la costumbre */ }
    ir({ z }, { sustituir: true });
    app.querySelector("[aria-current]")?.focus({ preventScroll: true });
  };
  const deInfo = h("button", { class: "texto", type: "button", onclick: () => ir({ v: "info" }) }, deRopa ? "De dónde salen los datos" : "Cómo lo sabemos");
  pintar(`inicio ${puerta}`,
    deRopa && h("div", { class: "tela", "aria-hidden": "true" }),
    deRopa ? h("main", {}, h("h1", {}, "¿De qué está hecha?"), h("p", {}, "Copia la etiqueta de una prenda o busca su marca."))
      // Un nombre corto se escribe enorme; uno largo, a tamaño normal.
      : h("main", {}, h("h1", { class: config.nombre.length < 6 && "letrero" }, config.nombre),
        h("div", { class: "bienvenida" }, h("p", {}, "Mira de dónde viene lo que compras y de qué empresa es."), mascota("busca", { sobreOscuro: true })),
        avisoSinRed("Puedes buscar marcas. Para escanear productos hace falta conexión.")),
    h("nav", { class: "acciones", "aria-label": "Empezar" },
      config.ropa && h("div", { class: "puertas" }, Object.entries(PUERTAS).map(([z, [texto, ic]]) =>
        h("button", { type: "button", "aria-current": z === puerta && "page", onclick: () => cambiar(z) }, icono(ic), h("span", {}, texto)))),
      ...(deRopa ? [
        boton("Escribir la etiqueta", ropa.empezar, { clase: "principal enorme", ic: "etiqueta" }),
        h("div", { class: "pareja" },
          boton("Marcas y tiendas", () => ir({ v: "moda" }), { clase: "claro", ic: "tienda" }),
          boton("Pegar un anuncio", () => ir({ v: "pegar" }), { clase: "claro", ic: "pegar" })),
        boton("Ver las fibras", () => ir({ v: "fibras" }), { clase: "claro bajo", ic: "camiseta" }),
      ] : [
        boton("Escanear producto", () => ir({ v: "escanear" }), { clase: "principal enorme", ic: "barras" }),
        h("div", { class: "pareja" },
          boton("Lista de la compra", () => ir({ v: "compra" }), { clase: "claro", ic: "lista" }),
          boton("Buscar marca", () => ir({ v: "buscar" }), { clase: "claro", ic: "lupa" })),
        h("div", { class: "pareja baja" },
          boton("Supermercados", () => ir({ v: "supermercados" }), { clase: "claro", ic: "tienda" }),
          boton("Escribir código", () => ir({ v: "codigo" }), { clase: "claro", ic: "teclado" })),
      ]), h("div", { class: "enlaces" }, !deRopa && h("button", { class: "texto", type: "button", onclick: () => ir({ v: "faltan" }) }, destinoFotos(config) ? "Ayudar con fotos" : "Qué falta por saber"), deInfo)));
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
    h("main", {}, h("h1", { class: "oculto" }, "Escanear"), video, h("div", { class: "marco", "aria-hidden": "true" }, mascota("busca", { sobreOscuro: true })), pista),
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
      pintar("ficha", cabecera(), buscando("Leyendo la foto…"));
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
        boton("Ver producto", null, { clase: "principal", tipo: "submit" })),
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
      (esEjemplo(fila.marca) || esRopa(fila)) && h("em", { class: "etiqueta" }, esRopa(fila) ? "Ropa" : "Ejemplo")))));
  const actualizar = () => {
    const texto = entrada.value.trim();
    if (!tablaDisponible && !filas.length) {
      return resultados.replaceChildren(h("h2", {}, "No se ha podido cargar la lista de marcas"),
        h("p", {}, "Comprueba tu conexión."), boton("Reintentar", async () => { await cargarTabla(); actualizar(); }, { clase: "linea" }));
    }
    if (!clave(texto)) {
      const primeras = filas.filter((f) => !esRopa(f)).sort((a, b) => a.marca.localeCompare(b.marca, "es")).slice(0, 8).map((fila) => ({ fila }));
      return resultados.replaceChildren(...(primeras.length
        ? [h("h2", {}, filas.length > 8 ? "Algunas marcas" : "Marcas disponibles"), lista(primeras)]
        : [h("p", {}, "Todavía no hay marcas en la lista.")]));
    }
    const hallados = buscarMarcas(texto, filas);
    const tiendas = buscarSupermercados(texto, supers);
    const bloque = tiendas.length > 0 && h("section", {}, h("h2", {}, tiendas.length > 1 ? "Supermercados" : "Supermercado"), listaSupers(tiendas));
    if (!hallados.length && bloque) return resultados.replaceChildren(bloque);
    if (!hallados.length) {
      return resultados.replaceChildren(
        h("h2", {}, `Todavía no tenemos «${texto}»`),
        h("p", {}, "Podemos mirar de qué grupo es en Wikidata, una base de datos abierta."),
        boton("Mirar de qué grupo es", () => ir({ w: texto }), { clase: "principal", ic: "lupa" }),
        boton("Solicitar esta marca", () => ir({ v: "mensaje", tipo: "marca", marca: texto }), { clase: "linea" }));
    }
    const parecidos = hallados.every((x) => x.aproximado);
    resultados.replaceChildren(...[
      bloque, parecidos ? h("h2", {}, "¿Quizá buscas…?") : bloque && h("h2", {}, "Marcas"), lista(hallados),
      parecidos && boton(`No es ninguna: mirar de qué grupo es «${texto}»`, () => ir({ w: texto }), { clase: "linea" }),
    ].filter(Boolean));
  };
  pintar("ficha buscador", cabecera(),
    h("main", {}, h("h1", {}, "Buscar marca"),
      h("form", { role: "search", onsubmit: (e) => { e.preventDefault(); entrada.blur(); } },
        h("label", { for: "marca" }, "Nombre de la marca o del supermercado"), entrada),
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
  try {
    let base = "food", resultado = await pedir(base, codigo);
    // Champús, cremas o limpieza: la propia base dice en cuál de sus hermanas está.
    if (resultado.tipo === "otra-base" && resultado.base !== base) resultado = await pedir(base = resultado.base, codigo);
    if (resultado.tipo === "otra-base") resultado = { tipo: "fallo" };
    if (resultado.tipo === "encontrado") memoria.set(codigo, resultado = { ...resultado, base });
    return resultado;
  } catch {
    return { tipo: navigator.onLine ? "fallo" : "sin-red" };
  }
}
const CAMPOS = "code,product_name,product_name_es,brands,origins,origins_tags,origin,origin_es,producer,producer_es,labels_tags,categories_tags,manufacturing_places,emb_codes,selected_images,image_front_small_url,ingredients_text,ingredients_text_es,last_modified_t";
async function pedir(base, codigo) {
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), 10000);
  try {
    const r = await fetch(`${BASES[base].url}/api/v3/product/${codigo}?fields=${CAMPOS}`, { signal: corte.signal });
    return leerRespuestaOFF(r.status, await r.json().catch(() => null));
  } finally { clearTimeout(reloj); }
}
const baseDe = (origen) => BASES[origen.base] ?? BASES.food;
const paginaDe = (origen) => enlace(baseDe(origen).nombre, `${baseDe(origen).url}/product/${origen.codigo}`);

async function verProducto(texto) {
  const mio = turno;
  const { codigo } = leerCodigo(texto);
  if (!codigo) return ir({ v: "codigo" }, { sustituir: true });
  pintar("ficha", cabecera(), buscando("Buscando el producto…", `Código ${codigo}`), barraHabitual());
  const [r] = await Promise.all([consultarProducto(codigo), tablaLista]);
  if (mio !== turno) return;

  if (r.tipo === "encontrado") {
    const cruce = cruzarMarcas(r.marcas, filas, supers, r.base);
    const principal = cruce.filter((x) => x.fila).sort((a, b) => a.orden - b.orden)[0];
    const origen = { codigo, ...r };
    if (principal) return pintarFicha(principal.fila, { ...origen, empresa: principal.empresa }, cruce.filter((x) => x !== principal && x.fila?.marca !== principal.fila.marca));
    if (r.marcas.length) return pintarDesconocida(r.marcas, origen);
    return pantalla("Este producto no tiene marca anotada",
      [`${baseDe(r).nombre} lo conoce, pero no indica la marca. Mírala en el envase y búscala por nombre.`],
      escaneado(origen), hojaOrigen(origen), boton("Buscar marca", () => ir({ v: "buscar" }), { clase: "linea" }), fuenteProducto(origen));
  }
  const reintentar = boton("Reintentar", () => mostrar(), { clase: "linea" });
  if (r.tipo === "no-existe") {
    // Aunque no esté en las bases abiertas, puede que tengamos su ficha o que lo hayas apuntado tú.
    const ficha = origenes.find((f) => f.codigo === codigo && f.origen), mio2 = compra.apuntado(codigo);
    if (!r.ejemplo && !ficha && !mio2) faltan.anotar(codigo, "", "fuera");
    if (ficha || mio2) {
      const origen = { codigo, producto: ficha?.articulo || mio2.articulo, marcas: [], base: "food" };
      return pantalla("No sabemos la marca", ["Este código no está en Open Food Facts, pero sí conocemos su origen."], escaneado(origen), hojaOrigen(origen),
        boton("Buscar marca", () => ir({ v: "buscar" }), { clase: "linea" }));
    }
    return pantalla(conMascota("No encontramos este código", "duda"),
      [`El código ${codigo} no está en Open Food Facts ni en sus bases de cosmética e higiene, que son las que usamos.`, "Mira la marca en el envase y búscala por nombre."],
      boton("Buscar marca", () => ir({ v: "buscar" }), { clase: "linea" }),
      !r.ejemplo && boton(destinoFotos(config) ? "Enviar una foto del origen" : "Apuntar su origen", () => ir({ v: "apuntar", b: codigo }), { clase: "linea", ic: destinoFotos(config) ? "foto" : "etiqueta" }),
      r.ejemplo && h("p", { class: "nota" }, "Código de EJEMPLO: simula un producto que no existe."));
  }
  if (r.tipo === "sin-red") {
    const alVolver = () => { if (mio === turno) mostrar(); };
    addEventListener("online", alVolver, { once: true });
    alSalir = () => removeEventListener("online", alVolver);
    return pantalla(conMascota("Sin conexión", "duda"), [`No podemos consultar el código ${codigo}. Si dejas esta pantalla abierta, lo buscaremos en cuanto vuelva la conexión.`, "Mientras tanto puedes buscar la marca por su nombre."],
      boton("Buscar marca", () => ir({ v: "buscar" }), { clase: "linea" }), reintentar);
  }
  if (r.tipo === "saturado") return pantalla("Demasiadas consultas seguidas", ["Open Food Facts pide esperar un poco. Prueba otra vez dentro de un minuto."], reintentar);
  return pantalla(conMascota("No hemos podido consultar el producto", "duda"), ["Open Food Facts no responde ahora mismo. Vuelve a intentarlo o busca la marca por su nombre."], reintentar,
    boton("Buscar marca", () => ir({ v: "buscar" }), { clase: "linea" }));
}
// Mientras se busca: la mascota mira con la lupa.
const buscando = (titulo, detalle) => h("main", { class: "buscando" }, mascota("busca"), h("h1", {}, titulo), detalle && h("p", {}, detalle));
const conMascota = (titulo, postura) => h("div", { class: "titular" }, h("h1", {}, titulo), mascota(postura));
const pantalla = (titulo, parrafos, ...resto) =>
  pintar("ficha", cabecera(), h("main", {}, typeof titulo === "string" ? h("h1", {}, titulo) : titulo, parrafos.filter(Boolean).map((t) => h("p", {}, t)), ...resto), barraHabitual());

function fuenteProducto(origen) {
  if (origen.ejemplo) {
    return h("section", { class: "fuente" }, h("h2", {}, "Producto"), h("p", {}, origen.producto), h("p", { class: "nota" }, "Producto de EJEMPLO. No existe y no procede de Open Food Facts."));
  }
  return h("section", { class: "fuente" },
    h("h2", {}, "Producto"),
    h("p", {}, origen.producto || "Sin nombre anotado", origen.marcas.length ? `. Marca: ${origen.marcas.join(", ")}` : ""),
    h("p", { class: "nota" }, "Fuente: ", paginaDe(origen),
      ` (licencia ODbL). Consultado el ${fechaLarga(hoyISO())}.`, origen.editado && ` Editado allí el ${fechaLarga(origen.editado)}.`,
      origen.foto && [` Foto: colaboradores de ${baseDe(origen).nombre}, `, enlace("CC BY-SA", "https://creativecommons.org/licenses/by-sa/3.0/deed.es"), "."]));
}

// Ingredientes anotados por usuarios. Si no están, se dice: nunca se suponen.
function ingredientes(origen) {
  if (origen.ejemplo) return null;
  const aviso = h("p", { class: "nota" }, "Sin verificar: los han anotado usuarios de ", paginaDe(origen), ". Si tienes alergia o intolerancia, fíate solo del envase.");
  if (origen.ingredientes) {
    return h("details", { class: "plegable" }, h("summary", {}, "Ingredientes"), h("p", { class: "ingredientes" }, origen.ingredientes), aviso);
  }
  if (origen.fotoIngredientes) {
    return h("details", { class: "plegable" }, h("summary", {}, "Foto de los ingredientes"),
      h("img", { src: origen.fotoIngredientes, alt: "Foto de la lista de ingredientes del envase", loading: "lazy", class: "ancha" }), aviso);
  }
  return h("section", { class: "fuente" }, h("h2", {}, "Ingredientes"),
    h("p", { class: "estado no_encontrado" }, ESTADOS.no_encontrado), h("p", { class: "nota" }, "Nadie los ha anotado todavía. Míralos en el envase."));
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

const notaFuente = (d) => h("span", { class: "nota" },
  d.fuente && ["Fuente: ", enlace(nombreFuente(d.fuente), d.fuente), ". "],
  d.fecha ? `Comprobado el ${fechaLarga(d.fecha)}.` : "Sin fecha de comprobación.");

// Dónde se fabrica: primero lo que se sabe de este producto; si no, lo que dice la tabla.
function filaFabricacion(origen, general, pista = "Mira en el envase «Fabricado en» o el óvalo con las letras del país.") {
  // Arriba ya se dice en grande: aquí solo sale si añade algo.
  const yaDicho = origen ? origen.fabricado && !origen.plantas?.length && !general?.valor && !compra.apuntado(origen.codigo) && clave(paisesDe(origen.fabricado).join("")) === clave(origen.fabricado) : general?.valor;
  if (yaDicho || (origen?.procede?.hechos?.length && !origen.fabricado && !origen.plantas?.length && !general?.valor)) return null;
  const lineas = [];
  const deOFF = () => h("span", { class: "nota" }, "Sin verificar: lo han anotado usuarios de ", paginaDe(origen), ". Compruébalo en el envase.");
  if (origen?.fabricado) {
    const paises = paisesDe(origen.fabricado);
    lineas.push(h("strong", {}, paises.join(", ") || origen.fabricado),
      paises.length > 0 && clave(paises.join("")) !== clave(origen.fabricado) && h("span", { class: "nota" }, `Anotado como: ${origen.fabricado}.`));
  }
  if (origen?.plantas?.length) {
    const paises = [...new Set(origen.plantas.map((p) => p.pais))].join(" y ");
    lineas.push(origen.fabricado ? null : h("strong", {}, paises),
      h("span", { class: "nota" }, `El envase lleva el código sanitario ${origen.plantas.map((p) => p.codigo).join(", ")}. Indica la última planta que elaboró o envasó el producto, registrada en: ${paises}.`));
  }
  if (lineas.length) {
    lineas.push(deOFF());
    if (general?.valor) lineas.push(h("span", {}, `La marca en general: ${general.valor}`), notaFuente(general));
  }
  else if (general?.valor) {
    lineas.push(h("strong", {}, general.valor), h("span", { class: "estado confirmado" }, ESTADOS.confirmado),
      h("span", { class: "nota" }, "Dato general de la marca. Puede variar según el producto."), notaFuente(general));
  } else {
    const estado = general?.estado ?? "no_encontrado";
    lineas.push(h("span", { class: `estado ${estado}` }, ESTADOS[estado]),
      h("span", { class: "nota" }, pista),
      general?.estado === "no_publica" && notaFuente(general));
  }
  return h("div", {}, h("dt", {}, "Dónde se fabrica"), h("dd", {}, lineas.filter(Boolean)));
}

// Foto y nombre de lo escaneado, para comprobar de un vistazo que es ese producto.
function escaneado(origen) {
  const foto = origen.foto && h("img", { src: origen.foto, alt: `Foto de ${origen.producto || "este producto"}`, width: "88", height: "88", onerror: () => foto.remove() });
  return h("div", { class: "escaneado" }, foto || null,
    h("p", {}, h("span", { class: "nota" }, "Producto consultado"), h("strong", {}, origen.producto || `Código ${origen.codigo}`)));
}

function masInformacion(fila, grupo) {
  const url = enlaceWikipedia(fila.wikipedia);
  if (url) {
    let titulo = grupo.valor || nombreVisible(fila.marca);
    try { titulo = decodeURIComponent(new URL(url).pathname.split("/wiki/")[1]).replace(/_/g, " "); } catch { /* se queda el nombre del grupo */ }
    return h("p", { class: "mas" }, enlace(`Leer sobre ${titulo} en Wikipedia`, url));
  }
  if (!grupo.valor || esEjemplo(fila.marca)) return null;
  return h("p", { class: "mas" }, enlace(`Buscar ${grupo.valor} en Wikipedia`, `https://es.wikipedia.org/w/index.php?search=${encodeURIComponent(grupo.valor)}`));
}

// Quién hace este producto según su etiqueta. Suele ser otra empresa distinta de la marca.
const filaProductor = (origen) => origen?.productor && h("div", {}, h("dt", {}, "Quién hace este producto"), h("dd", {},
  h("strong", { class: "largo" }, `«${origen.productor}»`), h("span", { class: "estado sin_verificar" }, "Sin verificar"),
  h("span", { class: "nota" }, "Lo que pone la etiqueta, anotado por usuarios de ", paginaDe(origen), ".")));

const linea = (texto, clase = "") => h("span", { class: `eslabon ${clase}` }, icono("flecha"), h("span", {}, texto));
const talla = (t) => (t.length > 34 ? "largo" : t.length > 20 ? "medio" : "");

// La respuesta: el titular y, debajo, una frase sobre quién dirige la empresa.
const respuesta = (titular, frases = []) => h("div", { class: "respuesta" }, h("h1", {}, titular),
  frases.filter(Boolean).map((f) => h("p", { class: "dirige" }, f.inicio, h("strong", {}, f.nombre), f.resto)));

const conFuente = (nombre, valor, fuente) => h("span", { class: "nota" }, `${nombre}: `,
  h("strong", {}, valor), ". Fuente: ", enlace(new URL(fuente).hostname.replace(/^www\./, ""), fuente), ".");
// Nacionalidad y nacimiento, cada uno con su fuente. Lo que falta se dice.
const lineasPersona = ({ nac, nace }) => {
  const faltan = [!nac?.valor && "nacionalidad", !nace?.cuando && "fecha de nacimiento", !nace?.donde && "lugar de nacimiento"].filter(Boolean).join(", ");
  return [nac?.valor && conFuente("Nacionalidad", nac.valor, nac.fuente), nace?.valor && conFuente("Nacimiento", textoNacimiento(nace), nace.fuente),
    faltan && h("span", { class: "nota" }, `No publicado o no encontrado: ${faltan}.`)];
};
// «Sede en España» y, debajo, la ciudad y su comunidad autónoma.
const lineaSede = (texto, lugar) => linea([texto, lugar && h("span", { class: "lugar" }, lugar)].filter(Boolean), "sede");

const filaDato = (nombre, d, nota, detalle, contenido, persona) => h("div", {},
  h("dt", {}, nombre),
  h("dd", {},
    d.valor && (contenido ?? h("strong", {}, d.valor)),
    d.valor && detalle && h("span", {}, detalle),
    h("span", { class: `estado ${d.estado}` }, ESTADOS[d.estado]),
    nota && d.valor && h("span", { class: "nota" }, nota),
    notaFuente(d),
    d.valor && persona && lineasPersona(persona)));

function pintarFicha(fila, origen = null, otras = []) {
  const marca = nombreVisible(fila.marca);
  const grupo = dato(fila, "grupo"), sede = dato(fila, "sede"), fabricante = dato(fila, "fabricante"), directivo = dato(fila, "directivo"), nac = nacionalidad(fila), nace = nacimiento(fila), lugar = lugarSede(fila);
  // Si solo se conoce a quien manda en España, la frase lo dice.
  const soloEspana = /\bEspaña\b/.test(fila.directivo_cargo) && clave(sede.valor) !== "espana";
  const deRopa = esRopa(fila), dueno = conFuentePropia(fila, "propietario"), compran = conFuentePropia(fila, "compradores");
  const textoGrupo = grupo.valor || { no_publica: "La empresa no publica a qué grupo pertenece", no_encontrado: "No hemos encontrado a qué grupo pertenece" }[grupo.estado];
  const textoSede = sede.valor ? `Sede en ${sede.valor}`
    : !grupo.valor ? "" : sede.estado === "no_publica" ? "No publica dónde está su sede" : "No hemos encontrado su sede";

  pintar("ficha resultado", cabecera(),
    h("main", {},
      origen && escaneado(origen),
      esEjemplo(fila.marca) && h("p", { class: "ejemplo" }, h("strong", {}, "EJEMPLO."), " Marca y empresa inventadas para probar la web."),
      dosRespuestas(hojaOrigen(origen, dato(fila, "fabricado"), esRopa(fila)), respuesta([h("span", { class: "marca" }, marca), " ",
        linea([grupo.valor && clave(grupo.valor) !== clave(marca) && [h("small", {}, "Pertenece a"), " "], textoGrupo].filter(Boolean).flat(), `grupo ${grupo.valor ? talla(textoGrupo) : "vacio"}`), " ",
        textoSede && lineaSede(textoSede, lugar)],
      [fraseDirectivo(directivo.valor, fila.directivo_cargo, nac.valor, soloEspana ? "En España la dirige" : "La dirige", nace)])),
      origen?.empresa && h("p", { class: "nota" }, "Este producto lleva anotado el nombre de la empresa, no el de la marca."),
      h("dl", { class: "datos" },
        deRopa && compran.valor && filaDato("Compradores en España", compran, /mill/i.test(compran.valor)
          ? "Personas que compraron ropa ahí al menos una vez ese año. No son prendas ni dinero." : "Puesto entre las tiendas de ropa con más compradores."),
        filaFabricacion(origen, dato(fila, "fabricado"), deRopa ? "Míralo en la etiqueta cosida de la prenda, donde pone «Made in» o «Fabricado en»." : undefined),
        filaDato("Grupo", grupo),
        dueno.valor && filaDato("De quién es", dueno),
        filaDato("Sede", sede, lugar ? "" : "No hemos encontrado la ciudad.", lugar),
        filaDato("Quién la dirige", directivo, "", fila.directivo_cargo, undefined, { nac, nace }),
        filaProductor(origen),
        !(deRopa && !fabricante.valor) && !(origen?.productor && !fabricante.valor) && filaDato("Fabricante", fabricante, origen ? "Dato general de la marca. Puede variar según el producto: compruébalo en el envase." : "Puede variar según el producto.")),
      origen && ingredientes(origen),
      deRopa && hermanas(fila),
      dondeSeVende(fila),
      masInformacion(fila, grupo),
      origen && fuenteProducto(origen),
      otras.length > 0 && h("section", { class: "fuente" }, h("h2", {}, "El producto indica más marcas"),
        h("ul", { class: "lista" }, otras.map(({ nombre, fila: f, empresa }) => h("li", {}, f && !empresa
          ? h("button", { type: "button", onclick: () => ir({ m: clave(f.marca) }) }, h("strong", {}, nombre), h("span", {}, "Ver ficha"))
          : h("p", {}, h("strong", {}, nombre), h("span", {}, f ? dato(f, "grupo").valor : "Aún no está en la lista")))))),
      boton("Avisar de un error", () => ir({ v: "mensaje", tipo: "error", marca, ...(origen && { codigo: origen.codigo }) }), { clase: "linea" })),
    deRopa && !origen ? barra(boton("Marcas y tiendas", () => ir({ v: "moda" }), { clase: "principal", ic: "tienda" }),
      boton("Etiqueta", ropa.empezar, { clase: "secundario", ic: "etiqueta" })) : barraHabitual(origen ? "Escanear otro" : "Escanear"));
}

// ---------- De dónde viene y de quién es: dos respuestas con el mismo peso ----------

const primeroEmpresa = () => { try { return localStorage.getItem("primero") === "empresa"; } catch { return false; } };
// Cada persona decide qué quiere ver antes, y se recuerda.
function dosRespuestas(origenProducto, empresa) {
  if (!origenProducto) return empresa;
  const caja = h("div", { class: "dos" }), cambiar = h("button", { class: "texto oscuro", type: "button", onclick: () => {
    try { localStorage.setItem("primero", primeroEmpresa() ? "origen" : "empresa"); } catch { /* no se recuerda */ }
    colocar(); scrollTo(0, 0);
  } });
  const colocar = () => {
    caja.replaceChildren(...(primeroEmpresa() ? [empresa, origenProducto] : [origenProducto, empresa]), cambiar);
    cambiar.textContent = primeroEmpresa() ? "Ver primero de dónde viene" : "Ver primero la empresa";
  };
  colocar();
  return caja;
}
// Lo que la cadena dice de todo ese producto en su propia marca: «toda la leche de Dia es de España».
function datoGeneral(origen) {
  const tipo = origen && !origen.ejemplo && (origen.base ?? "food") === "food" ? tipoProducto(origen.categorias) : "";
  if (!tipo) return null;
  const mia = (suya) => origen.marcas.some((m) => { const a = normalizar(m), b = normalizar(suya); return b && (a === b || a.startsWith(`${b} `)); });
  const tienda = supers.find((s) => [s.nombre, ...separarLista(s.datos.marcas)].some(mia)) ?? supers.find((s) => filas.some((f) => mia(f.marca) && delSuper(s, f)));
  return tienda ? enSuper(origenes, tipo, tienda.nombre).find((f) => f.alcance === "marca" && f.origen) ?? null : null;
}
// El mismo producto en otros supermercados, si sabemos algo de al menos dos.
function enOtros(origen) {
  const tipo = origen && !origen.ejemplo ? tipoProducto(origen.categorias) : "";
  if (!tipo || new Set(origenes.filter((f) => f.producto === tipo && f.origen).map((f) => clave(f.supermercado))).size < 2) return null;
  return h("button", { class: "texto oscuro", type: "button", onclick: () => ir({ v: "comparar", p: tipo }) }, `Comparar ${productoDe(tipo).nombre.toLowerCase()} en otros súper`);
}
function hojaOrigen(origen, marca = null, deRopa = false) {
  // Sin producto escaneado solo se enseña si se sabe dónde se fabrica la marca.
  if (!origen && !marca?.valor) return null;
  const comida = !deRopa && (!origen?.base || origen.base === "food" || origen.base === "petfood");
  const d = procedencia({ origen, marca, comida, general: datoGeneral(origen), tabla: origen && origenes.find((f) => f.codigo && f.codigo === origen.codigo && f.origen), propio: origen && compra.apuntado(origen.codigo) });
  if (origen && !origen.ejemplo && comida) faltan.anotar(origen.codigo, origen.producto || origen.marcas[0], d.tipo, d.valor);
  const tipo = tipoDe({ base: origen?.base, categorias: origen?.categorias, deRopa }), fotos = destinoFotos(config);
  const apuntar = origen && !origen.ejemplo && boton(fotos ? "Ayudar con una foto" : "Apuntar lo que pone la etiqueta", () => ir({ v: "apuntar", b: origen.codigo, t: tipo, ...(origen.producto && { n: origen.producto.slice(0, 60) }) }), { clase: "linea", ic: fotos ? "foto" : "etiqueta" });
  const nota = d.estado === "propio" ? ["Lo apuntaste tú de la etiqueta. ", h("button", { type: "button", class: "enlinea", onclick: () => { compra.olvidar(origen.codigo); mostrar(); } }, "Borrar")]
    : d.estado === "confirmado" ? [`${d.detalle ? `${d.detalle} ` : ""}Fuente: `, enlace(nombreFuente(d.fuente), d.fuente), `, ${fechaLarga(d.fecha)}.`, d.esGeneral && esAntiguo(d.fecha) && " Puede haber cambiado."]
      : d.estado === "sin_verificar" ? [...(d.pone ? ["Pone: ", h("strong", {}, `«${d.pone.replace(/\.$/, "")}»`), ". "] : []), d.detalle ? `${d.detalle} ` : "", "Lo han anotado usuarios de ", paginaDe(origen), ". Compruébalo en la etiqueta."]
        : [...(d.pone ? ["En la base abierta solo pone: ", h("strong", {}, `«${d.pone.replace(/\.$/, "")}»`), ". "] : []), GUIAS[tipo].corto, fotos ? " Si nos mandas una foto, lo añadimos para todos." : ""];
  return h("section", { class: `procede ${d.tipo}` },
    ...(d.valor ? [h("h2", {}, d.titulo), h("p", { class: `valor ${talla(d.valor)}` }, d.valor)]
      : [h("div", { class: "frente" }, h("div", {}, h("h2", {}, d.titulo), h("p", { class: "valor vacio" }, "No lo sabemos")), mascota("duda"))]),
    d.hecho && h("p", { class: "ademas" }, `Elaborado o envasado en ${d.hecho}`),
    d.tipo === "parcial" && comida && h("p", { class: "ademas" }, "No sabemos de dónde viene la materia prima."),
    h("p", { class: "nota" }, ["confirmado", "sin_verificar"].includes(d.estado) && h("strong", {}, d.esGeneral ? "No es un dato de este envase. " : d.estado === "confirmado" ? "Confirmado. " : "Sin verificar. "), nota),
    d.choque && h("p", { class: "choque" }, h("strong", {}, "No coincide. "), "En ", paginaDe(origen), ` pone ${d.choque}. Mira la etiqueta: puede cambiar de un lote a otro.`),
    ["nada", "parcial"].includes(d.tipo) && apuntar, enOtros(origen));
}

// «empresa» es lo que ya teníamos comprobado de ese grupo, si está en la tabla.
function hojaAbierta(marca, r) {
  const nombres = r.grupos.map((g) => g.nombre), empresa = nombres.length === 1 ? empresaDeLaTabla(nombres[0], filas) : null;
  const sede = empresa && dato(empresa, "sede"), jefe = empresa && dato(empresa, "directivo"), lugar = empresa ? lugarSede(empresa) : "";
  const nac = empresa && nacionalidad(empresa), nace = empresa && nacimiento(empresa), junto = nombres.join(" y ");
  const fabrica = r.relacion === "P176";
  return {
    aviso: h("p", { class: "ejemplo" }, h("strong", {}, "SIN VERIFICAR."), " Lo dice Wikidata, una base de datos que puede editar cualquiera."),
    titular: respuesta([h("span", { class: "marca" }, marca), " ",
      linea([h("small", {}, fabrica ? "La fabrica" : "Pertenece a"), " ", junto], `grupo abierto ${talla(junto)}`), " ", sede?.valor && lineaSede(`Sede en ${sede.valor}`, lugar)].filter(Boolean),
    [empresa && fraseDirectivo(jefe.valor, empresa.directivo_cargo, nac.valor, "La dirige", nace)]),
    misma: r.marca.descripcion && h("p", {}, "Comprueba que hablamos de la misma marca. Wikidata la describe así: ", h("strong", {}, `«${r.marca.descripcion}»`), "."),
    datos: [
      h("div", {}, h("dt", {}, fabrica ? "Fabricante" : "Grupo"), h("dd", {}, h("strong", {}, junto), r.grupos.length === 1 && r.grupos[0].descripcion && h("span", {}, r.grupos[0].descripcion),
        h("span", { class: "estado sin_verificar" }, "Sin verificar"), fuenteWikidata(r.marca.id))),
      sede?.valor && filaDato(`Sede de ${junto}`, sede, "", lugar),
      jefe?.valor && filaDato(`Quién dirige ${junto}`, jefe, "", empresa.directivo_cargo, undefined, { nac, nace }),
    ],
  };
}
const fuenteWikidata = (id) => h("span", { class: "nota" }, "Fuente: ", enlace("Wikidata", paginaWikidata(id)), ` (licencia CC0). Consultado el ${fechaLarga(hoyISO())}.`);
const elegirMarca = (r, alElegir) => h("section", {}, h("h2", {}, "Hay varias con ese nombre. ¿Cuál es?"),
  h("ul", { class: "lista" }, r.posibles.map((x) => h("li", {}, h("button", { type: "button", onclick: () => alElegir(x.id) }, h("strong", {}, x.nombre), h("span", {}, x.descripcion || "Sin descripción en español"))))),
  h("p", { class: "nota" }, "Lista de Wikidata, una base de datos abierta."));

// Una marca escrita a mano que no está en la tabla.
async function verAbierta(marca, id) {
  const mio = turno, pedir = boton("Solicitar esta marca", () => ir({ v: "mensaje", tipo: "marca", marca }), { clase: "linea" });
  pintar("ficha", cabecera(), buscando("Mirando de qué grupo es…", marca), barraHabitual("Escanear"));
  const [r] = await Promise.all([preguntarGrupo(marca, { id }), tablaLista]);
  if (mio !== turno) return;
  if (r.tipo === "grupo") {
    const p = hojaAbierta(id ? r.marca.nombre || marca : marca, r);
    return pintar("ficha resultado", cabecera(), h("main", {}, p.aviso, p.titular, p.misma, h("dl", { class: "datos" }, p.datos.filter(Boolean)),
      boton("Pedir que la comprobemos", () => ir({ v: "mensaje", tipo: "marca", marca }), { clase: "linea" })), barraHabitual("Escanear"));
  }
  if (r.tipo === "varias") return pintar("ficha", cabecera(), h("main", {}, h("h1", {}, marca), elegirMarca(r, (q) => ir({ w: marca, q })), pedir), barraHabitual("Escanear"));
  if (r.tipo === "error") return pantalla("No hemos podido mirarlo", ["Wikidata no responde ahora mismo."], boton("Reintentar", () => mostrar(), { clase: "linea" }), pedir);
  pantalla(`No sabemos de qué grupo es «${marca}»`, [r.marca?.descripcion ? `Wikidata la describe como «${r.marca.descripcion}», pero no dice a qué grupo pertenece.` : "Tampoco lo hemos encontrado en Wikidata.", "Si la solicitas, la investigaremos."], pedir);
}

function pintarDesconocida(marcas, origen) {
  const sinDatos = "Todavía no tenemos esta marca", hueco = h("div", { class: "abierta" });
  const titular = (t) => respuesta([h("span", { class: "marca" }, marcas[0]), " ", linea(t, "grupo vacio")]);
  const solicitar = (t = "Solicitar esta marca") => boton(t, () => ir({ v: "mensaje", tipo: "marca", marca: marcas[0], codigo: origen.codigo }), { clase: "linea" });
  const sinSuerte = () => hueco.replaceChildren(titular(sinDatos), h("p", {}, "No sabemos qué empresa está detrás. Si la solicitas, la investigaremos."), solicitar());
  sinSuerte();
  const parecidas = [...new Map(marcas.flatMap((m) => buscarMarcas(m, filas, 3)).map((x) => [x.fila.marca, x])).values()].slice(0, 3);
  pintar("ficha resultado", cabecera(),
    h("main", {},
      escaneado(origen),
      dosRespuestas(hojaOrigen(origen), hueco),
      parecidas.length > 0 && h("section", {}, h("h2", {}, "Marcas de nombre parecido"),
        h("p", { class: "nota" }, "Pueden no tener relación con este producto."),
        h("ul", { class: "lista" }, parecidas.map(({ fila }) => h("li", {}, h("button", { type: "button", onclick: () => ir({ m: clave(fila.marca) }) }, h("strong", {}, nombreVisible(fila.marca))))))),
      h("dl", { class: "datos" }, filaFabricacion(origen, null), filaProductor(origen) || null),
      ingredientes(origen),
      fuenteProducto(origen)),
    barraHabitual());
  if (origen.ejemplo) return;
  // Se pregunta por la primera marca del envase y, si no hay suerte, por la segunda.
  const mio = turno;
  const preguntar = async (id, elegida) => {
    hueco.replaceChildren(titular("Mirando de qué grupo es…"));
    let r = { tipo: "nada" }, marca = elegida ?? marcas[0];
    for (const m of id ? [marca] : marcas.slice(0, 2)) {
      const x = await preguntarGrupo(m, { base: origen.base, id });
      if (mio !== turno) return;
      if (x.tipo === "grupo" || (x.tipo !== "nada" && r.tipo === "nada")) { r = x; marca = m; }
      if (r.tipo === "grupo") break;
    }
    if (r.tipo === "grupo") {
      const p = hojaAbierta(marca, r);
      hueco.replaceChildren(...[p.aviso, p.titular, p.misma, h("dl", { class: "datos" }, p.datos.filter(Boolean)), solicitar("Pedir que la comprobemos")].filter(Boolean));
    } else if (r.tipo === "varias") hueco.replaceChildren(titular(sinDatos), elegirMarca(r, (q) => preguntar(q, marca)), solicitar());
    else sinSuerte();
    anuncio.textContent = hueco.querySelector("h1")?.textContent ?? "";
  };
  preguntar("");
}

// ---------- Supermercados ----------

const listaSupers = (lista) => h("ul", { class: "lista" }, lista.map((s) =>
  h("li", {}, h("button", { type: "button", onclick: () => ir({ s: clave(s.nombre) }) },
    h("strong", {}, s.nombre),
    h("span", {}, [s.datos.grupo?.valor, s.datos.sede?.valor && `sede en ${s.datos.sede.valor}`].filter(Boolean).join(", ") || ESTADOS.no_encontrado)))));

// Marcas de la tabla cuyo grupo es el de ese supermercado: Milbona y Lidl son del Grupo Schwarz.
const delSuper = (s, fila) => Boolean(s.datos.grupo?.valor) && clave(dato(fila, "grupo").valor) === clave(s.datos.grupo.valor);

// En la ficha de una marca blanca: el supermercado que la vende.
function dondeSeVende(fila) {
  const tiendas = supers.filter((s) => [s.nombre, ...separarLista(s.datos.marcas)].some((m) => clave(m) === clave(fila.marca)) || delSuper(s, fila));
  return tiendas.length > 0 && h("section", {}, h("h2", {}, esRopa(fila) ? "También tiene supermercados" : "Dónde se vende"), listaSupers(tiendas));
}

// ---------- Marcas y tiendas de ropa ----------

const porNombre = (a, b) => a.marca.localeCompare(b.marca, "es", { ignorePunctuation: true });

// En la ficha de una marca de ropa: las demás marcas de la misma empresa.
function hermanas(fila) {
  const grupo = dato(fila, "grupo").valor;
  const otras = grupo ? filas.filter((f) => esRopa(f) && f.marca !== fila.marca && clave(dato(f, "grupo").valor) === clave(grupo)).sort(porNombre) : [];
  return otras.length > 0 && h("section", {}, h("h2", {}, `También ${otras.length === 1 ? "es" : "son"} de ${grupo}`),
    h("ul", { class: "lista propias" }, otras.map((f) => h("li", {},
      h("button", { type: "button", onclick: () => ir({ m: clave(f.marca) }) }, h("strong", {}, nombreVisible(f.marca)))))));
}

let modaTexto = "", modaAltura = 0;   // al volver de una ficha, la lista sigue donde estaba
async function verModa() {
  const mio = turno;
  await tablaLista;
  if (mio !== turno) return;
  const todas = filas.filter(esRopa).sort(porNombre);
  if (!todas.length) {
    return pantalla("No se ha podido cargar la lista de ropa", ["Comprueba tu conexión."],
      boton("Reintentar", async () => { await cargarTabla(); mostrar(); }, { clase: "linea" }));
  }
  const lista = (items) => h("ul", { class: "lista" }, items.map((f) => {
    const compran = conFuentePropia(f, "compradores").valor.match(/^(.+) en (\d{4})$/), grupo = dato(f, "grupo").valor;
    return h("li", {}, h("button", { type: "button", onclick: () => { modaAltura = scrollY; ir({ m: clave(f.marca) }); } },
      h("strong", {}, nombreVisible(f.marca)),
      h("span", {}, clave(grupo) === clave(f.marca) ? dato(f, "sede").valor || "Sede sin encontrar" : grupo || ESTADOS.no_encontrado),
      compran && h("em", { class: "compran" }, h("b", {}, compran[1].replace(" millones", " M")), ` ${compran[2]}`)));
  }));
  const conCifra = todas.filter((f) => ordenCompradores(f) < 0).sort((a, b) => ordenCompradores(a) - ordenCompradores(b));
  const conPuesto = todas.filter((f) => ordenCompradores(f) > 0 && ordenCompradores(f) < Infinity).sort((a, b) => ordenCompradores(a) - ordenCompradores(b));
  const resto = todas.filter((f) => ordenCompradores(f) === Infinity);
  const resultados = h("div", { class: "bloques", "aria-live": "polite" });
  const entrada = h("input", {
    id: "ropa", type: "search", autocomplete: "off", autocapitalize: "words", spellcheck: "false", enterkeyhint: "search", placeholder: "Zara, Primark…",
    oninput: () => { modaTexto = entrada.value; actualizar(); },
  });
  const actualizar = () => {
    const texto = entrada.value.trim();
    if (!clave(texto)) {
      return resultados.replaceChildren(...[
        conCifra.length > 0 && h("section", {}, h("h2", {}, "Donde más gente compra"),
          h("p", { class: "nota" }, "Millones de personas que compraron ropa ahí en España ese año. Amazon, Carrefour y Lidl también están entre las primeras."), lista(conCifra)),
        conPuesto.length > 0 && h("section", {}, h("h2", {}, "También entre las 15 primeras"),
          h("p", { class: "nota" }, "De estas solo hemos encontrado el puesto, en rankings de otros años."), lista(conPuesto)),
        resto.length > 0 && h("section", {}, h("h2", {}, "Más marcas, de la A a la Z"), lista(resto)),
      ].filter(Boolean));
    }
    const hallados = buscarMarcas(texto, todas), parecidos = hallados.length > 0 && hallados.every((x) => x.aproximado);
    resultados.replaceChildren(...[
      !hallados.length ? h("h2", {}, `Todavía no tenemos «${texto}»`) : parecidos && h("h2", {}, "¿Quizá buscas…?"),
      hallados.length > 0 && lista(hallados.map((x) => x.fila)),
      !hallados.length && h("p", {}, "Podemos mirar de qué grupo es en Wikidata, una base de datos abierta."),
      (!hallados.length || parecidos) && boton(parecidos ? `No es ninguna: mirar de qué grupo es «${texto}»` : "Mirar de qué grupo es", () => ir({ w: texto }), { clase: parecidos ? "linea" : "principal", ic: parecidos ? undefined : "lupa" }),
      !hallados.length && boton("Solicitar esta marca", () => ir({ v: "mensaje", tipo: "marca", marca: texto }), { clase: "linea" }),
    ].filter(Boolean));
  };
  pintar("ficha moda", cabecera(),
    h("main", {}, h("h1", {}, "Marcas y tiendas de ropa"),
      h("form", { role: "search", onsubmit: (e) => { e.preventDefault(); entrada.blur(); } },
        h("label", { for: "ropa" }, todas.length > 19 ? `Busca entre más de ${Math.floor((todas.length - 1) / 10) * 10} marcas` : "Busca una marca"), entrada),
      avisoSinRed("Buscas en la última lista guardada."), resultados),
    barra(boton("Escribir la etiqueta", ropa.empezar, { clase: "principal", ic: "etiqueta" })));
  entrada.value = modaTexto;
  actualizar();
  if (modaAltura) scrollTo(0, modaAltura);
  modaAltura = 0;
}

async function verSupermercados() {
  const mio = turno;
  await tablaLista;
  if (mio !== turno) return;
  if (!supers.length) {
    return pantalla("No se ha podido cargar la lista de supermercados", ["Comprueba tu conexión."],
      boton("Reintentar", async () => { await cargarTabla(); mostrar(); }, { clase: "linea" }));
  }
  // Las cadenas que en la tabla llevan una zona van en un bloque aparte.
  const zonas = [...new Set(supers.map((s) => s.datos.zona?.valor).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  const bloques = [["Nacionales y de otras zonas", supers.filter((s) => !s.datos.zona?.valor)],
    ...zonas.map((z) => [`Cadenas de ${z}`, supers.filter((s) => s.datos.zona?.valor === z)])].filter(([, l]) => l.length);
  pintar("ficha", cabecera(),
    h("main", {}, h("h1", {}, "Supermercados"),
      h("p", {}, "Elige uno para ver quién es el dueño, dónde tiene la sede y cuáles son sus marcas."),
      bloques.length > 1 && h("div", { class: "saltos" }, bloques.slice(1).map(([titulo], i) =>
        boton(titulo, () => {
          const destino = document.getElementById(`zona-${i + 1}`);
          destino.scrollIntoView({ block: "start" });
          destino.focus({ preventScroll: true });
        }, { clase: "linea" }))),
      bloques.map(([titulo, lista], i) => h("section", {},
        bloques.length > 1 && h("h2", { id: `zona-${i}`, tabindex: "-1" }, titulo), listaSupers(lista))),
      boton("Falta un supermercado", () => ir({ v: "mensaje", tipo: "super" }), { clase: "linea" })),
    barraHabitual("Escanear"));
}

async function verSupermercado(k) {
  const mio = turno;
  await tablaLista;
  if (mio !== turno) return;
  const s = supers.find((x) => clave(x.nombre) === clave(k));
  if (!s) {
    return pantalla("Este supermercado no está en la lista", ["Puede que haya cambiado de nombre."],
      boton("Ver supermercados", () => ir({ v: "supermercados" }), { clase: "linea" }));
  }
  const vacio = { estado: "no_encontrado", valor: "", detalle: "", fuente: "", fecha: "" };
  const d = (campo) => s.datos[campo] ?? vacio;
  const naceDe = (campo) => { const x = d(`${campo}_nacimiento`); return { valor: x.valor, cuando: x.valor, donde: x.detalle, fuente: x.fuente }; };
  const fila = (nombre, campo, contenido) => filaDato(nombre, d(campo), "", d(campo).detalle, contenido, campo.startsWith("directivo") ? { nac: d(`${campo}_nacionalidad`), nace: naceDe(campo) } : undefined);
  const enGrupo = d("directivo_grupo").valor || (d("sede").valor && clave(d("sede").valor) !== "espana");
  // Cada marca propia que esté en la tabla lleva a su ficha.
  const marcas = h("ul", { class: "lista propias" }, separarLista(d("marcas")).map((m) => {
    const f = filas.find((x) => clave(x.marca) === clave(m));
    return h("li", {}, f
      ? h("button", { type: "button", onclick: () => ir({ m: clave(f.marca) }) }, h("strong", {}, m), icono("flecha"))
      : h("p", {}, h("strong", {}, m)));
  }));
  const yaDichas = separarLista(d("marcas")).map(clave);
  const mas = filas.filter((f) => delSuper(s, f) && !yaDichas.includes(clave(f.marca))).sort((a, b) => a.marca.localeCompare(b.marca, "es"));
  const grupo = d("grupo").valor || "No hemos encontrado qué empresa hay detrás";
  // Con dos responsables, una frase corta para cada uno; los cargos quedan en el detalle.
  const jefe = d("directivo_grupo").valor, enEspana = d("directivo").valor, nacDe = (campo) => d(`${campo}_nacionalidad`).valor;
  const frases = [
    fraseDirectivo(enEspana, jefe ? "" : d("directivo").detalle, nacDe("directivo"), enGrupo ? "En España lo dirige" : "Lo dirige", naceDe("directivo")),
    fraseDirectivo(jefe, enEspana ? "" : d("directivo_grupo").detalle, nacDe("directivo_grupo"), "El grupo lo dirige", naceDe("directivo_grupo"))];
  pintar("ficha resultado", cabecera(),
    h("main", {},
      respuesta([h("span", { class: "marca" }, s.nombre), " ",
        linea(grupo, `grupo ${d("grupo").valor ? talla(grupo) : "vacio"}`), " ",
        d("sede").valor && lineaSede(`Sede en ${d("sede").valor}`, [d("sede_ciudad").valor, d("sede_ciudad").detalle].filter(Boolean).join(", "))], frases),
      h("dl", { class: "datos" },
        fila("Quién es el dueño", "propietario"),
        d("grupo").valor !== d("propietario").valor && fila("Empresa", "grupo"),
        fila("Sede", "sede"),
        fila(enGrupo ? "Quién lo dirige en España" : "Quién lo dirige", "directivo"),
        enGrupo && fila("Quién dirige el grupo", "directivo_grupo"),
        fila("Número de tiendas", "tiendas"),
        fila("Marcas propias", "marcas", marcas),
        s.datos.ensenas && fila("Otras cadenas o formatos suyos", "ensenas")),
      mas.length > 0 && h("section", {}, h("h2", {}, "Más marcas suyas en nuestra lista"),
        h("ul", { class: "lista propias" }, mas.map((f) => h("li", {},
          h("button", { type: "button", onclick: () => ir({ m: clave(f.marca) }) }, h("strong", {}, f.marca), icono("flecha")))))),
      h("p", { class: "mas" }, enlace(`Buscar ${s.nombre} en Wikipedia`, `https://es.wikipedia.org/w/index.php?search=${encodeURIComponent(`${s.nombre} supermercados`)}`)),
      boton("Avisar de un error", () => ir({ v: "mensaje", tipo: "error", marca: s.nombre }), { clase: "linea" })),
    barra(boton("Más supermercados", () => ir({ v: "supermercados" }), { clase: "principal", ic: "tienda" }),
      boton("Buscar", () => ir({ v: "buscar" }), { clase: "secundario", ic: "lupa" })));
}

// ---------- Avisos y solicitudes ----------

function verMensaje() {
  const esError = actual.tipo === "error", esSuper = actual.tipo === "super";
  const marca = (actual.marca ?? "").slice(0, 80), codigo = leerCodigo(actual.codigo).codigo;
  const asunto = esError ? `Error en la ficha de ${marca}` : esSuper ? "Solicitud de supermercado" : `Solicitud de marca: ${marca}`;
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
      h("h1", {}, esError ? "Avisar de un error" : esSuper ? "Solicitar un supermercado" : "Solicitar una marca"),
      !esSuper && h("p", { class: "resumen" }, esError ? "Ficha: " : "Marca: ", h("strong", {}, marca), codigo && h("span", {}, `Código: ${codigo}`)),
      h("form", { onsubmit: (e) => e.preventDefault() },
        h("label", { for: "detalle" }, esError ? "¿Qué dato está mal? Si tienes un enlace que lo demuestre, pégalo aquí." : esSuper ? "¿Cuál falta?" : "¿Quieres añadir algo? (opcional)"),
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
        ", una base de datos abierta y colaborativa, disponible bajo la ", enlace("licencia ODbL", "https://opendatacommons.org/licenses/odbl/1-0/"), ". Las fotos son de sus colaboradores, con licencia ", enlace("CC BY-SA", "https://creativecommons.org/licenses/by-sa/3.0/deed.es"), ". Puede contener errores."),
      h("p", {}, "Los cosméticos y productos de higiene están en ", enlace("Open Beauty Facts", "https://es.openbeautyfacts.org"), " y ", enlace("Open Products Facts", "https://es.openproductsfacts.org"), ", del mismo proyecto y con las mismas licencias. Ahí faltan muchos ingredientes por anotar."),
      h("h2", {}, "Las empresas"),
      h("p", {}, "Los datos de las marcas y de los supermercados son listas propias. Cada dato lleva su fuente, la fecha en que se comprobó y uno de estos estados:"),
      h("ul", { class: "leyenda" },
        h("li", {}, h("span", { class: "estado confirmado" }, ESTADOS.confirmado), "Hay una fuente que lo respalda."),
        h("li", {}, h("span", { class: "estado no_publica" }, ESTADOS.no_publica), "Lo hemos buscado y la empresa no lo hace público."),
        h("li", {}, h("span", { class: "estado no_encontrado" }, ESTADOS.no_encontrado), "No tenemos una fuente fiable.")),
      h("p", {}, "Quien dirige una empresa cambia a menudo. Fíjate en la fecha en que se comprobó."),
      h("h2", {}, "De dónde viene el producto"),
      h("p", {}, "El país de la empresa no dice de dónde es lo que vende. Por eso enseñamos los dos datos por separado y con el mismo tamaño. Puedes elegir cuál ver primero."),
      h("p", {}, "El origen sale, por este orden, de lo que tú apuntes de la etiqueta, de la ficha del supermercado o de lo que han anotado los usuarios de Open Food Facts, donde a veces copian la frase de la etiqueta. Cuando pone «Suele venir de», no es un dato de ese envase: es lo que la cadena o la OCU dicen de todo ese producto. Si solo sabemos dónde se ha elaborado o envasado, lo decimos así: la materia prima puede venir de otro sitio."),
      h("p", {}, "Si dos fuentes no dicen lo mismo, te enseñamos las dos."),
      h("p", {}, "¿Quieres añadir tú el origen? Con una cuenta gratuita en ", enlace("Open Food Facts", "https://es.openfoodfacts.org"), " lo escribes en la ficha del producto y aquí sale solo, para todo el mundo."),
      h("h2", {}, "Tus fotos de etiquetas"),
      h("p", {}, "Si falta el origen de un producto, puedes enviarnos una foto de la etiqueta. La miramos a mano antes de añadir nada y podemos publicarla como prueba del origen. Antes de salir de tu móvil, la foto se queda sin ubicación, hora ni modelo de móvil."),
      h("p", {}, "La hace llegar a nuestro correo ", enlace("FormSubmit", "https://formsubmit.co"), ", un servicio externo que dice no guardar las fotos y conservar el resto del mensaje 30 días."),
      h("h2", {}, "Dónde se fabrica"),
      h("p", {}, "Primero mostramos lo que Open Food Facts sabe de ese producto: el lugar de fabricación o el código sanitario, que es el óvalo que llevan la carne, los lácteos o el pescado. Empieza por el país que registró la planta, como ES en España. Si no hay nada, usamos el dato general de la marca."),
      h("p", {}, "La empresa puede tener la sede en un país y fabricar en otro. Por eso son dos datos separados."),
      h("h2", {}, "El código de barras y el país"),
      h("p", {}, "Los primeros números del código de barras no indican dónde se ha fabricado un producto. Por eso esta web nunca deduce de ellos el país."),
      ...(config.ropa ? [
      h("h2", {}, "La ropa"),
      h("p", {}, "Lo que decimos de una prenda sale de la etiqueta que escribes y de tablas técnicas sobre cada fibra, con su enlace. No podemos comprobar si la etiqueta dice la verdad. En las mezclas hacemos una media según el peso de cada fibra: es una orientación nuestra, no una prueba de laboratorio."),
      h("p", {}, "La ley europea obliga a poner en la etiqueta todas las fibras y sus porcentajes, de mayor a menor. ", enlace("Leer la norma", "https://eur-lex.europa.eu/eli/reg/2011/1007/oj/spa"), "."),
      h("h2", {}, "Las marcas y tiendas de ropa"),
      h("p", {}, "Nadie publica cuántas prendas vende cada marca. Por eso las ordenamos por el número de personas que compran en cada una en España, según los estudios de Worldpanel (Kantar) que ha publicado la prensa. Las que no salen en esos estudios van por orden alfabético, sin puesto."),
      ] : []),
      h("h2", {}, "La lista de la compra"),
      h("p", {}, "El origen de cada artículo sale de la ficha que el supermercado tiene en internet, con su enlace y la fecha en que se miró. Es una muestra: no están todos los artículos ni todos los supermercados."),
      h("p", {}, "No contamos como origen la zona de pesca ni el país donde algo se ha cocido o envasado, porque la materia prima puede venir de otro sitio. En productos elaborados, como el jamón o las aceitunas, enseñamos el país de origen que declara la ficha."),
      h("p", {}, "En la carne, el pescado, la fruta y la verdura frescos, la etiqueta tiene que decir de dónde vienen. También en los huevos, la miel, la leche o el aceite de oliva virgen, según ", enlace("el Ministerio de Agricultura", "https://www.alimentosdespana.es/images/gl/MAPA_TRIPTICO_ORIGEN_V01_tcm74-587060.pdf"), ". En otros alimentos ", enlace("no siempre es obligatorio", "https://maldita.es/alimentacion/20250415/pais-origen-alimentos-obligatorio/"), "."),
      h("p", {}, "El origen cambia con la temporada, la tienda y el lote. Antes de comprar, mira la etiqueta."),
      h("h2", {}, "Cuando una marca no está en la lista"),
      h("p", {}, "Preguntamos a ", enlace("Wikidata", "https://www.wikidata.org"), " de qué grupo es. Es una base de datos abierta, con licencia CC0, que puede editar cualquiera. Por eso lo marcamos como «Sin verificar» y te enseñamos cómo describe la marca, para que veas si es la misma."),
      h("h2", {}, "Tu privacidad"),
      h("p", {}, `No hay cuentas ni publicidad. La imagen de la cámara se analiza en tu móvil y no se envía. Al buscar un producto, su código se consulta en Open Food Facts y sus bases hermanas. Si la marca no está en nuestra lista, su nombre se consulta en Wikidata. ${config.ropa ? "Lo que escribes de tu ropa, tu lista de la compra" : "Tu lista de la compra"} y lo que has escaneado se guardan solo en este móvil. Puedes borrar los escaneos en «Ayudar con fotos».`)),
    barraHabitual("Escanear"));
}

// ---------- Arranque ----------

const ropa = crearRopa({ h, icono, boton, enlace, pintar, cabecera, barra, ir, respuesta, linea, fechaLarga });

const datos = () => ({ supers, origenes, cargados: tablaLista, vigila: () => { const mio = turno; return () => mio === turno; } }), envio = () => destinoFotos(config);
const faltan = crearFaltan({ h, icono, boton, pintar, cabecera, barraHabitual, ir, avisoSinRed, datos, envio, prioritarios: config.completar ?? [] });
const compra = crearCompra({ h, icono, boton, enlace, pintar, cabecera, barra, ir, volver, fechaLarga, avisoSinRed, envio, datos, conRopa: config.ropa, conMejor: config.mejorSuper, alEnviar: faltan.marcarEnviada });

const cargarTabla = () => Promise.all([cargarMarcas(), cargarSupers(), cargarOrigenes()]);
async function cargarOrigenes() {
  try {
    const r = await fetch("origenes.csv", { cache: "no-cache" });
    if (!r.ok) throw new Error(`respuesta ${r.status}`);
    const { filas: leidas, error } = leerOrigenes(decodificar(await r.arrayBuffer()));
    if (error) throw new Error(error);
    origenes = leidas;
  } catch (e) { console.error("No se ha podido leer origenes.csv.", e.message); }
}
async function cargarMarcas() {
  try {
    const r = await fetch("marcas.csv", { cache: "no-cache" });
    if (!r.ok) throw new Error();
    const { filas: leidas, error } = leerCSV(decodificar(await r.arrayBuffer()));
    if (error) throw new Error(error);
    filas = leidas.filter((f) => clave(f.marca) && (config.mostrarEjemplos || !esEjemplo(f.marca)) && (config.ropa || !esRopa(f)));
    tablaDisponible = true;
  } catch (e) {
    tablaDisponible = false;
    console.error("No se ha podido leer marcas.csv.", e.message);
  }
}
async function cargarSupers() {
  try {
    const r = await fetch("supermercados.csv", { cache: "no-cache" });
    if (!r.ok) throw new Error(`respuesta ${r.status}`);
    const { lista, error } = leerSupermercados(decodificar(await r.arrayBuffer()));
    if (error) throw new Error(error);
    supers = lista;
  } catch (e) { console.error("No se ha podido leer supermercados.csv.", e.message); }
}
const tablaLista = cargarTabla();

for (const tipo of ["online", "offline"]) {
  addEventListener(tipo, () => {
    anuncio.textContent = tipo === "online" ? "Vuelves a tener conexión." : "Sin conexión.";
    if (!actual.v && !actual.c && !actual.m && !actual.s && !actual.w) verInicio();
  });
}
actual = Object.fromEntries(new URLSearchParams(location.search));
ir(actual, { sustituir: true });
precargarLector();
try { navigator.serviceWorker?.register("sw.js").catch(() => {}); } catch { /* opcional */ }
