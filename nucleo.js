// Reglas de la aplicación, sin nada visual. Las usan la web y el editor.

export const ESTADOS = {
  confirmado: "Confirmado",
  no_publica: "La empresa no lo publica",
  no_encontrado: "No lo hemos encontrado",
};

// ---------- Texto ----------

// "Brumeña (EJEMPLO)" -> "brumena"
export function normalizar(texto) {
  return String(texto ?? "")
    .replace(/\(\s*ejemplo\s*\)/gi, " ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/&/g, " y ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
export const clave = (texto) => normalizar(texto).replace(/ /g, "");

export const esEjemplo = (marca) => /\(\s*ejemplo\s*\)/i.test(marca ?? "");
export const nombreVisible = (marca) =>
  String(marca ?? "").replace(/\s*\(\s*ejemplo\s*\)\s*/gi, " ").trim();

// Número de letras cambiadas, sobrantes, ausentes o intercambiadas.
export function distancia(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const coste = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + coste);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

// Busca por nombre de marca. "aproximado" indica que hubo que tolerar una errata.
// Otras formas de escribir una marca, ya sin espacios ni tildes.
const OTRA_FORMA = { headandshoulders: "headyshoulders", headshoulders: "headyshoulders", hys: "headyshoulders", hs: "headyshoulders", johnsonsbaby: "johnsons",
  maybellinenewyork: "maybelline", handm: "hym", hm: "hym", canda: "cya", ca: "cya", pullandbear: "pullybear", jackandjones: "jackyjones", andotherstories: "yotherstories", otherstories: "yotherstories", tnf: "thenorthface", garnierfructis: "garnier", fructis: "garnier", elseve: "elvive", lorealelvive: "elvive", lorealpariselvive: "elvive", dovemencare: "dove", dovemenycare: "dove", niveamen: "nivea", niveasun: "nivea", sanexmen: "sanex" };
export const claveMarca = (texto) => { const k = clave(texto); return Object.hasOwn(OTRA_FORMA, k) ? OTRA_FORMA[k] : k; };

export function buscarMarcas(consulta, filas, limite = 12) {
  const q = claveMarca(consulta);
  if (!q) return [];
  const tolerancia = q.length < 4 ? 0 : q.length < 8 ? 1 : 2;
  const hallazgos = [];
  for (const fila of filas) {
    const k = clave(fila.marca);
    if (!k) continue;
    let puntos = null;
    if (k === q) puntos = 0;
    else if (k.startsWith(q)) puntos = 1;
    else if (normalizar(fila.marca).split(" ").some((p) => p.startsWith(q))) puntos = 2;
    else if (q.length >= 3 && k.includes(q)) puntos = 3;
    else if (tolerancia) {
      let menor = distancia(q, k);
      // También mientras se escribe: compara con el principio del nombre.
      for (let n = q.length - 1; n <= q.length + 1 && n < k.length; n++) {
        menor = Math.min(menor, distancia(q, k.slice(0, n)));
      }
      if (menor <= tolerancia) puntos = 10 + menor;
    }
    if (puntos !== null) hallazgos.push({ fila, puntos, aproximado: puntos >= 10 });
  }
  return hallazgos
    .sort((a, b) => a.puntos - b.puntos || a.fila.marca.localeCompare(b.fila.marca, "es"))
    .slice(0, limite);
}

// ---------- Códigos de barras ----------

export function digitoControlCorrecto(codigo) {
  const n = [...codigo].map(Number);
  const control = n.pop();
  const suma = n.reverse().reduce((s, x, i) => s + x * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (suma % 10)) % 10 === control;
}

// Devuelve { codigo } o { error }. No interpreta el prefijo: no indica el origen.
export function leerCodigo(texto) {
  const codigo = String(texto ?? "").replace(/[\s.-]/g, "");
  if (!codigo) return { error: "Escribe los números que hay debajo de las barras." };
  if (!/^\d+$/.test(codigo)) return { error: "El código solo lleva números." };
  if (![8, 12, 13].includes(codigo.length)) {
    return { error: `Has escrito ${codigo.length} ${codigo.length === 1 ? "número" : "números"}. El código suele tener 13, y en envases pequeños 8.` };
  }
  if (!digitoControlCorrecto(codigo)) {
    return { error: "Hay algún número cambiado. Compáralo con el envase." };
  }
  // Los códigos de 12 cifras son los mismos con un cero delante.
  return { codigo: codigo.length === 12 ? "0" + codigo : codigo };
}

// ---------- Fechas y enlaces ----------

// Acepta 2026-12-22 y 22/12/2026. Devuelve siempre 2026-12-22, o "" si no es válida.
export function leerFecha(texto) {
  const t = String(texto ?? "").trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  let a, mes, d;
  if (m) [, a, mes, d] = m;
  else if ((m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/))) [, d, mes, a] = m;
  else return "";
  const f = new Date(Date.UTC(+a, +mes - 1, +d));
  if (f.getUTCMonth() !== +mes - 1 || f.getUTCDate() !== +d) return "";
  return f.toISOString().slice(0, 10);
}
export function fechaLarga(iso) {
  return new Date(iso + "T12:00:00Z").toLocaleDateString("es-ES", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
}
export function hoyISO(f = new Date()) {
  return [f.getFullYear(), String(f.getMonth() + 1).padStart(2, "0"), String(f.getDate()).padStart(2, "0")].join("-");
}
export function enlaceSeguro(texto) {
  try {
    const u = new URL(String(texto ?? "").trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
  } catch { return ""; }
}

export function enlaceWikipedia(texto) {
  const u = enlaceSeguro(texto);
  return u && /^https:\/\/([a-z-]+\.)?wikipedia\.org$/.test(new URL(u).origin) ? u : "";
}

// ---------- Tabla y CSV ----------

export const COLUMNAS = [
  "marca", "grupo", "pais_sede", "fabricante", "estado", "fuente", "fecha",
  // Opcionales. Lugar de fabricación, y datos con otro estado, fuente o fecha.
  "fabricado_en",
  "sede_estado", "sede_fuente", "sede_fecha",
  "fabricante_estado", "fabricante_fuente", "fabricante_fecha",
  "fabricado_estado", "fabricado_fuente", "fabricado_fecha",
  // Opcionales: quién dirige la empresa y con qué cargo.
  "directivo", "directivo_cargo", "directivo_estado", "directivo_fuente", "directivo_fecha",
  // Opcionales: su nacionalidad y la página que lo dice.
  "directivo_nacionalidad", "directivo_nacionalidad_fuente",
  // Opcionales: cuándo y dónde nació, y la página que lo dice.
  "directivo_nacimiento", "directivo_lugar_nacimiento", "directivo_nacimiento_fuente",
  // Opcionales: ciudad de la sede y su comunidad autónoma o región. Las respalda la fuente de la sede.
  "sede_ciudad", "sede_region",
  // Opcional: artículo de Wikipedia sobre la empresa.
  "wikipedia",
  // Opcionales: «Ropa» para las marcas y tiendas de moda; quién es el dueño de la empresa; y cuánta gente compra en ella en España.
  "seccion", "propietario", "propietario_fuente", "compradores", "compradores_fuente",
];
export const OBLIGATORIAS = COLUMNAS.slice(0, 7);

const OTROS_NOMBRES = {
  pais: "pais_sede", sede: "pais_sede", pais_de_la_sede: "pais_sede",
  enlace: "fuente", enlace_a_la_fuente: "fuente", enlace_fuente: "fuente", url: "fuente",
  fecha_de_comprobacion: "fecha", fecha_comprobacion: "fecha",
};

export function leerEstado(texto) {
  const k = normalizar(texto);
  if (k === "confirmado") return "confirmado";
  if (["la empresa no lo publica", "no lo publica", "no publica"].includes(k)) return "no_publica";
  if (["no lo hemos encontrado", "no encontrado"].includes(k)) return "no_encontrado";
  return "";
}

// Excel en español suele guardar en otra codificación: se prueban las dos.
export function decodificar(bytes) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { return new TextDecoder("windows-1252").decode(bytes); }
}

export function celdas(texto) {
  const primera = texto.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, "");
  const sep = [";", ",", "\t"].sort((a, b) => primera.split(b).length - primera.split(a).length)[0];
  const filas = [];
  let fila = [], c = "", comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const x = texto[i];
    if (comillas) {
      if (x === '"' && texto[i + 1] === '"') { c += '"'; i++; }
      else if (x === '"') comillas = false;
      else c += x;
    } else if (x === '"' && c === "") comillas = true;
    else if (x === sep) { fila.push(c); c = ""; }
    else if (x === "\n") { fila.push(c); filas.push(fila); fila = []; c = ""; }
    else if (x !== "\r") c += x;
  }
  if (c || fila.length) { fila.push(c); filas.push(fila); }
  return filas.filter((f) => f.some((v) => v.trim()));
}

