// «Ayudar con fotos»: qué productos faltan por conocer en cada supermercado, y lo que has escaneado en este móvil.
import { enSuper, productoDe } from "./origenes.js";
import { mascota } from "./mascota.js";
import { clave, hoyISO } from "./nucleo.js";

// Productos que casi todo el mundo compra, en el orden en que se recorre la tienda.
export const PASILLOS = [
  ["Fruta y verdura", ["Manzanas", "Plátanos", "Naranjas", "Mandarinas", "Peras", "Kiwis", "Fresas", "Aguacates", "Tomates", "Patatas", "Cebollas", "Ajos", "Pimientos", "Calabacines", "Judías verdes"]],
  ["Carne y huevos", ["Pollo", "Lomo de cerdo", "Ternera", "Huevos"]],
  ["Pescado", ["Salmón", "Gambas, gambones y langostinos", "Merluza"]],
  ["Leche y queso", ["Leche", "Yogures", "Queso"]],
  ["Despensa", ["Aceite de oliva", "Arroz", "Lentejas", "Garbanzos", "Miel", "Nueces", "Atún en lata", "Espárragos en conserva", "Aceitunas"]],
].map(([titulo, nombres]) => ({ titulo, productos: nombres.map(clave) }));
export const TOTAL = PASILLOS.reduce((n, p) => n + p.productos.length, 0);

// Qué se sabe de cada producto en un supermercado. Una zona de pesca también vale: es lo que pone la etiqueta.
export function pendientes(filas, supermercado) {
  const mirar = (id) => ({ id, nombre: productoDe(id).nombre, origen: enSuper(filas, id, supermercado).find((f) => f.origen && f.clase !== "elaborado")?.origen ?? "" });
  const pasillos = PASILLOS.map((p) => ({ titulo: p.titulo, productos: p.productos.map(mirar) })), todos = pasillos.flatMap((p) => p.productos);
  return { faltan: pasillos.map((p) => ({ ...p, productos: p.productos.filter((x) => !x.origen) })).filter((p) => p.productos.length), sabidos: todos.filter((x) => x.origen) };
}

const leer = (k, vacio) => { try { return JSON.parse(localStorage.getItem(k) ?? "null") ?? vacio; } catch { return vacio; } };
const poner = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin espacio o en privado */ } };
const CLASES = { sabido: "Con origen", parcial: "Solo dónde se hace", nada: "Sin origen", fuera: "No está en la base" };

