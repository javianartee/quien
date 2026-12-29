import {
  COLUMNAS, ESTADOS, clave, decodificar, distancia, esEjemplo, escribirCSV, fechaLarga, hoyISO,
  leerCSV, leerFecha, nombreVisible, normalizar, ordenarFila, revisarFila,
} from "./nucleo.js";

const $ = (id) => document.getElementById(id);
const BORRADOR = "borrador-marcas";
let filas = [];
let editando = -1;

const el = (etiqueta, props = {}, ...hijos) => {
  const e = Object.assign(document.createElement(etiqueta), props);
  e.append(...hijos.filter(Boolean));
  return e;
};
const avisar = (texto) => { $("aviso").textContent = texto; };
const contar = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

function guardarBorrador() {
  try { localStorage.setItem(BORRADOR, JSON.stringify(filas)); }
  catch { avisar("Este navegador no guarda los cambios. Descarga marcas.csv antes de cerrar."); }
}
async function tablaPublicada() {
  const r = await fetch("marcas.csv", { cache: "no-store" });
  if (!r.ok) throw new Error("No se ha encontrado marcas.csv.");
  const { filas: leidas, error } = leerCSV(decodificar(await r.arrayBuffer()));
  if (error) throw new Error(error);
  return leidas;
}

function pintar() {
  const q = normalizar($("filtro").value);
  const solo = $("solo-problemas").checked;
  const todas = filas.map((fila, i) => ({ fila, i, problemas: revisarFila(fila, filas) }));
  const malas = todas.filter((x) => x.problemas.length).length;
  $("cuenta").textContent = `${contar(filas.length, "marca", "marcas")}. ${malas ? `${malas} con algo que revisar.` : "Todo en orden."}`;
  $("quitar-ejemplos").hidden = !filas.some((f) => esEjemplo(f.marca));
  $("lista").replaceChildren(...todas
    .filter((x) => (!solo || x.problemas.length) && (!q || normalizar(`${x.fila.marca} ${x.fila.grupo} ${x.fila.fabricante}`).includes(q)))
    .sort((a, b) => a.fila.marca.localeCompare(b.fila.marca, "es"))
    .map(({ fila, i, problemas }) => el("li", {}, el("button", { type: "button", onclick: () => abrir(i) },
      el("strong", { textContent: fila.marca || "(sin nombre)" }),
      el("span", { textContent: fila.grupo || fila.estado }),
      problemas.length && el("span", { className: "revisar", textContent: problemas[0] + (problemas.length > 1 ? ` Y ${problemas.length - 1} más.` : "") }),
      el("em", { className: "etiqueta", textContent: leerFecha(fila.fecha) ? fechaLarga(leerFecha(fila.fecha)) : "Sin fecha" })))));
}

// ---------- Ficha ----------

