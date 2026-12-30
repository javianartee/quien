// Lista de la compra: catálogo de productos, tabla de orígenes y cuentas. Sin pantallas, para poder probarlo aparte.
import { celdas, clave, distancia, enlaceSeguro, hoyISO, leerCodigo, leerEstado, leerFecha, normalizar, paisesDe } from "./nucleo.js";

// Qué se puede esperar de la etiqueta según el tipo de alimento.
export const PISTAS = {
  fresco: "La etiqueta o el cartel tienen que decir el país de origen.",
  pescado: "Si es de cría, la etiqueta dice el país. Si se ha pescado en el mar, dice la zona de pesca.",
  carne: "La etiqueta tiene que decir de dónde es.",
  huevos: "Mira el código impreso en la cáscara: las letras ES significan España.",
  obligado: "La etiqueta tiene que decir de dónde es.",
  libre: "No siempre es obligatorio decirlo. A veces la etiqueta solo dice dónde se ha elaborado o envasado.",
};
// [nombre, tipo de etiqueta, otras formas de llamarlo]
export const PRODUCTOS = [
  ["Aceite de oliva", "obligado", "aceite, aove, aceite virgen extra"], ["Aceitunas", "libre", "olivas, aceituna"], ["Aguacates", "fresco", "aguacate"],
  ["Ajos", "fresco", "ajo, cabeza de ajo"], ["Albaricoques", "fresco", "albaricoque"], ["Alcachofas", "fresco", "alcachofa"], ["Almejas", "pescado", "almeja"],
  ["Almendras", "obligado", "almendra"], ["Anchoas", "libre", "anchoa, anchoas en aceite"], ["Arroz", "libre", ""], ["Atún en lata", "libre", "atun, atun en conserva, bonito"],
  ["Bacalao", "pescado", ""], ["Berenjenas", "fresco", "berenjena"], ["Boquerones", "pescado", "boqueron"], ["Brócoli", "fresco", "brecol"],
  ["Calabacines", "fresco", "calabacin"], ["Calabaza", "fresco", ""], ["Calamares", "pescado", "calamar, chipirones"], ["Carne picada", "carne", "picada"],
  ["Cebollas", "fresco", "cebolla"], ["Cebollino", "fresco", ""], ["Cerezas", "fresco", "cereza, picotas"], ["Champiñones", "fresco", "champiñon, setas"],
  ["Chorizo", "libre", ""], ["Chuletas de cordero", "carne", "cordero, chuletillas"], ["Ciruelas", "fresco", "ciruela"], ["Dorada", "pescado", ""],
  ["Espárragos en conserva", "obligado", "esparragos, esparragos blancos"], ["Espinacas", "fresco", "espinaca"], ["Fresas", "fresco", "fresa, freson, fresones"],
  ["Gambas, gambones y langostinos", "pescado", "gamba, gambas, gambon, gambones, langostino, langostinos, marisco"], ["Garbanzos", "libre", "garbanzo"],
  ["Huevos", "huevos", "huevo"], ["Jamón cocido", "libre", "jamon york, jamon de york, jamon dulce"], ["Jamón serrano", "libre", "jamon, jamon curado"],
  ["Judías blancas", "libre", "alubias, habichuelas, fabes"], ["Judías verdes", "fresco", "judia verde, habichuelas verdes"], ["Judías verdes en conserva", "libre", "judias verdes de bote"],
  ["Kiwis", "fresco", "kiwi"], ["Leche", "obligado", ""], ["Lechuga", "fresco", "cogollos, ensalada"], ["Lentejas", "libre", "lenteja"], ["Limones", "fresco", "limon"],
  ["Lomo de cerdo", "carne", "lomo, cerdo, cinta de lomo, chuletas de cerdo"], ["Lubina", "pescado", ""], ["Macarrones", "libre", "pasta, espaguetis, fideos"],
  ["Mandarinas", "fresco", "mandarina, clementinas"], ["Mango", "fresco", "mangos"], ["Manzanas", "fresco", "manzana"], ["Mejillones", "pescado", "mejillon"], ["Melocotones", "fresco", "melocoton, nectarinas"],
  ["Melón", "fresco", "melones"], ["Merluza", "pescado", "pescadilla"], ["Miel", "obligado", ""], ["Naranjas", "fresco", "naranja"], ["Nueces", "obligado", "nuez"],
  ["Pan de molde", "libre", "pan"], ["Patatas", "fresco", "patata, papas"], ["Pepinos", "fresco", "pepino"], ["Peras", "fresco", "pera"], ["Pimientos", "fresco", "pimiento"],
  ["Piña", "fresco", ""], ["Plátanos", "fresco", "platano, banana, bananas"], ["Pollo", "carne", "pechuga, pechugas de pollo, muslos"], ["Pulpo", "pescado", ""], ["Queso", "libre", ""],
  ["Salmón", "pescado", "salmon fresco"], ["Salmón ahumado", "libre", ""], ["Sandía", "fresco", ""], ["Sardinas", "pescado", "sardina"], ["Ternera", "carne", "filetes de ternera, vacuno, hamburguesas"],
  ["Tomate frito", "libre", "salsa de tomate"], ["Tomates", "fresco", "tomate, tomates cherry"], ["Uvas", "fresco", "uva"], ["Yogures", "libre", "yogur"], ["Zanahorias", "fresco", "zanahoria"],
].map(([nombre, pista, otros]) => ({ id: clave(nombre), nombre, pista, claves: [nombre, ...otros.split(",")].map((x) => clave(x)).filter(Boolean) }));

