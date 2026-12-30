// Dónde pone el origen en cada tipo de producto, y cómo enviar una foto de esa parte.
import { COLORES } from "./mascota.js";
import { hoyISO } from "./nucleo.js";

const MALDITA = "https://maldita.es/prebunking/20261223/de-donde-viene-tu-filete-guia-para-leer-el-origen-de-la-carne-en-el-super/";
const NORMAS = "https://redpac.es/sites/default/files/documents/3.%20Normas%20comercializacion%20especificas.pdf";
// «corto»: la frase del resultado. «busca» y «donde»: los pasos. «filas»: lo que se dibuja; la que empieza por * es la buena.
export const GUIAS = {
  carne: { nombre: "Carne", corto: "Busca «Criado en» u «Origen» en la pegatina de la bandeja.", busca: ["«Origen»", "o «Criado en» y «Sacrificado en»"], donde: "Suele estar en la pegatina de la bandeja, cerca del peso y la fecha.",
    nota: "En la carne adobada, las hamburguesas y los embutidos no siempre es obligatorio.", fuente: ["Maldita.es", MALDITA], filas: ["", "*Criado en:", "*Sacrificado en:", ""] },
  pescado: { nombre: "Pescado", corto: "Busca «Criado en» o «Zona de captura» en la etiqueta.", busca: ["«Criado en», si es de cría", "o «Zona de captura», si es de mar"], donde: "Está en la etiqueta del envase o en el cartel de la pescadería.",
    nota: "El pescado de mar no lleva país: lleva la zona donde se pescó, a veces con un número FAO.", fuente: ["Ministerio de Agricultura", NORMAS], filas: ["", "*Zona de captura:", ""] },
  fruta: { nombre: "Fruta y verdura", corto: "Busca «Origen» en la malla, la bandeja o el cartel.", busca: ["«Origen» o «País de origen»"], donde: "Está en la etiqueta de la malla o la bandeja. A granel, en el cartel del precio.",
    nota: "No lo confundas con el país de la empresa que la envasa: puede ser otro.", fuente: ["Comunidad de Madrid", "https://www.comunidad.madrid/node/74540"], filas: ["", "*Origen:", "", ""] },
  huevos: { nombre: "Huevos", corto: "Mira las dos letras del código de la cáscara: ES es España.", busca: ["las dos letras del código de la cáscara"], donde: "Van justo después del primer número. ES es España, PT es Portugal, FR es Francia.",
    nota: "El primer número dice cómo vive la gallina, no de dónde es.", fuente: ["OCU", "https://www.ocu.org/alimentacion/alimentos/informe/conocer-origen-alimentos"] },
  leche: { nombre: "Leche", corto: "Busca «País de ordeño» en el envase.", busca: ["«País de ordeño»", "o «Origen de la leche»"], donde: "Suele estar en un lateral o en la parte de arriba, cerca de la fecha.",
    nota: "«País de transformación» es donde se procesó, no de donde viene la leche.", fuente: ["Consumer", "https://www.consumer.es/seguridad-alimentaria/como-saber-origen-alimento"], filas: ["", "*País de ordeño:", "", ""] },
  envasado: { nombre: "Otros envasados", corto: "Busca «País de origen» u «Origen de…» cerca de los ingredientes.", busca: ["«País de origen»", "u «Origen de…» y el ingrediente"], donde: "Suele estar cerca de los ingredientes o de los datos del fabricante.",
    nota: "No siempre es obligatorio. Si no lo pone, la foto nos sirve igual para saberlo.", fuente: ["Ministerio de Agricultura", "https://www.alimentosdespana.es/images/gl/MAPA_TRIPTICO_ORIGEN_V01_tcm74-587060.pdf"], filas: ["", "", "*País de origen:", ""] },
  ropa: { nombre: "Ropa", corto: "Busca «Made in» o «Fabricado en» en la etiqueta cosida.", busca: ["«Made in» o «Fabricado en»"], donde: "Suele estar en la etiqueta cosida por dentro, en el cuello o en un costado.", nota: "No todas las prendas lo llevan.", filas: ["", "*Made in:", ""] },
  otro: { nombre: "Cosmética y hogar", corto: "Busca «Fabricado en» o «Made in» en el envase.", busca: ["«Fabricado en» o «Made in»"], donde: "Suele estar detrás o debajo, cerca de la dirección de la empresa.", nota: "La dirección de la empresa no dice dónde se ha fabricado.", filas: ["", "", "*Fabricado en:", ""] },
};