// Devuelve { filas, error }.
export function leerCSV(texto) {
  const [cabecera, ...resto] = celdas(texto.replace(/^\uFEFF/, "").trimStart());
  if (!cabecera) return { filas: [], error: "El archivo está vacío." };
  const nombres = cabecera.map((n) => {
    const k = normalizar(n).replace(/ /g, "_");
    return OTROS_NOMBRES[k] ?? k;
  });
  const faltan = OBLIGATORIAS.filter((c) => !nombres.includes(c));
  if (faltan.length) return { filas: [], error: `Faltan estas columnas: ${faltan.join(", ")}.` };
  const filas = resto.map((valores) => {
    const fila = Object.fromEntries(COLUMNAS.map((c) => [c, ""]));
    nombres.forEach((n, i) => { if (n in fila) fila[n] = (valores[i] ?? "").trim(); });
    return ordenarFila(fila);
  });
  return { filas, error: "" };
}

// Unifica fechas y estados cuando se entienden; si no, los deja como estaban.
export function ordenarFila(fila) {
  const f = { ...fila };
  for (const c of ["fecha", "sede_fecha", "fabricante_fecha", "fabricado_fecha", "directivo_fecha", "directivo_nacimiento"]) f[c] = leerFecha(f[c]) || f[c];
  for (const c of ["estado", "sede_estado", "fabricante_estado", "fabricado_estado", "directivo_estado"]) f[c] = ESTADOS[leerEstado(f[c])] ?? f[c];
  return f;
}

