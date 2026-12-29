// Las fibras de la ropa: qué son, cómo se portan y cómo se leen en una etiqueta. Sin nada visual.
// Las notas van de 1 (poco) a 4 (mucho) y salen de la tabla de SQA. Lo que ninguna fuente dice se queda vacío.

export const FECHA_FIBRAS = "2026-12-29";
export const FUENTES_FIBRAS = {
  sqa: ["SQA, organismo público de títulos de Escocia", "https://www.sqa.org.uk/sqa/files_ccc/fashion-textile-technology-fabric-properties.pdf"],
  threads: ["Threads, revista de costura", "https://images.threadsmagazine.com/app/uploads/2013/08/15140123/Pages-from-Fabric_Selection_Secrets-1.pdf"],
  coats: ["Coats, fabricante de hilos", "https://coats.com/es/information-hub/know-about-textile-fibres"],
  idaho: ["Universidad de Idaho", "https://objects.lib.uidaho.edu/uiext/uiext28077.pdf"],
  bbva: ["BBVA, guía de fibras", "https://www.bbva.com/es/sostenibilidad/guia-definitiva-sobre-las-fibras-de-la-ropa/"],
  norma: ["Reglamento (UE) 1007/2011", "https://eur-lex.europa.eu/eli/reg/2011/1007/oj/spa"],
};
export const TIPOS = {
  vegetal: "Natural, de una planta",
  animal: "Natural, de un animal",
  celulosa: "Artificial, hecha con celulosa de plantas",
  sintetica: "Sintética, hecha con derivados del petróleo",
};

// abriga, transpira, absorbe, arrugas (resistencia a arrugarse), aguanta: de 1 a 4.
// bolitas y encoge: si, algo, no. lavado: del más delicado (3) al menos (1). plancha: 1 baja, 2 media, 3 alta.
export const FIBRAS = {
  algodon: { nombre: "Algodón", tipo: "vegetal", abriga: 2, transpira: 4, absorbe: 4, arrugas: 1, aguanta: 3, bolitas: "no", encoge: "si", lavado: 1, plancha: 3,
    otros: "cotton coton cotone algodao baumwolle katoen coto kotoa bomuld bomull bawelna", fuentes: ["sqa", "threads"] },
  poliester: { nombre: "Poliéster", tipo: "sintetica", abriga: 2, transpira: 1, absorbe: 1, arrugas: 4, aguanta: 4, bolitas: "si", encoge: "no", lavado: 1, plancha: 1,
    nota: "Coge electricidad estática.", otros: "polyester poliestere polyesteri poliesteri polyesther poliestre", fuentes: ["sqa", "threads"] },
  lana: { nombre: "Lana", tipo: "animal", abriga: 4, transpira: 3, absorbe: 4, arrugas: 4, aguanta: 4, bolitas: "algo", encoge: "si", lavado: 3, plancha: 2,
    nota: "Atrae a las polillas.", otros: "wool laine wolle schurwolle wol llana merino merina vlna", fuentes: ["sqa", "threads", "coats"] },
  acrilico: { nombre: "Acrílico", tipo: "sintetica", abriga: 4, transpira: 1, absorbe: 2, arrugas: 3, aguanta: 3, bolitas: "si", encoge: "no", lavado: 1, plancha: 2,
    nota: "Imita el tacto de la lana.", otros: "acrylic acrylique acrilica acryl polyacryl polyacrylic acrilic poliacrilico poliacrilica", fuentes: ["sqa", "threads", "coats"] },
  poliamida: { nombre: "Poliamida (nailon)", corto: "Poliamida", tipo: "sintetica", abriga: 2, transpira: 1, absorbe: 1, arrugas: 4, aguanta: 4, bolitas: "si", encoge: "no", lavado: 1, plancha: 1,
    nota: "Muy resistente al roce.", otros: "nylon polyamide polyamid poliammide nailon nilon", fuentes: ["sqa", "threads", "coats"] },
  viscosa: { nombre: "Viscosa (rayón)", corto: "Viscosa", tipo: "celulosa", abriga: 2, transpira: 4, absorbe: 4, arrugas: 2, aguanta: 2, bolitas: "no", encoge: "si", lavado: 2, plancha: 3,
    nota: "Mojada pierde fuerza: no la retuerzas.", otros: "viscose viskose rayon rayonne", fuentes: ["sqa", "threads", "coats"] },
  elastano: { nombre: "Elastano (licra)", corto: "Elastano", tipo: "sintetica", plancha: 2, lavado: 1,
    nota: "Hace que la prenda dé de sí y recupere la forma. Con mucho calor pierde elasticidad.", otros: "elastane elasthanne elasthan elastan elastam spandex lycra licra elastana", fuentes: ["coats"] },
  lino: { nombre: "Lino", tipo: "vegetal", abriga: 1, transpira: 4, absorbe: 4, arrugas: 1, aguanta: 4, bolitas: "no", encoge: "si", lavado: 1, plancha: 3,
    nota: "Fresco: deja escapar bien el calor.", otros: "linen lin leinen linho lli flax vlas", fuentes: ["sqa", "threads", "coats"] },
  seda: { nombre: "Seda", tipo: "animal", abriga: 4, absorbe: 3, arrugas: 2, aguanta: 2, bolitas: "no", encoge: "si", lavado: 3, plancha: 2,
    nota: "Mojada pierde algo de fuerza.", otros: "silk soie seide seta zijde", fuentes: ["sqa", "threads", "coats"] },
  lyocell: { nombre: "Lyocell (Tencel)", corto: "Lyocell", tipo: "celulosa", abriga: 3, transpira: 4, absorbe: 4, arrugas: 3, aguanta: 4,
    otros: "liocel tencel", fuentes: ["sqa", "bbva"] },
  modal: { nombre: "Modal", tipo: "celulosa", otros: "", fuentes: ["bbva"] },
  acetato: { nombre: "Acetato", tipo: "celulosa", abriga: 2, transpira: 1, absorbe: 2, arrugas: 2, aguanta: 1, bolitas: "no", encoge: "no", lavado: 4, plancha: 1,
    otros: "acetate acetat triacetato", fuentes: ["sqa", "threads"] },
  cachemira: { nombre: "Cachemira", tipo: "animal", comoLana: true, lavado: 3, nota: "Es pelo de animal: por prudencia, trátala como la lana.", otros: "cashmere cachemire kaschmir cachemir kashmir", fuentes: ["bbva"] },
  alpaca: { nombre: "Alpaca", tipo: "animal", comoLana: true, lavado: 3, nota: "Es pelo de animal: por prudencia, trátala como la lana.", otros: "alpaga alpaka", fuentes: ["norma"] },
  mohair: { nombre: "Mohair", tipo: "animal", comoLana: true, lavado: 3, nota: "Es pelo de animal: por prudencia, trátala como la lana.", otros: "", fuentes: ["norma"] },
  angora: { nombre: "Angora", tipo: "animal", comoLana: true, lavado: 3, nota: "Es pelo de animal: por prudencia, trátala como la lana.", otros: "", fuentes: ["norma"] },
  otras: { nombre: "Otras fibras", tipo: "", nota: "La norma permite agrupar así las que pesan muy poco.", otros: "", fuentes: ["norma"] },
};
export const nombreCorto = (id) => FIBRAS[id]?.corto ?? FIBRAS[id]?.nombre ?? "";