// Tipo de etiqueta según las categorías de Open Food Facts. Lo que no se reconoce es «envasado».
export function tipoDe({ base = "food", categorias = "", deRopa = false } = {}) {
  if (deRopa) return "ropa";
  if (base === "beauty" || base === "product") return "otro";
  const c = ` ${String(categorias).toLowerCase().replace(/,/g, " ")} `, hay = (...x) => x.some((t) => c.includes(` en:${t} `));
  if (hay("prepared-meats", "hams", "sausages", "meals", "sandwiches", "canned-foods", "soups")) return "envasado";
  if (hay("eggs", "chicken-eggs", "fresh-eggs")) return "huevos";
  if (hay("fresh-meats", "chickens", "poultries", "beef", "pork", "lamb-meat", "chicken-breasts", "ground-meats", "meats")) return "carne";
  if (hay("fresh-fishes", "fishes", "seafood", "crustaceans", "frozen-seafood", "mollusc", "shrimps")) return "pescado";
  if (hay("milks", "cow-milks", "uht-milks", "fresh-milks")) return "leche";
  if (hay("fresh-fruits", "fresh-vegetables", "apples", "bananas", "potatoes", "tomatoes") && !hay("juices-and-nectars", "canned-vegetables", "frozen-foods", "sauces")) return "fruta";
  return "envasado";
}
const PISTA_A_TIPO = { fresco: "fruta", pescado: "pescado", carne: "carne", huevos: "huevos" };
export const tipoDePista = (pista, id) => (id === "leche" ? "leche" : PISTA_A_TIPO[pista] ?? "envasado");

// Nombre que se enseña de una fuente. Las fotos que nos mandan se suben con el nombre «etiqueta-CÓDIGO.jpg».
export const nombreFuente = (url) => { const u = new URL(url); return /\/etiqueta-[\w-]+\.jpg$/i.test(u.pathname) ? "foto de la etiqueta" : u.hostname.replace(/^www\./, ""); };

// ---------- Dibujos ----------

const NS = "http://www.w3.org/2000/svg";
const s = (etiqueta, attrs, ...hijos) => { const el = document.createElementNS(NS, etiqueta); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); el.append(...hijos); return el; };
const { hoja: OSCURO, gris: GRIS, tomate: TOMATE, blanco: BLANCO, media: MEDIA, tinta: TINTA } = COLORES;
const linea = { fill: "none", stroke: OSCURO, "stroke-width": 3, "stroke-linejoin": "round", "stroke-linecap": "round" };
const SILUETAS = {
  carne: () => [s("rect", { x: 8, y: 52, width: 112, height: 84, rx: 12, ...linea, fill: BLANCO }), s("path", { d: "M26 98c0-20 20-30 40-27s36 8 36 25-18 24-40 23-36-4-36-21Z", ...linea }), s("path", { d: "M44 94c6-8 18-8 26-2", ...linea })],
  pescado: () => [s("path", { d: "M10 94c18-28 54-32 82-6l24-18v48L92 100c-28 26-64 22-82-6Z", ...linea, fill: BLANCO }), s("path", { d: "M32 88h.1M52 76c6 10 6 26 0 36", ...linea })],
  fruta: () => [s("path", { d: "M64 66c-12-10-42-8-42 24 0 26 18 44 30 44 6 0 8-3 12-3s6 3 12 3c12 0 30-18 30-44 0-32-30-34-42-24Z", ...linea, fill: BLANCO }), s("path", { d: "M64 66c0-12 4-20 14-26", ...linea })],
  leche: () => [s("path", { d: "M30 74l14-28h42l14 28v66H30ZM30 74h70M44 46h42v-8H44Z", ...linea, fill: BLANCO }), s("path", { d: "M48 100c8-8 16 8 24 0s10-2 12 0", ...linea })],
  envasado: () => [s("path", { d: "M38 36h52v14c10 6 12 12 12 22v56a10 10 0 0 1-10 10H36a10 10 0 0 1-10-10V72c0-10 2-16 12-22Z", ...linea, fill: BLANCO }), s("path", { d: "M38 50h52M26 84h76M26 116h76", ...linea })],
  ropa: () => [s("path", { d: "M44 38 10 58l14 26 14-6v62h52V78l14 6 14-26-34-20a20 20 0 0 1-40 0Z", ...linea, fill: BLANCO }), s("rect", { x: 54, y: 62, width: 20, height: 14, rx: 2, fill: TOMATE, stroke: OSCURO, "stroke-width": 3 })],
  otro: () => [s("path", { d: "M52 34h24v16H52ZM40 66a16 16 0 0 1 16-16h16a16 16 0 0 1 16 16v64a10 10 0 0 1-10 10H50a10 10 0 0 1-10-10Z", ...linea, fill: BLANCO }), s("path", { d: "M40 82h48M40 116h48", ...linea })],
};
export function dibujo(tipo) {
  const g = GUIAS[tipo], svg = (...x) => s("svg", { viewBox: "0 0 340 176", class: "guia", role: "img", "aria-label": `Dónde mirar: ${g.busca.join(" ")}` }, ...x);
  if (tipo === "huevos") {
    const letra = (x, t, extra = {}) => s("text", { x, y: 98, "font-size": 34, "font-weight": 800, "text-anchor": "middle", fill: OSCURO, ...extra }, t);
    return svg(s("path", { d: "M170 10c60 0 132 46 132 90 0 40-60 66-132 66S38 140 38 100c0-44 72-90 132-90Z", ...linea, fill: BLANCO }),
      s("rect", { x: 118, y: 66, width: 56, height: 42, rx: 8, fill: TOMATE }), letra(100, "1", { fill: MEDIA, "font-weight": 500 }), letra(146, "ES", { fill: TINTA }), letra(228, "00000", { fill: MEDIA, "font-weight": 500 }),
      s("path", { d: "M146 112v12", ...linea }), s("text", { x: 146, y: 145, "font-size": 20, "font-weight": 700, "text-anchor": "middle", fill: OSCURO }, "El país"));
  }
  const alto = 116, paso = alto / g.filas.length, y0 = 22;
  return svg(...SILUETAS[tipo](), s("path", { d: "M126 92h20M138 84l8 8-8 8", ...linea }),
    s("rect", { x: 156, y: 8, width: 178, height: 160, rx: 10, fill: BLANCO, stroke: OSCURO, "stroke-width": 3 }),
    ...g.filas.flatMap((f, i) => {
      const y = y0 + i * paso;
      return f.startsWith("*") ? [s("rect", { x: 164, y: y - 3, width: 162, height: 27, rx: 5, fill: TOMATE }), s("text", { x: 171, y: y + 17, "font-size": 19, "font-weight": 800, fill: TINTA }, `${f.slice(1)} …`)]
        : [s("rect", { x: 170, y: y + 8, width: [120, 146, 96, 132][i % 4], height: 8, rx: 4, fill: GRIS })];
    }),
    // El código de barras y el óvalo, tachados: no dicen el origen.
    s("path", { d: "M172 142v16M177 142v16M184 142v16M188 142v16M195 142v16M202 142v16M206 142v16", stroke: GRIS, "stroke-width": 3 }), s("path", { d: "M168 160l42-20", stroke: OSCURO, "stroke-width": 3, "stroke-linecap": "round" }),
    ...(["ropa", "otro"].includes(tipo) ? [] : [s("ellipse", { cx: 262, cy: 150, rx: 26, ry: 11, fill: "none", stroke: GRIS, "stroke-width": 3 }), s("text", { x: 262, y: 155, "font-size": 13, "font-weight": 700, "text-anchor": "middle", fill: GRIS }, "ES CE"), s("path", { d: "M240 160l44-20", stroke: OSCURO, "stroke-width": 3, "stroke-linecap": "round" })]));
}

