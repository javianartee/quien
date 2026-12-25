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
export function buscarMarcas(consulta, filas, limite = 12) {
  const q = clave(consulta);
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

// ---------- Tabla y CSV ----------

export const COLUMNAS = [
  "marca", "grupo", "pais_sede", "fabricante", "estado", "fuente", "fecha",
  // Opcionales: solo si la sede o el fabricante tienen otro estado, fuente o fecha.
  "sede_estado", "sede_fuente", "sede_fecha",
  "fabricante_estado", "fabricante_fuente", "fabricante_fecha",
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

function celdas(texto) {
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
  for (const c of ["fecha", "sede_fecha", "fabricante_fecha"]) f[c] = leerFecha(f[c]) || f[c];
  for (const c of ["estado", "sede_estado", "fabricante_estado"]) f[c] = ESTADOS[leerEstado(f[c])] ?? f[c];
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
};

// Regla central: solo se enseña un valor si está "Confirmado" y tiene fuente y fecha.
export function dato(fila, campo) {
  const { valor: columna, prefijo } = CAMPOS[campo];
  const propio = prefijo ? leerEstado(fila[prefijo + "estado"]) : "";
  const estadoFila = leerEstado(fila.estado) || "no_encontrado";
  const valor = (fila[columna] ?? "").trim();
  const fuente = enlaceSeguro((prefijo && fila[prefijo + "fuente"]) || fila.fuente);
  const fecha = leerFecha((prefijo && fila[prefijo + "fecha"]) || fila.fecha);
  let estado = propio || estadoFila;
  if (estado === "confirmado" && !(valor && fuente && fecha)) estado = "no_encontrado";
  // Si el dato va vacío y nadie ha dicho que la empresa lo oculte, no lo afirmamos.
  if (campo !== "grupo" && !propio && !valor && estado === "no_publica") estado = "no_encontrado";
  return {
    estado,
    valor: estado === "confirmado" ? valor : "",
    fuente,
    fecha,
  };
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
  return [...new Set(p.map((t) => t.replace(/\bde el /g, "del ")))];
}

// ---------- Open Food Facts ----------

export const separarMarcas = (texto) =>
  String(texto ?? "").split(",").map((m) => m.trim())
    .filter((m, i, todas) => clave(m) && todas.findIndex((x) => clave(x) === clave(m)) === i);

// Al escanear solo valen coincidencias exactas (sin contar tildes ni mayúsculas).
export function cruzarMarcas(marcas, filas) {
  return marcas.map((nombre) => ({ nombre, fila: filas.find((f) => clave(f.marca) === clave(nombre)) ?? null }));
}

// Traduce la respuesta de la API. Admite el formato v3 y el antiguo v2.
export function leerRespuestaOFF(httpStatus, json) {
  const fallo = json?.status === 0 || json?.status === "failure";
  if (httpStatus === 404 || (httpStatus === 200 && fallo && !json.product?.code)) return { tipo: "no-existe" };
  if (httpStatus === 429 || httpStatus === 503) return { tipo: "saturado" };
  if (httpStatus !== 200 || !json?.product) return { tipo: "fallo" };
  const p = json.product;
  return {
    tipo: "encontrado",
    producto: (p.product_name_es || p.product_name || "").trim(),
    marcas: separarMarcas(Array.isArray(p.brands) ? p.brands.join(",") : p.brands),
    editado: p.last_modified_t ? new Date(p.last_modified_t * 1000).toISOString().slice(0, 10) : "",
  };
}
