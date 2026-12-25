import config from "./config.js";
import { PRODUCTOS_EJEMPLO } from "./ejemplos.js";
import { leerRespuestaOFF } from "./nucleo.js";

// Dibuja un código EAN-13.
const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const PARIDAD = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
const invertir = (s) => s.replace(/./g, (b) => (b === "1" ? "0" : "1"));
export function barrasEAN13(codigo) {
  const n = [...codigo].map(Number);
  const izq = n.slice(1, 7).map((x, i) => (PARIDAD[n[0]][i] === "L" ? L[x] : [...invertir(L[x])].reverse().join(""))).join("");
  return "101" + izq + "01010" + n.slice(7).map((x) => invertir(L[x])).join("") + "101";
}
const NS = "http://www.w3.org/2000/svg";
document.getElementById("sin-ejemplos").hidden = config.mostrarEjemplos;
for (const [codigo, p] of Object.entries(config.mostrarEjemplos ? PRODUCTOS_EJEMPLO : {})) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 117 66");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `Código de barras ${codigo}`);
  const camino = document.createElementNS(NS, "path");
  camino.setAttribute("d", [...barrasEAN13(codigo)].map((b, i) => (b === "1" ? `M${11 + i} 4h1v50h-1z` : "")).join(""));
  camino.setAttribute("fill", "#000");
  const texto = document.createElementNS(NS, "text");
  for (const [k, v] of Object.entries({ x: 58.5, y: 64, "text-anchor": "middle", "font-size": 9 })) texto.setAttribute(k, v);
  texto.textContent = codigo;
  svg.append(camino, texto);
  const figura = document.createElement("figure"), pie = document.createElement("figcaption");
  pie.textContent = p.titulo;
  figura.append(pie, svg);
  document.getElementById("codigos").append(figura);
}

document.getElementById("probar").onclick = async (e) => {
  const lista = document.getElementById("resultado");
  const decir = (t) => { const li = document.createElement("li"); li.textContent = t; lista.append(li); };
  lista.replaceChildren();
  e.currentTarget.disabled = true;
  for (const [codigo, esperado, nombre] of [["3017624010701", "encontrado", "Producto que existe"], ["2973184062752", "no-existe", "Código inexistente"]]) {
    try {
      const r = await fetch(`https://world.openfoodfacts.org/api/v3/product/${codigo}?fields=code,product_name,product_name_es,brands,last_modified_t`);
      const x = leerRespuestaOFF(r.status, await r.json().catch(() => null));
      decir(x.tipo === esperado
        ? `Correcto. ${nombre}${x.marcas ? `: ${x.producto || "sin nombre"}, marca ${x.marcas.join(", ") || "sin anotar"}` : ""}.`
        : `Revisar. ${nombre}: se esperaba «${esperado}» y ha llegado «${x.tipo}» (respuesta ${r.status}).`);
    } catch { decir(`Revisar. ${nombre}: no hay conexión o Open Food Facts no permite la consulta.`); }
  }
  document.getElementById("probar").disabled = false;
};