// ---------- Foto y envío ----------

// Al volver a dibujarla se quedan fuera la ubicación, la hora y el modelo del móvil, y pesa mucho menos.
export async function prepararFoto(archivo) {
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const escala = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(img.naturalWidth * escala);
    lienzo.height = Math.round(img.naturalHeight * escala);
    lienzo.getContext("2d").drawImage(img, 0, 0, lienzo.width, lienzo.height);
    const blob = await new Promise((ok) => lienzo.toBlob(ok, "image/jpeg", 0.82));
    if (!blob) throw new Error("no se pudo preparar");
    return new File([blob], "etiqueta.jpg", { type: "image/jpeg" });
  } finally { URL.revokeObjectURL(url); }
}

const CORREO = /^[^\s@/?#]+@[^\s@/?#]+\.[^\s@/?#]+$/, CLAVE = /^[a-z0-9]{16,64}$/i;
export const destinoFotos = ({ correo = "", claveFotos = "" } = {}) => (CLAVE.test(claveFotos) ? claveFotos : CORREO.test(correo) ? correo : "");

// Envía un formulario normal a FormSubmit, que lo reenvía por correo y devuelve a la persona a la web.
export function enviarFoto({ destino, foto, asunto, datos, vuelta }) {
  const form = document.createElement("form"), campo = (nombre, valor) => { const i = document.createElement("input"); i.type = "hidden"; i.name = nombre; i.value = valor; form.append(i); };
  form.method = "POST"; form.enctype = "multipart/form-data"; form.action = `https://formsubmit.co/${destino}`; form.hidden = true;
  const fichero = document.createElement("input"), caja = new DataTransfer();
  caja.items.add(foto);
  fichero.type = "file"; fichero.name = "foto"; fichero.files = caja.files;
  form.append(fichero);
  for (const [k, v] of Object.entries({ ...datos, fecha: hoyISO() })) if (v) campo(k, v);
  campo("_subject", asunto); campo("_captcha", "false"); campo("_next", vuelta);
  document.body.append(form);
  form.submit();
}
