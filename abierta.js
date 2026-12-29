// Cuando una marca no está en la tabla propia, se pregunta a Wikidata de quién es.
// Wikidata la edita cualquiera: lo que sale de aquí se enseña siempre como «Sin verificar».
import { claveMarca, normalizar } from "./nucleo.js";

const API = "https://www.wikidata.org/w/api.php";
export const paginaWikidata = (id) => `https://www.wikidata.org/wiki/${id}`;

async function pedir(datos) {
  const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 7000);
  try {
    const q = new URLSearchParams({ format: "json", formatversion: "2", origin: "*", ...datos });
    // Wikimedia pide que cada aplicación diga quién es.
    const r = await fetch(`${API}?${q}`, { signal: corte.signal, headers: { "Api-User-Agent": `QuienHayDetras/1.0 (${location.origin}${location.pathname})` } });
    if (!r.ok) throw new Error(`Wikidata ha respondido ${r.status}`);
    const json = await r.json();
    if (json.error) throw new Error(json.error.code);
    return json;
  } finally { clearTimeout(reloj); }
}

// ---------- Reglas para no confundir una marca con otra cosa que se llama igual ----------

const EMPRESA = /\b(marca|marcas|empresa|compania|fabricante|productor|cadena|multinacional|grupo|corporacion|conglomerado|consorcio|cooperativa|cervecera|cerveceria|bodega|brand|company|manufacturer|maker|producer|retailer|chain|multinational|corporation|conglomerate|brewery|subsidiary|filial|group|holding)\b/;
const OTRA_COSA = /\b(music|musica|musical|rock|pop|banda|band|album|cancion|song|film|movie|pelicula|serie|futbol|football|baloncesto|equipo|club|team|ciclista|periodico|newspaper|revista|magazine|television|tv|radio|emisora|videojuegos?|video game|novela|novel|personaje|character|barco|buque|ship|apellido|surname|localidad|municipio|partido|terrorist\w*|edificio|building)\b/;
const NO_DEL_SUPER = /\b(ropa|moda|textil|calzado|zapat\w*|clothing|fashion|apparel|footwear|shoe|automo\w*|coches?|cars?|vehicul\w*|vehicle\w*|motoc\w*|software|informatic\w*|banco|bank\w*|segur\w*|insurance|aeroline\w*|airline|electronic\w*|telefon\w*|telecom\w*|hotel\w*|constru\w*|petrol\w*|muebles|furniture|joyeria|jewel\w*|juguetes?|toy)\b/;
const COMIDA = /\b(aliment\w*|comida|bebidas?|refrescos?|cafe|te|galletas?|chocolates?|cacao|cervezas?|vinos?|aguas?|leche|lacte\w*|yogur\w*|quesos?|snacks?|aperitivos?|dulces?|helados?|cereales?|pastas?|salsas?|conservas?|carnic\w*|embutidos?|panader\w*|food|drinks?|beverage|coffee|tea|biscuits?|cookies?|beer|wine|water|milk|dairy|cheese|candy|confectionery|ice cream|cereals?|sauces?)\b/;
const ACCIONISTA = /\b(fondo|fondos|gestora|gestion de (activos|inversiones)|sociedad de inversion|inversora|investment|asset manage\w*|private equity|capital riesgo|banco|bank)\b/;

const texto = (x) => x?.es?.value ?? x?.mul?.value ?? x?.en?.value ?? "";
// La descripción solo se enseña si está en español.
const enEspanol = (x) => (x?.es && x.es.language === "es" ? x.es.value : "");

// De los resultados de la búsqueda, solo los que se llaman exactamente igual. Mejor por su nombre que por un alias.
export function mismosNombres(json, marca) {
  const k = claveMarca(marca), todos = (json?.search ?? []).filter((x) => /^Q\d+$/.test(x.id ?? ""));
  const nombre = todos.filter((x) => claveMarca(x.label ?? "") === k);
  return (nombre.length ? nombre : todos.filter((x) => claveMarca(x.match?.text ?? "") === k)).slice(0, 5).map((x) => x.id);
}