// ---------- Leer el texto de una etiqueta o de un anuncio ----------

const PALABRAS = new Map();
for (const [id, f] of Object.entries(FIBRAS)) for (const p of [id, ...f.otros.split(" ")]) if (p) PALABRAS.set(p, id);
PALABRAS.set("tacto", ""); // que «tacto lana» no cuente
const PARTES = { exterior: "Tejido principal", principal: "Tejido principal", shell: "Tejido principal", outershell: "Tejido principal", cuerpo: "Tejido principal", tejido: "Tejido principal",
  forro: "Forro", lining: "Forro", doublure: "Forro", fodera: "Forro", relleno: "Relleno", filling: "Relleno", padding: "Relleno" };
const numero = (t) => Number(t.replace(",", "."));

// Devuelve las partes de la prenda: [{ nombre, fibras: [{ id, pct, texto }] }]. Nunca inventa: lo que no reconoce va con id "".
export function leerEtiqueta(texto) {
  const limpio = String(texto ?? "").replace(/(\d)\s*[.,]\s*(\d+)(?=\s*%)/g, "$1.$2").toLowerCase()
    .normalize("NFD").replace(/\p{M}/gu, "").replace(/por\s*cien(to)?|por\s*100/g, "%")
    .replace(/otr[ao]s\s+(fibras|materiales)|other\s+fib(re|er)s/g, " otras ");
  const piezas = [];
  for (const m of limpio.matchAll(/(\d{1,3}(?:\.\d+)?)\s*%|\p{L}+/gu)) {
    if (m[1]) { const pct = numero(m[1]); if (pct > 0 && pct <= 100) piezas.push({ pct }); }
    else if (PALABRAS.get(m[0])) piezas.push({ fibra: PALABRAS.get(m[0]) });
    else if (Object.hasOwn(PARTES, m[0])) piezas.push({ parte: PARTES[m[0]] });
    else if (m[0].length > 2) piezas.push({ palabra: m[0] });
  }
  const primera = piezas.find((p) => p.pct || p.fibra);
  if (!primera || !piezas.some((p) => p.fibra) || !piezas.some((p) => p.pct)) return [];
  const antes = !primera.pct && detrasDelNumero(piezas) === 0; // «Lana 50%» en vez de «50% lana»

  const bloques = [];
  let bloque = { nombre: "", fibras: [] };
  const cerrar = (nombre = "") => { if (bloque.fibras.length) bloques.push(bloque); bloque = { nombre, fibras: [] }; };
  const anadir = (id, pct, palabra = "") => {
    if (suma(bloque.fibras) + pct > 100.5 || (id && bloque.fibras.some((f) => f.id === id))) cerrar(bloque.nombre);
    bloque.fibras.push({ id, pct, texto: palabra });
    if (Math.abs(suma(bloque.fibras) - 100) < 0.05) cerrar();
  };
  piezas.forEach((p, i) => {
    if (p.parte) return void (bloque.fibras.length ? cerrar(p.parte) : (bloque.nombre = p.parte));
    if (!p.pct) return;
    const paso = antes ? -1 : 1;
    let id = "", palabra = "";
    for (let j = i + paso; piezas[j] && !piezas[j].pct && !piezas[j].parte; j += paso) {
      if (piezas[j].fibra) { id = piezas[j].fibra; break; }
      palabra ||= piezas[j].palabra ?? "";
    }
    anadir(id, p.pct, id ? "" : palabra);
  });
  cerrar();

  // Los anuncios repiten la composición y las etiquetas la traen en muchos idiomas: se queda la completa y sin repetir.
  const completa = (b) => b.fibras.every((f) => f.id) && Math.abs(suma(b.fibras) - 100) < 1.5;
  const buenos = bloques.some(completa) ? bloques.filter(completa) : bloques.sort((a, b) => conocido(b) - conocido(a)).slice(0, 1);
  const vistos = new Set();
  return buenos.filter((b) => {
    const k = b.fibras.map((f) => `${f.id}${f.pct}`).sort().join(), propia = b.nombre && b.nombre !== "Tejido principal" ? b.nombre + k : k;
    if (vistos.has(propia)) return false;
    vistos.add(propia).add(k);
    return true;
  }).slice(0, 4).map((b, i) => ({ nombre: b.nombre === "Tejido principal" ? "" : b.nombre || (i ? "Otra parte" : ""), fibras: ordenar(b.fibras) }));
}
const detrasDelNumero = (piezas) => piezas.filter((p, i) => p.pct && piezas[i + 1]?.fibra && !piezas.slice(i + 1).some((q, j) => q.pct && j === 1 && piezas[i + 1].fibra)).length;
const conocido = (b) => suma(b.fibras.filter((f) => f.id));
export const suma = (fibras) => Math.round(fibras.reduce((t, f) => t + (Number(f.pct) || 0), 0) * 10) / 10;
export const ordenar = (fibras) => [...fibras].sort((a, b) => b.pct - a.pct);