export function escribirCSV(filas) {
  const celda = (v) => (/[";\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lineas = [COLUMNAS, ...filas.map((f) => COLUMNAS.map((c) => String(f[c] ?? "")))];
  // El primer carácter hace que Excel muestre bien las tildes.
  return "\uFEFF" + lineas.map((l) => l.map(celda).join(";")).join("\r\n") + "\r\n";
}

// ---------- Datos con estado ----------

const CAMPOS = {
  grupo: { valor: "grupo", prefijo: "" },
  sede: { valor: "pais_sede", prefijo: "sede_" },
  fabricante: { valor: "fabricante", prefijo: "fabricante_" },
  fabricado: { valor: "fabricado_en", prefijo: "fabricado_" },
  directivo: { valor: "directivo", prefijo: "directivo_" },
};

// Regla central: solo se enseña un valor si está "Confirmado" y tiene fuente y fecha.
export function dato(fila, campo) {
  const { valor: columna, prefijo } = CAMPOS[campo];
  const propio = prefijo ? leerEstado(fila[prefijo + "estado"]) : "";
  const estadoFila = leerEstado(fila.estado) || "no_encontrado";
  const valor = (fila[columna] ?? "").trim();
  let fuente = enlaceSeguro((prefijo && fila[prefijo + "fuente"]) || fila.fuente);
  const fecha = leerFecha((prefijo && fila[prefijo + "fecha"]) || fila.fecha);
  let estado = propio || estadoFila;
  if (estado === "confirmado" && !(valor && fuente && fecha)) estado = "no_encontrado";
  // Si el dato va vacío y nadie ha dicho que la empresa lo oculte, no lo afirmamos.
  if (campo !== "grupo" && !propio && !valor && estado === "no_publica") estado = "no_encontrado";
  // Si no se ha encontrado, la fuente general de la fila no respalda este dato.
  if (estado === "no_encontrado" && campo !== "grupo" && !fila[prefijo + "fuente"]) fuente = "";
  return {
    estado,
    valor: estado === "confirmado" ? valor : "",
    fuente,
    fecha,
  };
}

// Nacionalidad de quien dirige la empresa. Misma regla: sin una fuente propia, no se enseña.
export function nacionalidad(fila) {
  const d = dato(fila, "directivo"), valor = (fila.directivo_nacionalidad ?? "").trim(), fuente = enlaceSeguro(fila.directivo_nacionalidad_fuente);
  const vale = d.valor && valor && fuente;
  return { estado: vale ? "confirmado" : "no_encontrado", valor: vale ? minuscula(valor) : "", fuente: vale ? fuente : "", fecha: d.fecha };
}
// Ciudad y comunidad autónoma de la sede: solo si la sede está confirmada.
export const lugarSede = (fila) => (dato(fila, "sede").valor ? [fila.sede_ciudad, fila.sede_region].map((x) => (x ?? "").trim()).filter(Boolean).join(", ") : "");

export const esRopa = (fila) => clave(fila.seccion) === "ropa";
// Datos sueltos con su propia fuente: el dueño y los compradores. Sin ella no se enseñan.
export function conFuentePropia(fila, campo) {
  const valor = (fila[campo] ?? "").trim(), fuente = enlaceSeguro(fila[campo + "_fuente"]), fecha = leerFecha(fila.fecha);
  return valor && fuente && fecha ? { estado: "confirmado", valor, fuente, fecha } : { estado: "no_encontrado", valor: "", fuente: "", fecha };
}
// «10,1 millones en 2025» o «6.ª en 2022». Primero quien tiene cifra; después, por puesto y año.
export function ordenCompradores(fila) {
  const t = conFuentePropia(fila, "compradores").valor, n = Number.parseFloat(t.replace(",", "."));
  if (!n) return Infinity;
  return /mill/i.test(t) ? -n : n + (3000 - Number(t.match(/\d{4}/)?.[0] ?? 0)) * 100;
}

// Cuándo y dónde nació quien dirige la empresa. También necesita su propia fuente.
export function nacimiento(fila) {
  const fuente = enlaceSeguro(fila.directivo_nacimiento_fuente), hay = dato(fila, "directivo").valor && fuente;
  const cuando = hay ? (fila.directivo_nacimiento ?? "").trim() : "", donde = hay ? (fila.directivo_lugar_nacimiento ?? "").trim() : "";
  return { valor: cuando || donde, cuando, donde, fuente: cuando || donde ? fuente : "" };
}
// «1949-10-08» es un día exacto; «1963» o «junio de 1940» se dejan como están.
const cuandoNacio = (t) => (leerFecha(t) ? fechaLarga(leerFecha(t)) : t);
export const textoNacimiento = (n) => [cuandoNacio(n.cuando), n.donde].filter(Boolean).join(", ");
const fraseNacimiento = ({ cuando, donde }) => {
  if (!cuando && !donde) return "";
  const lugar = donde && ` en ${donde.replace(/, (?!.*, )(.+)$/, " ($1)")}`;
  return leerFecha(cuando) ? ` Nació el ${cuandoNacio(cuando)}${lugar}.` : ` Nació${lugar}${cuando && ` en ${cuando}`}.`;
};

// Baja la primera letra, salvo en siglas: «Presidente» pasa a «presidente», «CEO» se queda.
const minuscula = (t) => (/^\p{Lu}(?!\p{Lu})/u.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

// La frase del titular: quién dirige la empresa, de qué nacionalidad es, cuándo y dónde nació y con qué cargo.
export function fraseDirectivo(nombre, cargo, nac, inicio = "La dirige", nace = {}) {
  if (!nombre) return null;
  const puesto = minuscula((cargo ?? "").split(/\.\s/)[0].replace(/\.$/, ""));
  return { inicio: `${inicio} `, nombre, resto: nac ? `, de nacionalidad ${minuscula(nac)}.${fraseNacimiento(nace)}${puesto ? ` Es ${puesto}.` : ""}`
    : `${puesto ? `, ${puesto}` : ""}.${fraseNacimiento(nace)}` };
}

// ---------- Supermercados ----------

// supermercados.csv lleva una línea por dato: supermercado, dato, valor, detalle, estado, fuente, fecha.
export function leerSupermercados(texto) {
  const [cabecera, ...resto] = celdas(texto.replace(/^\uFEFF/, "").trimStart());
  const nombres = (cabecera ?? []).map((x) => normalizar(x).replace(/ /g, "_"));
  const faltan = ["supermercado", "dato", "valor", "detalle", "estado", "fuente", "fecha"].filter((c) => !nombres.includes(c));
  if (faltan.length) return { lista: [], error: `Faltan estas columnas: ${faltan.join(", ")}.` };
  const mapa = new Map();
  for (const valores of resto) {
    const f = Object.fromEntries(nombres.map((c, i) => [c, (valores[i] ?? "").trim()]));
    if (!clave(f.supermercado) || !f.dato) continue;
    if (!mapa.has(clave(f.supermercado))) mapa.set(clave(f.supermercado), { nombre: f.supermercado, datos: {} });
    const fuente = enlaceSeguro(f.fuente), fecha = leerFecha(f.fecha);
    let estado = leerEstado(f.estado) || "no_encontrado";
    // La misma regla que en las marcas: sin fuente y fecha, no se enseña.
    if (estado === "confirmado" && !(f.valor && fuente && fecha)) estado = "no_encontrado";
    const visible = estado === "confirmado";
    mapa.get(clave(f.supermercado)).datos[normalizar(f.dato).replace(/ /g, "_")] =
      { estado, valor: visible ? f.valor : "", detalle: visible ? f.detalle : "", fuente, fecha };
  }
  return { lista: [...mapa.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")), error: "" };
}
export const separarLista = (d) => (d?.valor ?? "").split(",").map((x) => x.trim()).filter(Boolean);

// Encuentra un supermercado por su nombre, por el de su empresa o por el de otra de sus cadenas (Caprabo, Supercor…).
export function buscarSupermercados(consulta, lista) {
  const filas = lista.flatMap((s) => [s.nombre, s.datos.grupo?.valor, ...separarLista(s.datos.ensenas)].map((marca) => ({ marca, s })));
  const hallados = buscarMarcas(consulta, filas, 50);
  const mejores = hallados.some((x) => !x.aproximado) ? hallados.filter((x) => !x.aproximado) : hallados;
  return [...new Set(mejores.map((x) => x.fila.s))];
}

// Problemas de una fila, para el editor.
export function revisarFila(fila, todas = []) {
  const p = [];
  const hoy = hoyISO();
  if (!fila.marca?.trim()) p.push("Falta la marca.");
  else if (todas.filter((f) => clave(f.marca) === clave(fila.marca)).length > 1) p.push("Esta marca está repetida.");
  if (!leerEstado(fila.estado)) p.push(`El estado debe ser: ${Object.values(ESTADOS).join(", ")}.`);
  const revisar = (nombre, columna, prefijo) => {
    const propio = prefijo && fila[prefijo + "estado"];
    if (propio && !leerEstado(propio)) p.push(`El estado de ${nombre} no es válido.`);
    const estado = leerEstado(propio || fila.estado);
    const valor = fila[columna]?.trim();
    if (estado === "confirmado" && !valor && (propio || !prefijo)) p.push(`${nombre[0].toUpperCase() + nombre.slice(1)} figura como Confirmado, pero está vacío.`);
    if (estado && estado !== "confirmado" && valor) p.push(`Has escrito ${nombre}, pero su estado es «${ESTADOS[estado]}». No se mostrará.`);
    const textoFuente = (prefijo && fila[prefijo + "fuente"]) || fila.fuente;
    const textoFecha = (prefijo && fila[prefijo + "fecha"]) || fila.fecha;
    const conDatosPropios = !prefijo || propio || fila[prefijo + "fuente"] || fila[prefijo + "fecha"];
    if (!conDatosPropios) return;
    if (estado === "confirmado" && valor && !enlaceSeguro(textoFuente)) p.push(`Falta un enlace válido a la fuente de ${nombre}.`);
    if (!leerFecha(textoFecha)) p.push(`Falta la fecha de comprobación de ${nombre}, o no es válida.`);
    else if (leerFecha(textoFecha) > hoy) p.push(`La fecha de ${nombre} es futura.`);
  };
  revisar("el grupo", "grupo", "");
  revisar("la sede", "pais_sede", "sede_");
  revisar("el fabricante", "fabricante", "fabricante_");
  revisar("el lugar de fabricación", "fabricado_en", "fabricado_");
  revisar("quién dirige la empresa", "directivo", "directivo_");
  if (fila.directivo_cargo && !fila.directivo) p.push("Has escrito un cargo, pero falta el nombre de la persona.");
  if (fila.directivo_nacionalidad && !fila.directivo) p.push("Has escrito una nacionalidad, pero falta el nombre de la persona.");
  else if (fila.directivo_nacionalidad && !enlaceSeguro(fila.directivo_nacionalidad_fuente)) p.push("Falta un enlace válido a la fuente de la nacionalidad. No se mostrará.");
  if ((fila.directivo_nacimiento || fila.directivo_lugar_nacimiento) && !fila.directivo) p.push("Has escrito un nacimiento, pero falta el nombre de la persona.");
  else if ((fila.directivo_nacimiento || fila.directivo_lugar_nacimiento) && !enlaceSeguro(fila.directivo_nacimiento_fuente)) p.push("Falta un enlace válido a la fuente del nacimiento. No se mostrará.");
  if ((fila.sede_ciudad || fila.sede_region) && !fila.pais_sede) p.push("Has escrito la ciudad de la sede, pero falta el país.");
  if (fila.propietario && !enlaceSeguro(fila.propietario_fuente)) p.push("Falta un enlace válido a la fuente del dueño. No se mostrará.");
  if (fila.compradores && !enlaceSeguro(fila.compradores_fuente)) p.push("Falta un enlace válido a la fuente de los compradores. No se mostrará.");
  if (fila.seccion && !esRopa(fila)) p.push("La sección debe estar vacía o ser: Ropa.");
  if (fila.wikipedia && !enlaceWikipedia(fila.wikipedia)) p.push("El enlace de Wikipedia no es válido.");
  return [...new Set(p.map((t) => t.replace(/\bde el /g, "del ")))];
}

// ---------- Open Food Facts ----------

export const separarMarcas = (texto) =>
  String(texto ?? "").split(",").map((m) => m.trim())
    .filter((m, i, todas) => clave(m) && todas.findIndex((x) => clave(x) === clave(m)) === i);

// A veces el producto trae anotada la empresa en vez de la marca: "COCA-COLA SERVICES SA/NV".
// Estas palabras no distinguen una empresa de otra, así que se quitan antes de comparar.
const DE_EMPRESA = new Set(("y and und et aliment s a l u c sa sl sau slu sca sc nv bv bvba ag ab as gmbh kg srl spa sas sarl ltd limited plc inc llc co " +
  "company corp corporation holding international internacional services service technical commerciale comercial societe des produits the " +
  "espana spain espagne iberica iberia france francia deutschland germany schweiz suisse switzerland belgium belgie belgique belux benelux " +
  "nederland netherlands uk italia italy portugal europe europa sverige norge " +
  "retail supermercado supermercados stiftung einkauf ohg se centros comerciales").split(" "));
const DE_GRUPO = new Set(["grupo", "group", "corporacion", "cooperativa"]);
// Nombres de empresa que no llevan la marca escrita igual.
const OTRO_NOMBRE = { hjheinzfoods: "heinz", hjheinz: "heinz", };
const raiz = (texto, sinGrupo) => {
  const r = normalizar(String(texto).replace(/[-–,\s]+a division of .*$/i, "")).split(" ")
    .filter((p) => !DE_EMPRESA.has(p) && !(sinGrupo && DE_GRUPO.has(p))).join("");
  return Object.hasOwn(OTRO_NOMBRE, r) ? OTRO_NOMBRE[r] : r;
};

// De una fila, solo lo que vale para toda la empresa y no para una marca concreta.
const soloEmpresa = (fila, marca) => {
  // «Consejera delegada de Loewe» dirige esa marca, no todo el grupo.
  const deLaMarca = fila.marca && ` ${normalizar(fila.directivo_cargo ?? "")} `.includes(` de ${normalizar(fila.marca)} `);
  const fuera = deLaMarca ? /^(fabricante|fabricado|seccion|compradores|propietario|directivo)/ : /^(fabricante|fabricado|seccion|compradores|propietario)/;
  return { ...Object.fromEntries(COLUMNAS.map((c) => [c, ""])), ...Object.fromEntries(Object.entries(fila).filter(([c]) => !fuera.test(c))), marca };
};

// Los datos ya comprobados de una empresa, buscada por su nombre completo: Nestlé, Unilever…
export function empresaDeLaTabla(nombre, filas) {
  const corta = raiz(nombre, true);
  const fila = corta.length > 2 && filas.find((f) => dato(f, "grupo").valor && !esEjemplo(f.marca) && raiz(f.grupo, true) === corta);
  return fila ? soloEmpresa(fila, "") : null;
}

function filaDeSupermercado(s) {
  const { grupo, sede, directivo_grupo: jefe, directivo } = s.datos, d = jefe?.valor ? jefe : directivo;
  const nac = s.datos[jefe?.valor ? "directivo_grupo_nacionalidad" : "directivo_nacionalidad"];
  const nace = s.datos[jefe?.valor ? "directivo_grupo_nacimiento" : "directivo_nacimiento"];
  const con = (p, x) => x?.valor ? { [p + "estado"]: ESTADOS.confirmado, [p + "fuente"]: x.fuente, [p + "fecha"]: x.fecha } : {};
  return soloEmpresa({ grupo: grupo.valor, ...con("", grupo), pais_sede: sede?.valor ?? "", ...con("sede_", sede),
    directivo: d?.valor ?? "", directivo_cargo: d?.detalle ?? "", ...con("directivo_", d),
    directivo_nacionalidad: nac?.valor ?? "", directivo_nacionalidad_fuente: nac?.valor ? nac.fuente : "",
    directivo_nacimiento: nace?.valor ?? "", directivo_lugar_nacimiento: nace?.detalle ?? "", directivo_nacimiento_fuente: nace?.valor ? nace.fuente : "",
    sede_ciudad: s.datos.sede_ciudad?.valor ?? "", sede_region: s.datos.sede_ciudad?.detalle ?? "" }, s.nombre);
}

// Al escanear valen las coincidencias exactas de marca (sin contar tildes ni mayúsculas) y,
// si no las hay, el nombre completo de la empresa o del supermercado. Nunca los parecidos.
// Marcas de cosmética con una tocaya en alimentación que es de otra empresa: el chocolate Dove no es del jabón Dove.
// Lo mismo con nombres de ropa que también son palabras corrientes, como Mango u Only.
const TOCAYAS = new Set(["dove", "mango", "only", "cos", "weekday", "puma", "vans", "fifty", "zara", "springfield", "mayoral", "sprinter", "hackett", "brownie", "highspirits", "elganso", "camper"]);
export function cruzarMarcas(marcas, filas, supers = [], base = "") {
  return marcas.map((nombre) => {
    const k = claveMarca(nombre), corta = raiz(nombre), conSiglas = corta !== k;
    if (base === "food" && TOCAYAS.has(corta)) return { nombre, fila: null, orden: 9 };
    const exacta = filas.find((f) => clave(f.marca) === k);
    if (exacta) return { nombre, fila: exacta, orden: 0 };
    if (corta.length < 3) return { nombre, fila: null, orden: 9 };
    const marca = conSiglas && filas.find((f) => clave(f.marca) === corta || raiz(f.marca) === corta);
    if (marca) return { nombre, fila: marca, orden: 1 };
    const delGrupo = filas.find((f) => dato(f, "grupo").valor && (raiz(f.grupo) === corta || (conSiglas && raiz(f.grupo, true) === corta)));
    if (delGrupo) return { nombre, fila: soloEmpresa(delGrupo, nombre), empresa: true, orden: 2 };
    const tienda = corta.length > 3 && supers.find((s) => s.datos.grupo?.valor && clave(s.nombre) === corta);
    if (tienda) return { nombre, fila: filaDeSupermercado(tienda), empresa: true, orden: 3 };
    return { nombre, fila: null, orden: 9 };
  });
}

// Los usuarios de Open Food Facts anotan el lugar en cualquier idioma y mezclado con direcciones.
// Aquí se sacan los países que se reconocen, en español.
let paisesConocidos = null;
function mapaPaises() {
  if (paisesConocidos) return paisesConocidos;
  paisesConocidos = new Map([["angleterre", "GB"], ["england", "GB"], ["inglaterra", "GB"], ["uk", "GB"], ["usa", "US"], ["eeuu", "US"],
    ["estadosunidos", "US"], ["holanda", "NL"], ["holland", "NL"], ["morocco", "MA"], ["maroc", "MA"]]);
  try {
    const abc = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
    for (const idioma of ["es", "en", "fr", "de", "it", "nl", "pt", "ca"]) {
      const nombres = new Intl.DisplayNames([idioma], { type: "region", fallback: "none" });
      for (const x of abc) for (const y of abc) {
        if (/^(EU|EZ|UN|UK|XA|XB|ZZ|QO)$/.test(x + y)) continue;
        const n = nombres.of(x + y);
        if (n && !paisesConocidos.has(clave(n))) paisesConocidos.set(clave(n), x + y);
      }
    }
  } catch { /* se queda con la lista corta */ }
  return paisesConocidos;
}
export function paisesDe(texto) {
  const codigos = new Set(String(texto ?? "").split(",").map((t) => mapaPaises().get(clave(t))).filter(Boolean));
  if (codigos.has("US")) codigos.delete("GE"); // "Atlanta, Georgia, United States"
  if (codigos.has("ES")) codigos.delete("GD"); // «Granada, España» no es la isla de Granada
  try {
    const es = new Intl.DisplayNames(["es"], { type: "region" });
    return [...codigos].map((c) => es.of(c));
  } catch { return []; }
}

// ---------- Frases de la etiqueta ----------

const UE = "Unión Europea", UE_Y_FUERA = "Unión Europea y fuera de ella", FUERA_UE = "Fuera de la Unión Europea";
// En una frase, estas palabras casi nunca son el país: malta de cebada, vaca Jersey, la Granada de España.
const NO_EN_FRASES = new Set(["MT", "JE", "GD"]);
const DE_ESPANA = new Set(["espanol", "espanola", "espanoles", "espanolas", "andalucia", "aragon", "asturias", "baleares", "canarias", "cantabria", "castillalamancha", "castillayleon",
  "cataluna", "catalunya", "extremadura", "galicia", "navarra", "paisvasco", "comunidadvalenciana"]);

// Los países que van justo detrás de «Origen:», «Producto de»… Si lo siguiente no es un país, no se busca más lejos.
function paisesSeguidos(texto) {
  let t = texto.replace(/\bU\.\s?E\.?/g, "UE ").replace(/\bEE\.?\s?UU\.?/g, "Estados Unidos ").slice(0, 120);
  const vistos = new Set(), relleno = /^(?:[\s,:/()[\]«»"'%*-]+|\d+|(?:y\/o|y|e|o|u|and|et|en|de|del|du|the|la|el|los|las)(?=[\s:/(]))/i;
  for (let vueltas = 0; t && vueltas < 60; vueltas++) {
    const r = t.match(relleno);
    if (r) { t = t.slice(r[0].length); continue; }
    const fuera = t.match(/^(?:fuera de|no originari[oa]s? de|no)\s+(?:la\s+)?(?:UE|uni[oó]n europea)\b/i) ?? t.match(/^extracomunitari[oa]s?\b/i);
    if (fuera) { vistos.add("fuera"); t = t.slice(fuera[0].length); continue; }
    const dentro = t.match(/^(?:UE|EU|uni[oó]n europea)(?![\p{L}])/iu);
    if (dentro) { vistos.add("ue"); t = t.slice(dentro[0].length); continue; }
    const palabras = t.match(/^[\p{L}'’-]+(?:\s+[\p{L}'’-]+){0,3}/u)?.[0].split(/\s+/) ?? [];
    let n = palabras.length, codigo = "";
    for (; n > 0; n--) {
      const k = clave(palabras.slice(0, n).join(" "));
      codigo = DE_ESPANA.has(k) ? "ES" : mapaPaises().get(k) ?? "";
      if (codigo && !NO_EN_FRASES.has(codigo)) break;
    }
    if (!n) break;
    vistos.add(codigo);
    t = t.replace(new RegExp(`^(?:[\\p{L}'’-]+\\s*){${n}}`, "u"), "");
  }
  let nombres = null;
  try { nombres = new Intl.DisplayNames(["es"], { type: "region" }); } catch { return []; }
  const ue = vistos.delete("ue"), fuera = vistos.delete("fuera");
  return [...[...vistos].map((c) => nombres.of(c)), ...(ue && fuera ? [UE_Y_FUERA] : ue ? [UE] : fuera ? [FUERA_UE] : [])];
}

// Lo que dice de dónde es la materia prima, y lo que solo dice dónde se ha hecho. No son lo mismo.
const DICE_ORIGEN = /(?:pa[ií]s(?:es)?\s+de\s+(?:origen|orde[ñn]o|cr[ií]a|nacimiento|cultivo)|origen|origine?|product\s+of|produit\s+de|procedencia|procedentes?\s+de|originari[oa]s?\s+de|producto\s+de|produto\s+de|(?:cultivad|criad|recolectad|cosechad|orde[ñn]ad)[oa]s?\s+en)(?![\p{L}])/giu;
const DICE_HECHO = /(?:pa[ií]s\s+de\s+transformaci[oó]n|made\s+in|(?:hech|elaborad|fabricad|producid|envasad|procesad|transformad|preparad|curad|ahumad)[oa]s?(?:\s+[ye]\s+[\p{L}]+)?\s+en)(?![\p{L}])/giu;
// «Origen de la leche: España» → de qué ingrediente habla.
const DICE_DE_QUE = /(?:origen|procedencia)\s+(de la|del|de los|de las)\s+([\p{L} ]{3,40}?)\s*[:(-]/giu;
const VARIOS = /\b(?:diferentes|distintos|diversos|varios)\s+(?:or[ií]genes|pa[ií]ses)/i;

export function leerFrases(texto) {
  const t = String(texto ?? "").replace(/_/g, "").replace(/\s+/g, " ").trim(), origenes = [], hechos = new Set();
  if (!t) return { origenes, hechos: [], varios: false };
  const tras = (m) => t.slice(m.index + m[0].length);
  for (const m of t.matchAll(DICE_DE_QUE)) {
    const paises = paisesSeguidos(tras(m));
    if (paises.length) origenes.push({ paises, de: `${{ "de la": "La", del: "El", "de los": "Los", "de las": "Las" }[m[1].toLowerCase()]} ${m[2].trim().toLowerCase()}`, plural: /s$/i.test(m[1]), donde: m.index });
  }
  const mieles = t.match(/originari[oa]s?\s+y\s+no\s+originari[oa]s?\s+de\s+la\s+(?:UE|U\.E|uni[oó]n europea)/i);
  if (mieles) origenes.push({ paises: [UE_Y_FUERA], donde: mieles.index });
  for (const m of t.matchAll(DICE_ORIGEN)) {
    if (mieles && m.index >= mieles.index && m.index < mieles.index + mieles[0].length) continue;
    const paises = paisesSeguidos(tras(m));
    if (!paises.length || origenes.some((o) => o.donde === m.index)) continue;
    // «carne de cerdo (origen: España)»: habla de un ingrediente, no de todo el producto.
    const antes = t.slice(0, m.index), dentro = /[([]\s*$/.test(antes), verbo = /^(cultivad|criad|recolectad|cosechad|orde)/i.test(m[0]);
    origenes.push({ paises, materia: dentro || (verbo && /[\p{L}]\s*$/u.test(antes)), donde: m.index });
  }
  for (const m of t.matchAll(DICE_HECHO)) paisesSeguidos(tras(m)).forEach((x) => hechos.add(x));
  return { origenes, hechos: [...hechos], varios: VARIOS.test(t) };
}
const recortar = (t, n = 200) => (t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, "")}…` : t);
// De una lista larga de ingredientes, solo la parte que habla del origen.
const trozo = (t, donde) => recortar(t.slice(Math.max(t.lastIndexOf(".", donde), t.lastIndexOf(",", donde), t.lastIndexOf(";", donde)) + 1).trim().split(/(?<=[)\]\p{L}])\.\s/u)[0], 90);

// Sellos y categorías de la base abierta que nombran un país: «en:made-in-spain», «en:olive-oils-from-spain».
function paisesDeSellos(lista, patron) {
  const hallados = listaTexto(lista).split(", ").map((x) => x.match(patron)?.[1]?.replace(/-/g, " ")).filter(Boolean);
  return [...new Set(hallados.flatMap(paisesSeguidos))];
}
const SELLO_HECHO = /^(?:en:(?:made|produced|manufactured)-in|es:(?:hecho|fabricado|elaborado|producido)-en|fr:fabrique-en|pt:(?:fabricado|feito)-em)-(.+)$/;
const SELLO_ORIGEN = /^(?:en:(?:product-of|origin)|es:(?:producto-de|origen)|fr:(?:origine|produit-de)|pt:produto-de)-(.+)$/;
// Solo en aceite, miel y vino la categoría habla del origen. Un gouda es «de los Países Bajos» aunque se haga aquí.
const CATEGORIA_ORIGEN = /^en:(?:[a-z-]*olive-oils|honeys|[a-z-]*wines)-from-(.+)$/;

// De dónde viene el producto o sus ingredientes, según lo anotado. En países si se reconocen; si no, tal como está escrito.
// Hay quien escribe ahí la tienda o la marca: eso no es un origen.
const NO_ES_ORIGEN = new Set(["mercadona", "hacendado", "lidl", "dia", "carrefour", "aldi", "alcampo", "auchan", "eroski", "consum", "hipercor", "elcorteingles", "eljamon", "ahorramas", "spar", "supermercado", "desconocido", "unknown", "inconnu", "inconnue"]);
function origenAnotado(p) {
  const limpio = (t) => t.replace(/^[a-z]{2}:/i, "").replace(/-/g, " ").trim(), marcas = separarMarcas(listaTexto(p.brands)).map(clave);
  const vale = (x) => x && !/^q\d+$/i.test(x) && !NO_ES_ORIGEN.has(clave(x)) && !marcas.includes(clave(x));
  const escrito = listaTexto(p.origins).split(", ").map((t) => t.replace(/^[a-z]{2}:/i, "").trim()).filter(vale);
  const etiquetas = listaTexto(p.origins_tags).split(", ").map(limpio).filter(vale), todo = [...escrito, ...etiquetas];
  // «salmon from norway», «carne de España»: vale lo que va detrás.
  const sueltos = todo.flatMap((t) => [t, t.replace(/^.*\b(?:from|de|du|aus|dal|da|do)\s+/i, "")]);
  const paises = paisesDe(sueltos.join(","));
  if (todo.some((t) => /union europea|european union|union europeenne|^ue$|^eu$/.test(normalizar(t)))) paises.push(todo.some((t) => /\b(non|no|fuera|hors)\b/.test(normalizar(t))) ? UE_Y_FUERA : UE);

  // Lo que pone la etiqueta con sus palabras: la frase del origen, los ingredientes y quién lo fabrica.
  const frase = String(p.origin_es || p.origin || "").replace(/\s+/g, " ").trim(), leida = leerFrases(frase);
  const lista = String(p.ingredients_text_es || p.ingredients_text || "").replace(/_/g, "").replace(/\s+/g, " ").trim(), enLista = leerFrases(lista);
  const hechos = [...new Set([...leida.hechos, ...leerFrases(p.producer_es || p.producer).hechos, ...paisesDeSellos(p.labels_tags, SELLO_HECHO)])];
  const base = { paises, escrito: escrito.join(", ").slice(0, 80), hechos, de: "", plural: false, materia: false, varios: false, pone: "", dudas: [] };
  const juntos = (l) => [...new Set(l.flatMap((o) => o.paises))];
  // La frase puede ser solo el país: «España».
  const sueltosFrase = leida.origenes.length ? [] : [...new Set([...paisesDe(frase), ...(clave(frase) && !leida.hechos.length ? paisesSeguidos(frase) : [])])];
  const deFrase = [...juntos(leida.origenes), ...sueltosFrase], pone = recortar(frase);
  if (paises.length || base.escrito) {
    // Dos sitios de la misma base que dicen cosas distintas: se enseñan los dos.
    const chocan = paises.length && deFrase.length && !leida.varios && !deFrase.some((x) => paises.includes(x));
    return { ...base, pone: clave(pone) !== clave(paises.join("")) ? pone : "", dudas: chocan ? deFrase : [] };
  }
  if (leida.varios || deFrase.length) {
    const uno = leida.origenes.length === 1 ? leida.origenes[0] : null;
    return { ...base, paises: deFrase, varios: leida.varios, pone, de: uno?.de ?? "", plural: uno?.plural ?? false, materia: Boolean(uno?.materia) || leida.origenes.length > 1 };
  }
  if (enLista.origenes.length) {
    const uno = enLista.origenes.length === 1 || juntos(enLista.origenes).length === 1 ? enLista.origenes[0] : null;
    return { ...base, paises: juntos(enLista.origenes), pone: trozo(lista, enLista.origenes[0].donde), de: uno?.de ?? "", plural: uno?.plural ?? false, materia: !uno?.de, enIngredientes: true };
  }
  const sellos = [...new Set([...paisesDeSellos(p.labels_tags, SELLO_ORIGEN), ...paisesDeSellos(p.categories_tags, CATEGORIA_ORIGEN)])];
  if (sellos.length) return { ...base, paises: sellos };
  // Una frase que no sabemos leer también vale: se enseña tal cual.
  return { ...base, pone: hechos.length || frase.length < 200 ? pone : "" };
}

const listaTexto = (v) => (Array.isArray(v) ? v : String(v ?? "").split(",")).map((x) => String(x).trim()).filter(Boolean).join(", ");

// El óvalo sanitario del envase (por ejemplo "ES 10.1234/M CE") identifica la planta
// que elaboró o envasó el producto, y empieza por el país que la autorizó.
// No tiene nada que ver con los primeros números del código de barras.
export function plantasRegistradas(valor) {
  const vistas = new Map();
  for (const texto of listaTexto(valor).split(", ")) {
    const m = texto.toUpperCase().match(/^([A-Z]{2})[\s.-]*(?=.*\d).+?[\s.-](?:CE|EC|EG|EU|UE)$/);
    if (!m) continue;
    const region = m[1] === "EL" ? "GR" : m[1] === "UK" ? "GB" : m[1];
    let pais = "";
    try { pais = new Intl.DisplayNames(["es"], { type: "region", fallback: "none" }).of(region) ?? ""; } catch { /* sin nombre */ }
    if (pais) vistas.set(texto.toUpperCase(), { codigo: texto.toUpperCase(), pais });
  }
  return [...vistas.values()];
}

// Open Food Facts guarda cada tipo de producto en una base hermana. Son del mismo proyecto y con la misma licencia.
export const BASES = {
  food: { nombre: "Open Food Facts", url: "https://world.openfoodfacts.org" },
  beauty: { nombre: "Open Beauty Facts", url: "https://world.openbeautyfacts.org" },
  petfood: { nombre: "Open Pet Food Facts", url: "https://world.openpetfoodfacts.org" },
  product: { nombre: "Open Products Facts", url: "https://world.openproductsfacts.org" },
};

// Fotos: preferiblemente las del envase español, y solo si vienen de alguna de esas bases.
const elegirIdioma = (porIdioma) => porIdioma?.es ?? Object.values(porIdioma ?? {})[0];
function fotoDeLaBase(direccion) {
  const url = enlaceSeguro(direccion);
  return url && /^https:\/\/[a-z]+\.open(food|beauty|petfood|products)facts\.org$/.test(new URL(url).origin) ? url : "";
}
function fotoFrontal(p) {
  const frente = p.selected_images?.front ?? {};
  return fotoDeLaBase(elegirIdioma(frente.small) ?? elegirIdioma(frente.display) ?? p.image_front_small_url);
}

// Traduce la respuesta de la API. Admite el formato v3 y el antiguo v2.
export function leerRespuestaOFF(httpStatus, json) {
  // No es comida, pero dice en qué base hermana está.
  if (json?.result?.id === "product_found_with_a_different_product_type") {
    const tipo = json.errors?.find((e) => e.field?.id === "product_type")?.field.value;
    return Object.hasOwn(BASES, tipo ?? "") ? { tipo: "otra-base", base: tipo } : { tipo: "no-existe" };
  }
  const fallo = json?.status === 0 || json?.status === "failure";
  if (httpStatus === 404 || (httpStatus === 200 && fallo && !json.product?.code)) return { tipo: "no-existe" };
  if (httpStatus === 429 || httpStatus === 503) return { tipo: "saturado" };
  if (httpStatus !== 200 || !json?.product) return { tipo: "fallo" };
  const p = json.product;
  return {
    tipo: "encontrado",
    producto: (p.product_name_es || p.product_name || "").trim(),
    marcas: separarMarcas(Array.isArray(p.brands) ? p.brands.join(",") : p.brands),
    fabricado: listaTexto(p.manufacturing_places).split(", ").filter((x) => x && !/^q\d+$/i.test(x)).join(", "),
    plantas: plantasRegistradas(p.emb_codes),
    procede: origenAnotado(p),
    productor: recortar(String(p.producer_es || p.producer || "").replace(/\s+/g, " ").trim(), 220),
    categorias: listaTexto(p.categories_tags),
    foto: fotoFrontal(p),
    ingredientes: String(p.ingredients_text_es || p.ingredients_text || "").replace(/_/g, "").replace(/\s+/g, " ").trim(),
    fotoIngredientes: fotoDeLaBase(elegirIdioma(p.selected_images?.ingredients?.display)),
    editado: p.last_modified_t ? new Date(p.last_modified_t * 1000).toISOString().slice(0, 10) : "",
  };
}