// Valores vigentes de una propiedad: sin los descartados ni los que tienen fecha de fin.
function vigentes(entidad, propiedad) {
  const s = (entidad.claims?.[propiedad] ?? []).filter((x) => x.rank !== "deprecated" && !x.qualifiers?.P582);
  const preferidos = s.filter((x) => x.rank === "preferred");
  return [...new Set((preferidos.length ? preferidos : s).map((x) => x.mainsnak?.datavalue?.value?.id).filter((id) => id && id !== entidad.id))];
}

// Las fichas que son de una marca o empresa. «base» es el tipo de producto escaneado, si lo hay.
export function marcasPosibles(json, ids, base = "") {
  const lista = ids.map((id) => json?.entities?.[id]).filter((e) => e && !("missing" in e)).map((e) => {
    const d = normalizar(texto(e.descriptions));
    const relacion = ["P749", "P127", "P176"].find((p) => vigentes(e, p).length);
    return { id: e.id, nombre: texto(e.labels), descripcion: enEspanol(e.descriptions), d, relacion, duenos: relacion ? vigentes(e, relacion) : [] };
  }).filter((x) => EMPRESA.test(x.d) && !OTRA_COSA.test(x.d) && !(base && NO_DEL_SUPER.test(x.d)));
  const comida = lista.filter((x) => COMIDA.test(x.d));
  return base === "food" && lista.length > 1 && comida.length ? comida : lista;
}

// Los dueños que son empresas. Los fondos y bancos que solo tienen acciones no cuentan como grupo.
export function gruposDe(json, ids) {
  const e = ids.map((id) => json?.entities?.[id]).filter(Boolean)
    .map((x) => ({ id: x.id, nombre: texto(x.labels), descripcion: enEspanol(x.descriptions), d: normalizar(texto(x.descriptions)) }))
    .filter((x) => x.nombre && EMPRESA.test(x.d) && !ACCIONISTA.test(x.d) && !OTRA_COSA.test(x.d));
  return e.length > 2 ? [] : e;
}

// ---------- Consulta completa ----------

const recordadas = new Map();
// Devuelve { tipo: "grupo" | "sin-grupo" | "varias" | "nada" | "error", … }
export async function preguntarGrupo(marca, { base = "", id = "" } = {}) {
  const k = [claveMarca(marca), base, id].join("|");
  if (!recordadas.has(k)) {
    const p = consultar(marca, base, id).catch((e) => { recordadas.delete(k); console.warn("Wikidata no ha respondido.", e.message); return { tipo: "error" }; });
    recordadas.set(k, p);
  }
  return recordadas.get(k);
}
async function consultar(marca, base, id) {
  const ids = /^Q\d+$/.test(id) ? [id] : claveMarca(marca).length < 2 ? []
    : mismosNombres(await pedir({ action: "wbsearchentities", search: marca, language: "es", uselang: "es", type: "item", limit: "10" }), marca);
  if (!ids.length) return { tipo: "nada" };
  const idiomas = { languages: "es|en|mul", languagefallback: "1" };
  const posibles = marcasPosibles(await pedir({ action: "wbgetentities", ids: ids.join("|"), props: "labels|descriptions|claims", ...idiomas }), ids, base);
  if (!posibles.length) return { tipo: "nada" };
  if (posibles.length > 1) return { tipo: "varias", posibles };
  const [marcaW] = posibles;
  if (!marcaW.duenos.length || marcaW.duenos.length > 6) return { tipo: "sin-grupo", marca: marcaW };
  const grupos = gruposDe(await pedir({ action: "wbgetentities", ids: marcaW.duenos.join("|"), props: "labels|descriptions", ...idiomas }), marcaW.duenos);
  return grupos.length ? { tipo: "grupo", marca: marcaW, grupos, relacion: marcaW.relacion } : { tipo: "sin-grupo", marca: marcaW };
}