export const productoDe = (id) => PRODUCTOS.find((p) => p.id === id) ?? null;
// Lo que se escribe a mano y no está en el catálogo también vale: «Sin datos», pero en la lista.
export const nombreDe = (articulo) => productoDe(articulo.id)?.nombre ?? articulo.nombre;

export function buscarProductos(texto, limite = 6) {
  const q = clave(texto);
  if (!q) return [];
  const tolerancia = q.length < 4 ? 0 : q.length < 8 ? 1 : 2;
  return PRODUCTOS.map((p) => {
    let puntos = Infinity;
    for (const k of p.claves) {
      if (k === q) puntos = Math.min(puntos, 0);
      else if (k.startsWith(q)) puntos = Math.min(puntos, 1);
      else if (q.length > 3 && k.includes(q)) puntos = Math.min(puntos, 3);
      else if (tolerancia && distancia(q, k) <= tolerancia) puntos = Math.min(puntos, 4 + distancia(q, k));
    }
    return { p, puntos };
  }).filter((x) => x.puntos < Infinity).sort((a, b) => a.puntos - b.puntos || a.p.nombre.localeCompare(b.p.nombre, "es")).slice(0, limite).map((x) => x.p);
}
// Al pulsar Intro: solo una coincidencia exacta se convierte en un producto del catálogo.
export function interpretar(texto) {
  const nombre = texto.trim().replace(/\s+/g, " ").slice(0, 40), q = clave(nombre);
  if (!q) return null;
  const p = PRODUCTOS.find((x) => x.claves.includes(q));
  return p ? { id: p.id } : { id: `x-${q}`, nombre: nombre[0].toUpperCase() + nombre.slice(1) };
}
// «gambas, jamón y manzanas» son tres artículos.
export const separarArticulos = (texto) => {
  const entero = interpretar(texto);
  if (entero && !entero.nombre) return [entero];
  return texto.split(/[,;\n]+|\s+y\s+/i).map(interpretar).filter(Boolean);
};

// ---------- Orígenes ----------

const UE = new Set("Alemania,Austria,Bélgica,Bulgaria,Chequia,Chipre,Croacia,Dinamarca,Eslovaquia,Eslovenia,España,Estonia,Finlandia,Francia,Grecia,Hungría,Irlanda,Italia,Letonia,Lituania,Luxemburgo,Malta,Países Bajos,Polonia,Portugal,Rumanía,Suecia,Unión Europea"
  .split(",").map(clave));
export const PAISES = ["España", "Unión Europea", "Portugal", "Francia", "Italia", "Alemania", "Argentina", "Brasil", "Canadá", "Chile", "China", "Costa Rica", "Ecuador", "Estados Unidos", "Grecia", "India",
  "Irlanda", "Marruecos", "México", "Noruega", "Nueva Zelanda", "Países Bajos", "Perú", "Polonia", "Reino Unido", "Sudáfrica", "Turquía", "Vietnam"];

// ¿Es de ahí? «si», «puede» (la ficha nombra varios países) o «no».
export function esDe(origen, preferido) {
  const partes = origen.split("/").map((x) => clave(x)).filter(Boolean), quiero = clave(preferido);
  if (!partes.length || !quiero) return "no";
  const vale = (x) => x === quiero || (quiero === "unioneuropea" && UE.has(x));
  return partes.every(vale) ? "si" : partes.some(vale) ? "puede" : "no";
}