export function crearFaltan({ h, icono, boton, pintar, cabecera, barraHabitual, ir, avisoSinRed, datos, prioritarios, envio }) {
  // ---------- Lo escaneado: se queda en este móvil ----------
  const escaneos = () => { const l = leer("escaneos", []); return Array.isArray(l) ? l.filter((x) => x && /^\d{8,14}$/.test(x.c) && Object.hasOwn(CLASES, x.t)) : []; };
  // El mismo producto cuenta una vez, con lo último que se sabe de él.
  const anotar = (codigo, nombre, tipo, valor = "") => poner("escaneos", [{ c: codigo, n: String(nombre ?? "").slice(0, 60), t: tipo, v: String(valor).slice(0, 60), f: hoyISO() }, ...escaneos().filter((x) => x.c !== codigo)].slice(0, 300));
  const enviadas = () => leer("enviadas", {});
  const marcarEnviada = (supermercado, id) => poner("enviadas", { ...enviadas(), [`${clave(supermercado)}|${id}`]: hoyISO() });

  let elegido = "";
  async function verFaltan({ en } = {}) {
    const sigue = datos().vigila();
    await datos().cargados;
    if (!sigue()) return;
    const cadenas = prioritarios.filter((x) => datos().supers.some((y) => clave(y.nombre) === clave(x)));
    if (!cadenas.length) return pintar("ficha", cabecera(), h("main", {}, h("h1", {}, "No se ha podido cargar la lista"), h("p", {}, "Comprueba tu conexión.")), barraHabitual("Escanear"));
    elegido = cadenas.find((x) => clave(x) === clave(en)) ?? cadenas.find((x) => x === elegido) ?? cadenas[0];
    const zona = h("div", { class: "bloques" }), saltos = h("nav", { class: "puertas claras tres", "aria-label": "Supermercado" });
    const refrescar = () => {
      const { faltan, sabidos } = pendientes(datos().origenes, elegido), yaEnviadas = enviadas();
      saltos.replaceChildren(...cadenas.map((x) => h("button", { type: "button", "aria-current": x === elegido && "page", onclick: () => { elegido = x; ir({ v: "faltan", en: x }, { sustituir: true }); saltosFoco(x); } }, h("span", {}, x))));
      zona.replaceChildren(
        h("div", { class: "avance" }, h("p", {}, h("strong", {}, `${sabidos.length} de ${TOTAL}`), ` productos con origen en ${elegido}`),
          h("progress", { value: String(sabidos.length), max: String(TOTAL), "aria-label": `Productos con origen en ${elegido}` })),
        ...faltan.map((p) => h("section", {}, h("h2", {}, p.titulo), h("ul", { class: "lista fotos" }, p.productos.map((x) => {
          const mandada = yaEnviadas[`${clave(elegido)}|${x.id}`];
          return h("li", {}, h("button", { type: "button", onclick: () => ir({ v: "apuntar", p: x.id, en: elegido }) },
            h("strong", {}, x.nombre), mandada && h("span", {}, "Foto enviada"), icono(mandada ? "bien" : envio() ? "foto" : "etiqueta")));
        })))),
        sabidos.length > 0 && h("details", { class: "plegable" }, h("summary", {}, `Ya lo sabemos (${sabidos.length})`),
          h("ul", { class: "lista" }, sabidos.map((x) => h("li", {}, h("button", { type: "button", onclick: () => ir({ v: "comparar", p: x.id }) }, h("strong", {}, x.nombre), h("span", {}, x.origen.replace(/\s*\/\s*/g, " o ")))))))
          || "",
        tusEscaneos());
    };
    const saltosFoco = (x) => [...document.querySelectorAll(".tres button")].find((b) => b.textContent === x)?.focus({ preventScroll: true });
    pintar("ficha faltan", cabecera(), h("main", {}, h("div", { class: "titular" }, h("h1", {}, envio() ? "Ayudar con fotos" : "Qué falta por saber"), mascota(envio() ? "foto" : "duda")),
      h("p", {}, envio() ? "¿Estás en el súper? Elige un producto que falte y haz una foto de la etiqueta donde pone el origen." : "Estos son los productos de los que todavía no sabemos el origen."),
      avisoSinRed("Podrás enviar las fotos cuando la recuperes."), saltos, zona), barraHabitual("Escanear"));
    refrescar();
  }

  const tusEscaneos = () => {
    const l = escaneos();
    if (!l.length) return "";
    const n = (t) => l.filter((x) => x.t === t).length, aviso = h("p", { class: "nota", role: "status" });
    const texto = () => [`Escaneos: ${l.length}. Con origen: ${n("sabido")}.`, ...l.map((x) => `${x.c} | ${x.n || "sin nombre"} | ${CLASES[x.t]}${x.v ? `: ${x.v}` : ""}`)].join("\n");
    const copiar = async () => {
      try { await navigator.clipboard.writeText(texto()); aviso.textContent = "Lista copiada."; }
      catch { const t = h("textarea", { readonly: true, rows: "6", "aria-label": "Lista para copiar" }); t.value = texto(); aviso.replaceChildren("Mantén pulsado el texto para copiarlo:", t); t.select(); }
    };
    const seccion = h("section", { class: "escaneos" }, h("h2", {}, "Lo que has escaneado"),
      h("dl", {}, Object.entries(CLASES).filter(([t]) => n(t)).map(([t, nombre]) => h("div", {}, h("dt", {}, nombre), h("dd", {}, String(n(t))))), h("div", { class: "total" }, h("dt", {}, "Total"), h("dd", {}, String(l.length)))),
      boton("Copiar la lista", copiar, { clase: "linea" }), aviso,
      h("p", { class: "nota" }, "Se guarda solo en este móvil. ", h("button", { type: "button", class: "enlinea", onclick: () => { poner("escaneos", []); seccion.remove(); } }, "Borrar")));
    return seccion;
  };
  return { verFaltan, anotar, marcarEnviada };
}