// La composición viaja en la dirección de la web: «lana-50_algodon-32».
export const escribirComposicion = (fibras) => fibras.map((f) => `${f.id}-${f.pct}`).join("_");
export function leerComposicion(texto) {
  const fibras = [];
  for (const trozo of String(texto ?? "").split("_")) {
    const m = trozo.match(/^([a-z]+)-(\d{1,3}(?:\.\d+)?)$/);
    if (m && Object.hasOwn(FIBRAS, m[1]) && Number(m[2]) > 0 && !fibras.some((f) => f.id === m[1])) fibras.push({ id: m[1], pct: Number(m[2]) });
  }
  return suma(fibras) <= 101 ? ordenar(fibras).slice(0, 8) : [];
}

// ---------- Qué esperar de la mezcla ----------

// Media según el peso de cada fibra. Solo si se conoce el dato de casi toda la prenda.
export function media(fibras, propiedad) {
  const con = fibras.filter((f) => FIBRAS[f.id]?.[propiedad]);
  if (suma(con) < 80) return null;
  return Math.min(4, Math.max(1, Math.round(con.reduce((t, f) => t + FIBRAS[f.id][propiedad] * f.pct, 0) / suma(con))));
}
const lista = (ids) => ids.map((id) => nombreCorto(id).toLowerCase()).join(", ").replace(/, ([^,]+)$/, " y $1");
const mayoria = (fibras, prueba) => fibras.filter((f) => f.pct >= 5 && prueba(FIBRAS[f.id]));
const verbo = (ids, uno, varios) => (ids.length > 1 ? varios : uno);