const AYUDA = {
  marca: ["Marca", "Tal como aparece en el envase."],
  grupo: ["Grupo", "Empresa propietaria. Déjalo vacío si no está confirmado."],
  pais_sede: ["País de la sede", "Por ejemplo: España."],
  sede_ciudad: ["Ciudad de la sede (opcional)", "Solo si la dice la fuente de la sede. Por ejemplo: Alhama de Murcia."],
  sede_region: ["Comunidad autónoma o región (opcional)", "Por ejemplo: Región de Murcia."],
  fabricado_en: ["Dónde se fabrica", "Solo si lo dice una fuente. Por ejemplo: España (Burgos)."],
  fabricante: ["Fabricante", "Vacío si no se conoce o cambia según el producto."],
  directivo: ["Quién dirige la empresa (opcional)", "Nombre y apellidos."],
  directivo_cargo: ["Su cargo", "Por ejemplo: Consejera delegada."],
  directivo_nacionalidad: ["Su nacionalidad (opcional)", "Solo si una página lo dice. No la deduzcas del apellido ni del lugar de nacimiento. En femenino: española."],
  directivo_nacionalidad_fuente: ["Enlace a la página que dice su nacionalidad", "Sin este enlace, no se mostrará."],
  directivo_nacimiento: ["Fecha de nacimiento (opcional)", "Solo si ya la publica su empresa, Wikipedia o la prensa. Por ejemplo: 1949-10-08 o 1963."],
  directivo_lugar_nacimiento: ["Lugar de nacimiento (opcional)", "Por ejemplo: Valencia."],
  directivo_nacimiento_fuente: ["Enlace a la página que dice el nacimiento", "Sin este enlace, no se mostrará."],
  wikipedia: ["Artículo de Wikipedia (opcional)", "Sobre la empresa. Empieza por https://es.wikipedia.org/"],
  seccion: ["Sección (opcional)", "Escribe Ropa si es una marca o tienda de moda. Vacío para lo demás."],
  propietario: ["Dueño de la empresa (opcional)", "Por ejemplo: Familia Mulliez."],
  propietario_fuente: ["Enlace a la página que dice quién es el dueño", "Sin este enlace, no se mostrará."],
  compradores: ["Compradores en España (opcional)", "Por ejemplo: 10,1 millones en 2025, o 6.ª en 2022."],
  compradores_fuente: ["Enlace a la página que da los compradores", "Sin este enlace, no se mostrará."],
  estado: ["Estado", ""], fuente: ["Enlace a la fuente", "La página donde lo has comprobado. Empieza por https://"], fecha: ["Fecha de comprobación", ""],
};
function campo(columna, valor) {
  const base = columna.replace(/^(sede|fabricante|fabricado|directivo)_/, "");
  const [texto, ayuda] = AYUDA[columna] ?? AYUDA[base];
  let entrada;
  if (base === "estado") {
    entrada = el("select", {}, el("option", { value: "", textContent: columna === "estado" ? "Elige un estado" : "Igual que el estado general" }),
      ...Object.values(ESTADOS).map((t) => el("option", { value: t, textContent: t })));
  } else entrada = el("input", { type: base === "fecha" ? "date" : /fuente$/.test(base) || base === "wikipedia" ? "url" : "text", autocomplete: "off" });
  entrada.id = "c-" + columna;
  entrada.name = columna;
  entrada.value = base === "fecha" ? leerFecha(valor) : valor;
  entrada.addEventListener("input", revisarFormulario);
  return el("div", { className: "campo" }, el("label", { htmlFor: entrada.id, textContent: texto }), ayuda && el("small", { textContent: ayuda }), entrada);
}
function abrir(i) {
  editando = i;
  const fila = i < 0 ? { ...Object.fromEntries(COLUMNAS.map((c) => [c, ""])), fecha: hoyISO() } : filas[i];
  const extra = (titulo, prefijo) => {
    const cols = ["estado", "fuente", "fecha"].map((c) => prefijo + c);
    return el("details", { open: cols.some((c) => fila[c]) }, el("summary", { textContent: titulo }), ...cols.map((c) => campo(c, fila[c])));
  };
  $("titulo-ficha").textContent = i < 0 ? "Nueva marca" : nombreVisible(fila.marca) || "Marca";
  $("campos").replaceChildren(
    ...["marca", "grupo", "pais_sede", "sede_ciudad", "sede_region", "fabricante", "fabricado_en", "directivo", "directivo_cargo", "directivo_nacionalidad", "directivo_nacionalidad_fuente", "directivo_nacimiento", "directivo_lugar_nacimiento", "directivo_nacimiento_fuente", "estado", "fuente", "fecha", "wikipedia", "seccion", "propietario", "propietario_fuente", "compradores", "compradores_fuente"].map((c) => campo(c, fila[c])),
    extra("La sede tiene otro estado, fuente o fecha", "sede_"),
    extra("El fabricante tiene otro estado, fuente o fecha", "fabricante_"),
    extra("El lugar de fabricación tiene otro estado, fuente o fecha", "fabricado_"),
    extra("Quién dirige la empresa: estado, fuente y fecha", "directivo_"));
  // Al cambiar de persona, la nacionalidad y el nacimiento de la anterior ya no valen.
  $("c-directivo").addEventListener("change", (e) => {
    if (e.target.value.trim() === fila.directivo) return;
    for (const c of ["directivo_nacionalidad", "directivo_nacionalidad_fuente", "directivo_nacimiento", "directivo_lugar_nacimiento", "directivo_nacimiento_fuente"]) if ($("c-" + c).value === fila[c]) $("c-" + c).value = "";
    revisarFormulario();
  });
  $("borrar").hidden = i < 0;
  $("borrar").textContent = "Borrar";
  $("problemas").replaceChildren();
  if (i >= 0) revisarFormulario();
  $("ficha").showModal();
}
const leerFormulario = () => ordenarFila(Object.fromEntries(COLUMNAS.map((c) => [c, $("c-" + c).value.trim()])));
function revisarFormulario() {
  const fila = leerFormulario();
  const problemas = revisarFila(fila, [...filas.filter((_, j) => j !== editando), fila]);
  const casi = fila.marca && filas.find((f, j) => j !== editando && clave(f.marca) !== clave(fila.marca) && clave(fila.marca).length > 4 && distancia(clave(f.marca), clave(fila.marca)) === 1);
  if (casi) problemas.push(`Se parece mucho a «${casi.marca}». Comprueba que no sea la misma.`);
  $("problemas").replaceChildren(...(problemas.length ? [el("ul", {}, ...problemas.map((t) => el("li", { textContent: t })))] : []));
  return problemas;
}
$("formulario").addEventListener("submit", (e) => {
  const fila = leerFormulario();
  if (!clave(fila.marca)) { e.preventDefault(); revisarFormulario(); return $("c-marca").focus(); }
  const antes = editando < 0 ? null : filas[editando];
  if (editando < 0) filas.push(fila); else filas[editando] = fila;
  // Quien dirige una empresa suele ser el mismo en todas sus marcas: se cambia a la vez en las que tenían a la misma persona.
  const DIRECCION = COLUMNAS.filter((c) => c.startsWith("directivo"));
  let otras = 0;
  if (fila.directivo && fila.grupo && DIRECCION.some((c) => fila[c] !== (antes?.[c] ?? ""))) {
    filas = filas.map((f) => {
      if (f === fila || clave(f.grupo) !== clave(fila.grupo) || (antes?.directivo && clave(f.directivo) !== clave(antes.directivo))) return f;
      otras++;
      return { ...f, ...Object.fromEntries(DIRECCION.map((c) => [c, fila[c]])) };
    });
  }
  guardarBorrador(); pintar();
  avisar(`Guardado en este dispositivo: ${fila.marca}.${otras ? ` Quién dirige ${fila.grupo} se ha cambiado también en ${contar(otras, "marca más", "marcas más")}.` : ""} Recuerda descargar marcas.csv y subirlo.`);
});
$("cancelar").onclick = () => $("ficha").close();
$("borrar").onclick = () => {
  if ($("borrar").textContent === "Borrar") { $("borrar").textContent = "Pulsa otra vez para borrar"; return; }
  const [quitada] = filas.splice(editando, 1);
  $("ficha").close(); guardarBorrador(); pintar();
  avisar(`Borrada: ${quitada.marca}.`);
};