// origenes.csv: producto, supermercado, articulo, origen, clase, detalle, estado, fuente, fecha.
export function leerOrigenes(texto) {
  const [cabecera, ...resto] = celdas(texto.replace(/^\uFEFF/, "").trimStart());
  const nombres = (cabecera ?? []).map((x) => normalizar(x));
  const faltan = ["producto", "supermercado", "articulo", "origen", "clase", "detalle", "estado", "fuente", "fecha"].filter((c) => !nombres.includes(c));
  if (faltan.length) return { filas: [], error: `Faltan estas columnas: ${faltan.join(", ")}.` };
  const filas = resto.map((v) => Object.fromEntries(nombres.map((c, i) => [c, (v[i] ?? "").trim()]))).map((f) => {
    const fuente = enlaceSeguro(f.fuente), fecha = leerFecha(f.fecha), estado = leerEstado(f.estado);
    // Sin fuente y fecha no se enseña nada; sin «Confirmado», no se enseña el origen.
    if (!clave(f.producto) || !clave(f.supermercado) || !fuente || !fecha || !estado || estado === "no_encontrado") return null;
    if (estado === "confirmado" && !f.origen) return null;
    return { ...f, codigo: f.codigo ? leerCodigo(f.codigo).codigo ?? "" : "", producto: clave(f.producto), origen: estado === "confirmado" ? f.origen : "", clase: normalizar(f.clase), alcance: normalizar(f.alcance), fuente, fecha };
  }).filter(Boolean);
  return { filas, error: "" };
}

// Qué producto de los nuestros es uno escaneado, por sus categorías en la base abierta. Solo si está sin transformar.
const TRANSFORMADO = /(?:juices|nectars|jams|meals|sausages|hams|prepar|breaded|nugget|cooked|canned|dessert|snack|sauce|spread|plant-based-milk|milk-substitute|milk-powder|condensed|flavou?red|dehydrated|dried|soup|sandwich|salad|broth|burger|biscuit|cake|egg-white|omelette|mayonnaise|pastr)/;
const CATEGORIAS = [["Leche", /^en:(?:milks|cow-milks)$/], ["Aceite de oliva", /^en:olive-oils$/], ["Huevos", /^en:(?:chicken-eggs|eggs|fresh-eggs)$/],
  ["Pollo", /^en:(?:chicken-breasts|raw-chicken[a-z-]*|chickens|chicken-thighs|chicken-legs)$/], ["Ternera", /^en:(?:beef|beef-meat|veal-meat|ground-beef)$/], ["Lomo de cerdo", /^en:(?:pork|pork-meat|pork-loins?)$/],
  ["Naranjas", /^en:oranges$/], ["Mandarinas", /^en:(?:mandarin-oranges|tangerines|clementines)$/], ["Limones", /^en:lemons$/]].map(([nombre, patron]) => ({ id: clave(nombre), patron }));
export function tipoProducto(categorias = "") {
  const c = String(categorias).split(", ").filter(Boolean);
  // El aceite cuelga de categorías como «plant-based-foods»; solo importa que ninguna hable de algo ya elaborado.
  return c.some((x) => TRANSFORMADO.test(x)) ? "" : CATEGORIAS.find(({ patron }) => c.some((x) => patron.test(x)))?.id ?? "";
}

export const DIAS_VIGENTE = 90;
export const esAntiguo = (fecha) => (Date.parse(hoyISO()) - Date.parse(fecha)) / 864e5 > DIAS_VIGENTE;

// ---------- De dónde viene un producto escaneado ----------