export function valorar(fibras) {
  const ESCALA = { abriga: ["Poco", "Algo", "Bastante", "Mucho"], transpira: ["Poco", "Algo", "Bastante", "Mucho"], absorbe: ["Poco", "Algo", "Bastante", "Mucho"], arrugas: ["Mucho", "Bastante", "Poco", "Casi nada"] };
  const r = [["¿Abriga?", "abriga"], ["¿Transpira?", "transpira"], ["¿Absorbe el sudor?", "absorbe"], ["¿Se arruga?", "arrugas"]]
    .map(([pregunta, p]) => { const n = media(fibras, p); return { pregunta, nivel: p === "arrugas" && n ? 5 - n : n, respuesta: n ? ESCALA[p][n - 1] : "" }; });
  const ids = (l) => l.map((f) => f.id);

  const bolas = ids(mayoria(fibras, (f) => f.bolitas === "si")), algo = ids(mayoria(fibras, (f) => f.bolitas === "algo"));
  const sinBolas = suma(mayoria(fibras, (f) => f.bolitas === "no")) >= 95;
  r.push({ pregunta: "¿Hace bolitas?", respuesta: bolas.length ? "Puede hacerlas" : algo.length ? "Alguna" : sinBolas ? "No suele" : "",
    motivo: bolas.length ? `${verbo(bolas, "Suele", "Suelen")} hacerlas: ${lista(bolas)}.` : "" });
  const encoge = ids(mayoria(fibras, (f) => f.encoge === "si")), noEncoge = suma(mayoria(fibras, (f) => f.encoge === "no")) >= 95;
  r.push({ pregunta: "¿Encoge?", respuesta: encoge.length ? "Puede encoger" : noEncoge ? "No suele" : "", motivo: encoge.length ? `Sobre todo ${lista(encoge)}, con agua caliente o secadora.` : "" });
  return r;
}

// Una mezcla se cuida como la más delicada de sus fibras.
export function cuidados(fibras) {
  const con = fibras.map((f) => ({ ...f, ...FIBRAS[f.id], id: f.id }));
  const delicado = Math.max(0, ...con.map((f) => f.lavado ?? 0)), plancha = Math.min(9, ...con.map((f) => f.plancha ?? 9));
  const por = (l) => lista(l.map((f) => f.id));
  const manda = con.filter((f) => f.lavado === delicado), calor = con.filter((f) => f.plancha === plancha);
  const sola = fibras.length === 1;
  // Si falta el dato de una parte importante de la prenda, no se da por buena la respuesta más despreocupada.
  const falta = (p) => con.some((f) => f.pct >= 5 && !f[p] && f.id !== "otras");
  const lavado = { 4: "Mejor en la tintorería", 3: "A mano con agua templada, o en seco", 2: "En lavadora, con un programa suave", 1: "Suele poder ir a la lavadora" }[delicado];
  return {
    lavado: lavado && !(delicado < 3 && falta("lavado")) ? { texto: lavado, motivo: sola || delicado < 2 ? "" : `${manda.length > 1 ? "Mandan las fibras más delicadas" : "Manda la fibra más delicada"}: ${por(manda)}.` } : null,
    plancha: plancha < 9 && !(plancha > 1 && falta("plancha")) ? { texto: ["", "Baja", "Media", "Alta, con vapor"][plancha], motivo: sola ? "" : `${calor.length > 1 ? "Son las que menos calor aguantan" : "Es la que menos calor aguanta"}: ${por(calor)}.` } : null,
    lejia: con.some((f) => f.id === "lana" || f.id === "seda" || f.comoLana),
  };
}
export function resumenTipos(fibras) {
  const t = {};
  for (const f of fibras) { const k = { vegetal: "natural", animal: "natural", celulosa: "artificial", sintetica: "sintética" }[FIBRAS[f.id].tipo] ?? "sin concretar"; t[k] = Math.round(((t[k] ?? 0) + f.pct) * 10) / 10; }
  return Object.entries(t).sort((a, b) => b[1] - a[1]);
}
export const numeroES = (n) => String(n).replace(".", ",");