// ---------- Importar, descargar y restablecer ----------

const opcion = (texto, accion, clase = "secundario") => el("button", { type: "button", className: `boton ${clase}`, textContent: texto, onclick: () => { $("decision").replaceChildren(); accion?.(); } });

$("importar").addEventListener("change", async (e) => {
  const archivo = e.target.files[0];
  e.target.value = "";
  if (!archivo) return;
  const { filas: nuevas, error } = leerCSV(decodificar(await archivo.arrayBuffer()));
  if (error) return avisar(`No se ha importado. ${error}`);
  if (!nuevas.length) return avisar("No se ha importado: el archivo solo tiene la cabecera.");
  const existentes = new Map(filas.map((f, i) => [clave(f.marca), i]));
  const actualizan = nuevas.filter((f) => existentes.has(clave(f.marca))).length;
  const conProblemas = nuevas.filter((f) => revisarFila(f, nuevas).length).length;
  avisar("");
  $("decision").replaceChildren(
    el("p", {}, el("strong", { textContent: archivo.name }), `: ${contar(nuevas.length - actualizan, "marca nueva", "marcas nuevas")}, ${contar(actualizan, "ya existente", "ya existentes")} y ${conProblemas} con algo que revisar.`),
    el("div", { className: "herramientas" },
      opcion("Añadir y actualizar", () => {
        for (const f of nuevas) {
          const i = existentes.get(clave(f.marca));
          // Las repetidas dentro del propio archivo se conservan, para que se vean y se revisen.
          if (i === undefined) filas.push(f); else filas[i] = f;
        }
        guardarBorrador(); pintar(); avisar("Importación terminada. Revisa las marcas señaladas.");
      }, "principal"),
      opcion("Sustituir toda la tabla", () => { filas = nuevas; guardarBorrador(); pintar(); avisar("Tabla sustituida. Revisa las marcas señaladas."); }),
      opcion("Cancelar")));
});

$("descargar").onclick = () => {
  const url = URL.createObjectURL(new Blob([escribirCSV(filas)], { type: "text/csv;charset=utf-8" }));
  const a = el("a", { href: url, download: "marcas.csv" });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  avisar("Descargado. Ahora sube marcas.csv a tu web para publicar los cambios.");
  // En GitHub Pages se puede enlazar directamente con la página de subida.
  const usuario = location.hostname.match(/^([^.]+)\.github\.io$/)?.[1];
  if (usuario) {
    const repo = location.pathname.split("/").filter(Boolean).slice(0, -1)[0] || location.hostname;
    $("decision").replaceChildren(el("p", { textContent: "Arrastra el archivo a esta página y pulsa «Commit changes». Tiene que llamarse exactamente marcas.csv." }),
      el("a", { href: `https://github.com/${usuario}/${repo}/upload/main`, target: "_blank", rel: "noopener", textContent: "Abrir la página de subida en GitHub" }));
  }
};
$("quitar-ejemplos").onclick = () => {
  filas = filas.filter((f) => !esEjemplo(f.marca));
  guardarBorrador(); pintar(); avisar("Marcas de EJEMPLO borradas.");
};
$("descartar").onclick = () => $("decision").replaceChildren(
  el("p", { textContent: "Se perderán los cambios que no hayas descargado." }),
  el("div", { className: "herramientas" }, opcion("Descartar cambios", async () => {
    try { filas = await tablaPublicada(); localStorage.removeItem(BORRADOR); pintar(); avisar("Tabla publicada cargada."); }
    catch (e) { avisar(e.message); }
  }, "principal"), opcion("Cancelar"))) || $("decision").scrollIntoView({ block: "center" });

$("filtro").oninput = $("solo-problemas").onchange = pintar;

(async () => {
  let borrador = null;
  try { borrador = JSON.parse(localStorage.getItem(BORRADOR)); } catch { /* sin borrador */ }
  if (Array.isArray(borrador)) { filas = borrador; avisar("Tienes cambios guardados en este dispositivo."); }
  else try { filas = await tablaPublicada(); } catch (e) { avisar(`No se ha podido cargar la tabla. ${e.message}`); }
  pintar();
})();