const enumerar = (l) => (l.length < 2 ? l.join("") : l.length > 3 ? "Varios países" : `${l.slice(0, -1).join(", ")} y ${l.at(-1)}`);
// Se queda con lo más fiable: lo que tú apuntaste, la ficha del súper, lo anotado en la base abierta, lo que la cadena dice de todo ese producto y, al final, dónde se elabora.
// «sabido»: se conoce el origen. «parcial»: solo dónde se elabora o envasa, que no es lo mismo. «nada»: no se sabe.
export function procedencia({ origen = null, tabla = null, propio = null, marca = null, general = null, comida = true }) {
  const viene = "El producto viene de", anotado = origen?.procede ?? {}, { paises = [], escrito = "", pone = "", dudas = [] } = anotado;
  if (propio) return { tipo: "sabido", titulo: comida ? viene : "Se fabrica en", valor: propio.origen, estado: "propio", fecha: propio.fecha };
  if (tabla?.origen) {
    const dichos = tabla.origen.split("/").map((x) => clave(x));
    const base = { valor: tabla.origen.replace(/\s*\/\s*/g, " o "), estado: "confirmado", fuente: tabla.fuente, fecha: tabla.fecha, detalle: tabla.detalle,
      choque: !tabla.clase && comida && paises.length && !paises.some((x) => dichos.includes(clave(x))) ? enumerar(paises) : "" };
    return tabla.clase === "zona" ? { ...base, tipo: "sabido", titulo: "Se ha pescado en" } : tabla.clase ? { ...base, tipo: "parcial", titulo: "Elaborado en" } : { ...base, tipo: "sabido", titulo: viene };
  }
  const paisesFab = origen?.fabricado ? paisesDe(origen.fabricado) : [], plantas = [...new Set((origen?.plantas ?? []).map((p) => p.pais))];
  const hecho = paisesFab.length ? enumerar(paisesFab) : origen?.fabricado || enumerar(plantas) || enumerar(anotado.hechos ?? []);
  if (comida && (paises.length || escrito || anotado.varios)) {
    const todos = [...paises, ...dudas], valor = anotado.varios ? "Varios sitios" : dudas.length ? todos.join(" o ") : enumerar(paises) || escrito;
    return { tipo: "sabido", titulo: anotado.varios ? "Sus ingredientes vienen de" : anotado.de ? `${anotado.de} ${anotado.plural ? "vienen" : "viene"} de` : anotado.materia ? (anotado.enIngredientes ? "Un ingrediente viene de" : "La materia prima viene de") : viene,
      valor, estado: "sin_verificar", hecho: hecho && clave(hecho) !== clave(valor) ? hecho : "", pone,
      detalle: dudas.length ? "Hay dos anotaciones distintas." : paises.length > 3 ? `${paises.join(", ")}.` : paises.length && escrito && clave(escrito) !== clave(valor) && !paisesDe(escrito).length ? `Anotado como: ${escrito}.` : "" };
  }
  if (general?.origen) return { tipo: "sabido", titulo: "Suele venir de", valor: general.origen.replace(/\s*\/\s*/g, " o "), estado: "confirmado", fuente: general.fuente, fecha: general.fecha, detalle: general.detalle, hecho: hecho && clave(hecho) !== clave(general.origen) ? hecho : "", esGeneral: true };
  if (hecho) return { tipo: comida ? "parcial" : "sabido", titulo: comida ? "Elaborado o envasado en" : "Se fabrica en", valor: hecho, estado: "sin_verificar", pone: comida ? pone : "" };
  if (marca?.valor) return { tipo: "parcial", titulo: "La marca se fabrica en", valor: marca.valor, estado: "confirmado", fuente: marca.fuente, fecha: marca.fecha, detalle: "Puede variar según el producto." };
  return { tipo: "nada", titulo: comida ? "¿De dónde viene?" : "¿Dónde se fabrica?", valor: "", estado: "no_encontrado", pone: comida ? pone : "" };
}

// Lo que se sabe de un producto en un supermercado.
export function enSuper(filas, id, supermercado) {
  const de = filas.filter((f) => f.producto === id && clave(f.supermercado) === clave(supermercado));
  // Primero lo último que se ha visto.
  return de.sort((a, b) => (a.propio ? 0 : 1) - (b.propio ? 0 : 1) || b.fecha.localeCompare(a.fecha));
}
// «si», «puede», «otro» (se sabe y no es de ahí) o «nada» (no se sabe). Lo elaborado o la zona de pesca no cuentan como origen elegido.
export function resultado(filas, preferido) {
  const conDato = filas.filter((f) => f.origen);
  if (!conDato.length) return "nada";
  const r = conDato.map((f) => (f.clase ? "no" : esDe(f.origen, preferido)));
  return r.includes("si") ? "si" : r.includes("puede") ? "puede" : "otro";
}

// Opción 1: en qué supermercado hay más artículos de la lista con el origen elegido.
export function clasificar(filas, lista, supermercados, preferido, segundo = "") {
  const todos = supermercados.map((s) => {
    const articulos = lista.map((a) => {
      const de = enSuper(filas, a.id, s), r = resultado(de, preferido);
      return { ...a, r, segundo: r !== "si" && segundo ? resultado(de, segundo) === "si" : false, filas: de };
    });
    const cuenta = (r) => articulos.filter((x) => x.r === r).length;
    return { supermercado: s, articulos, si: cuenta("si"), puede: cuenta("puede"), otro: cuenta("otro"), nada: cuenta("nada"), conDato: lista.length - cuenta("nada"), segundos: articulos.filter((x) => x.segundo).length };
  });
  const orden = (a, b) => b.si - a.si || b.puede - a.puede || b.segundos - a.segundos || a.nada - b.nada || a.supermercado.localeCompare(b.supermercado, "es");
  // Con menos de la mitad de los artículos no se puede dar un porcentaje justo.
  const basta = (x) => x.conDato > 0 && x.conDato * 2 >= lista.length;
  return { con: todos.filter(basta).sort(orden), pocos: todos.filter((x) => !basta(x) && x.conDato > 0).sort(orden), sin: todos.filter((x) => x.conDato === 0).map((x) => x.supermercado) };
}
export const porcentaje = (n, total) => Math.round((n / total) * 100);
