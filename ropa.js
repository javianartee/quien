// Pantallas de la parte de ropa. Las piezas comunes (h, boton, pintar…) llegan desde app.js.
import {
  FECHA_FIBRAS, FIBRAS, FUENTES_FIBRAS, TIPOS, cuidados, escribirComposicion, leerComposicion, leerEtiqueta,
  media, nombreCorto, numeroES, ordenar, resumenTipos, suma, valorar,
} from "./fibras.js";

const OTRAS_PARTES = { forro: "Forro", relleno: "Relleno", otra: "Otra parte" };
const pct = (n) => `${numeroES(n)} %`;
const sinDato = "No lo hemos encontrado";

export function crearRopa({ h, icono, boton, enlace, pintar, cabecera, barra, ir, respuesta, linea, fechaLarga }) {
  const vacia = () => ({ aviso: "", partes: [{ nombre: "", fibras: [{ id: "", pct: "" }] }] });
  let borrador = vacia();
  let textoPegado = "";

  const barraRopa = () => barra(
    boton("Otra prenda", () => { borrador = vacia(); ir({ v: "etiqueta" }); }, { clase: "principal", ic: "etiqueta" }),
    boton("Fibras", () => ir({ v: "fibras" }), { clase: "secundario", ic: "camiseta" }));

  const empezar = () => { borrador = vacia(); ir({ v: "etiqueta" }); };

  // ---------- Escribir la etiqueta ----------

  function verEtiqueta() {
    const partes = h("div", { class: "partes" });
    const error = h("p", { class: "error", role: "alert" });
    const { aviso } = borrador;

    const pintarPartes = (foco) => {
      partes.replaceChildren(...borrador.partes.map((parte, i) => bloque(parte, i)));
      if (foco) partes.querySelector(foco)?.focus();
    };

    const bloque = (parte, i) => {
      const estado = h("p", { class: "suma", role: "status" });
      const sumar = () => {
        error.textContent = "";
        const total = suma(parte.fibras);
        estado.className = `suma${total === 100 ? " bien" : ""}`;
        estado.textContent = !total ? "" : total === 100 ? "Suma 100 %. Todo cuadra." : total < 100 ? `Suma ${pct(total)}. Falta ${pct(redondo(100 - total))}.` : `Suma ${pct(total)}. Sobra ${pct(redondo(total - 100))}: revisa los números.`;
      };
      const filas = parte.fibras.map((fibra, j) => {
        const elegir = h("select", { "aria-label": `Fibra ${j + 1}${parte.nombre ? ` del ${parte.nombre.toLowerCase()}` : ""}`, id: `f${i}-${j}`,
          onchange: () => { fibra.id = elegir.value; fibra.texto = ""; error.textContent = ""; } },
          h("option", { value: "" }, fibra.texto ? `¿Qué es «${fibra.texto}»?` : "Elige la fibra"),
          Object.entries(FIBRAS).map(([id, f]) => h("option", { value: id }, f.nombre)));
        elegir.value = fibra.id;
        const numero = h("input", { inputmode: "decimal", autocomplete: "off", maxlength: "5", "aria-label": `Porcentaje de la fibra ${j + 1}`, enterkeyhint: "next",
          oninput: () => { fibra.pct = Number(numero.value.replace(",", ".").replace(/[^\d.]/g, "")) || ""; sumar(); } });
        numero.value = fibra.pct === "" ? "" : numeroES(fibra.pct);
        return h("li", {}, elegir, h("span", { class: "pct" }, numero, h("span", { "aria-hidden": "true" }, "%")),
          parte.fibras.length > 1 && h("button", { type: "button", class: "quitar", "aria-label": `Quitar la fibra ${j + 1}`, onclick: () => { parte.fibras.splice(j, 1); pintarPartes(`#f${i}-0`); } }, icono("quitar")));
      });
      sumar();
      return h("fieldset", {},
        h("legend", { class: parte.nombre ? "" : "oculto" }, parte.nombre || "Composición"),
        h("ul", { class: "fibras" }, filas),
        estado,
        parte.fibras.length < 8 && boton("Añadir otra fibra", () => {
          const falta = redondo(100 - suma(parte.fibras));
          parte.fibras.push({ id: "", pct: falta > 0 && falta < 100 ? falta : "" });
          pintarPartes(`#f${i}-${parte.fibras.length - 1}`);
        }, { clase: "linea bajo", ic: "mas" }),
        i > 0 && h("button", { type: "button", class: "texto", onclick: () => { borrador.partes.splice(i, 1); pintarPartes("select"); } }, `Quitar ${parte.nombre.toLowerCase()}`));
    };

    const enviar = (e) => {
      e.preventDefault();
      for (const parte of borrador.partes) {
        parte.fibras = parte.fibras.filter((f, i, todas) => f.id || f.pct || todas.length === 1);
        const deQue = parte.nombre ? ` del ${parte.nombre.toLowerCase()}` : "", total = suma(parte.fibras);
        const fallo = parte.fibras.some((f) => !f.id) ? `Elige el nombre de cada fibra${deQue}.`
          : parte.fibras.some((f) => !f.pct) ? `Escribe el porcentaje de cada fibra${deQue}.`
          : new Set(parte.fibras.map((f) => f.id)).size < parte.fibras.length ? `Hay una fibra repetida${deQue}. Júntala en una sola línea.`
          : total > 101 ? `Los porcentajes${deQue} suman ${pct(total)} y no pueden pasar de 100. Revisa la etiqueta.` : "";
        if (fallo) { pintarPartes(); error.textContent = fallo; return error.scrollIntoView({ block: "center" }); }
      }
      const [principal, ...otras] = borrador.partes;
      borrador.aviso = "";
      const clave = (nombre) => Object.entries(OTRAS_PARTES).find(([, n]) => n === nombre)?.[0] ?? "otra";
      ir({ v: "prenda", t: escribirComposicion(ordenar(principal.fibras)), ...(otras.length && { o: otras.map((p) => `${clave(p.nombre)}.${escribirComposicion(ordenar(p.fibras))}`).join("~") }) });
    };

    pintar("ficha", cabecera(),
      h("main", {},
        h("h1", {}, aviso ? "Comprueba los datos" : "Escribe la etiqueta"),
        aviso ? h("p", { class: "resumen" }, aviso) : h("p", {}, "Copia las fibras y sus porcentajes."),
        !aviso && h("details", { class: "plegable" }, h("summary", {}, "¿Dónde está la etiqueta?"),
          h("p", {}, "Cosida por dentro, casi siempre en un costado o en el cuello. Puede haber varias: busca la que lleva porcentajes. Si está en muchos idiomas, la línea española suele empezar por ES.")),
        h("form", { onsubmit: enviar, novalidate: true }, partes, error,
          boton("Ver qué significa", null, { clase: "principal", tipo: "submit" })),
        boton("Añadir el forro", () => {
          if (borrador.partes.some((p) => p.nombre === "Forro")) return partes.querySelector("fieldset:last-child select").focus();
          borrador.partes.push({ nombre: "Forro", fibras: [{ id: "", pct: "" }] });
          pintarPartes(`#f${borrador.partes.length - 1}-0`);
        }, { clase: "linea bajo" }),
        boton("Pegar el texto de un anuncio", () => ir({ v: "pegar" }), { clase: "linea bajo", ic: "pegar" })));
    pintarPartes();
  }
  const redondo = (n) => Math.round(n * 10) / 10;

  // ---------- Pegar un texto ----------

  function verPegar() {
    const error = h("p", { class: "error", role: "alert", id: "error-texto" });
    const entrada = h("textarea", { id: "texto", rows: "7", maxlength: "6000", "aria-describedby": "error-texto", oninput: () => { textoPegado = entrada.value; error.textContent = ""; } });
    entrada.value = textoPegado;
    pintar("ficha", cabecera(),
      h("main", {},
        h("h1", {}, "Pega el texto"),
        h("p", {}, "Sirve la descripción de un anuncio de segunda mano o de una tienda, si pone los porcentajes."),
        h("form", { onsubmit: (e) => {
          e.preventDefault();
          const partes = leerEtiqueta(entrada.value);
          if (!partes.length) {
            error.textContent = entrada.value.trim() ? "No vemos fibras con su porcentaje, como «50% lana». Pide a quien vende una foto de la etiqueta." : "Pega primero el texto.";
            return entrada.focus();
          }
          borrador = { partes: partes.map((p) => ({ ...p, fibras: p.fibras.map((f) => ({ ...f })) })), aviso: "Esto es lo que hemos leído. Si puedes, compáralo con la etiqueta." };
          ir({ v: "etiqueta" });
        } },
          h("label", { for: "texto" }, "Texto del anuncio o de la etiqueta"), entrada, error,
          boton("Leer el texto", null, { clase: "principal", tipo: "submit" })),
        h("p", { class: "nota" }, "El texto se lee en tu móvil. No se envía a ningún sitio.")));
    entrada.focus();
  }

  // ---------- Resultado ----------

  const tira = (fibras) => h("div", { class: "tira", "aria-hidden": "true" }, fibras.map((f, i) => {
    const trozo = h("i", { class: `t${i}` });
    trozo.style.flexGrow = f.pct;
    return trozo;
  }));
  const leyenda = (fibras) => h("ul", { class: "mezcla" }, fibras.map((f, i) => h("li", {}, h("i", { class: `t${i}`, "aria-hidden": "true" }), h("strong", {}, pct(f.pct)), " ", nombreCorto(f.id))));
  const nivel = (n) => n ? h("span", { class: "nivel", "aria-hidden": "true" }, [1, 2, 3, 4].map((x) => h("i", { class: x <= n ? "si" : "" }))) : null;
  const fila = (pregunta, valor, motivo, n) => h("div", {}, h("dt", {}, pregunta), h("dd", {},
    valor ? h("strong", {}, valor) : h("span", { class: "estado no_encontrado" }, sinDato), nivel(n), motivo && h("span", { class: "nota" }, motivo)));

  const filasCuidado = (fibras) => {
    const c = cuidados(fibras);
    return [fila("Lavado", c.lavado?.texto, c.lavado?.motivo), fila("Plancha", c.plancha?.texto, c.plancha?.motivo),
      c.lejia && fila("Lejía", "No", "Estropea la lana y la seda.")];
  };
  const fuentes = (ids) => h("section", { class: "fuente" }, h("h2", {}, "De dónde sale"),
    h("ul", { class: "fuentes" }, [...new Set(ids)].map((k) => h("li", {}, enlace(...FUENTES_FIBRAS[k])))),
    h("p", { class: "nota" }, `Consultado el ${fechaLarga(FECHA_FIBRAS)}.`));
  const fuentesDe = (fibras) => [...fibras.flatMap((f) => FIBRAS[f.id].fuentes), ...(fibras.length > 1 ? ["idaho"] : [])];

  function titular(fibras) {
    const [f] = fibras, nombre = nombreCorto(f.id).toLowerCase();
    if (fibras.length === 1) return `${pct(f.pct)} ${nombre}`;
    return f.pct >= 50 ? `Sobre todo ${nombre}` : `Mezcla: lo que más lleva es ${nombre}`;
  }

  function verPrenda(destino) {
    const fibras = leerComposicion(destino.t);
    if (!fibras.length) return ir({ v: "etiqueta" }, { sustituir: true });
    const otras = String(destino.o ?? "").split("~").map((x) => { const [k, t] = x.split("."); return { nombre: Object.hasOwn(OTRAS_PARTES, k) ? OTRAS_PARTES[k] : "", fibras: leerComposicion(x.slice(k.length + 1)) }; }).filter((p) => p.nombre && p.fibras.length).slice(0, 3);
    const total = suma(fibras), tipos = resumenTipos(fibras);
    const notas = fibras.filter((f) => FIBRAS[f.id].nota);
    pintar("ficha resultado", cabecera(),
      h("main", {},
        respuesta([h("span", { class: "marca" }, titular(fibras))], []),
        h("div", { class: "composicion" }, tira(fibras), leyenda(fibras),
          h("p", {}, tipos.map(([t, n], i) => `${i ? ", " : ""}${pct(n)} ${t}`).join(""))),
        h("p", { class: "nota" }, "Según la etiqueta que has escrito.", total < 99.5 && ` Falta por indicar un ${pct(redondo(100 - total))}.`, total > 100 && ` Suma ${pct(total)}: puede ser un redondeo.`),
        h("section", {}, h("h2", {}, "Qué esperar"),
          h("dl", { class: "datos" }, valorar(fibras).map((v) => fila(v.pregunta, v.respuesta, v.motivo, v.nivel))),
          h("p", { class: "nota" }, "Es orientativo: lo calculamos con el peso de cada fibra. El grosor y la forma de tejerla cuentan mucho.")),
        h("section", {}, h("h2", {}, "Cómo cuidarla"),
          h("p", { class: "ojo" }, "Mandan los símbolos de la etiqueta. Si dicen otra cosa, hazles caso."),
          h("dl", { class: "datos" }, filasCuidado(fibras))),
        notas.length > 0 && h("section", {}, h("h2", {}, "Bueno saber"), h("ul", { class: "saber" }, notas.map((f) => h("li", {}, h("strong", {}, `${nombreCorto(f.id)}. `), FIBRAS[f.id].nota)))),
        otras.map((p) => h("section", {}, h("h2", {}, p.nombre), h("div", { class: "composicion clara" }, tira(p.fibras), leyenda(p.fibras)))),
        h("section", {}, h("h2", {}, "Sus fibras"), h("ul", { class: "lista propias" }, fibras.filter((f) => f.id !== "otras").map((f) => botonFibra(f.id)))),
        fuentes(fuentesDe(fibras)),
        boton("Corregir la etiqueta", () => {
          borrador = { aviso: "", partes: [{ nombre: "", fibras: fibras.map((f) => ({ ...f })) }, ...otras.map((p) => ({ nombre: p.nombre, fibras: p.fibras.map((f) => ({ ...f })) }))] };
          ir({ v: "etiqueta" });
        }, { clase: "linea" })),
      barraRopa());
  }

  // ---------- Las fibras, una a una ----------

  const botonFibra = (id) => h("li", {}, h("button", { type: "button", onclick: () => ir({ v: "fibra", f: id }) }, h("strong", {}, FIBRAS[id].nombre), icono("flecha")));

  function verFibras() {
    pintar("ficha", cabecera(),
      h("main", {}, h("h1", {}, "Las fibras"),
        Object.entries(TIPOS).map(([tipo, texto]) => h("section", {}, h("h2", {}, texto),
          h("ul", { class: "lista propias" }, Object.keys(FIBRAS).filter((id) => FIBRAS[id].tipo === tipo).map(botonFibra))))),
      barraRopa());
  }

  function verFibra(destino) {
    const id = Object.hasOwn(FIBRAS, destino.f ?? "") && destino.f !== "otras" ? destino.f : "";
    if (!id) return ir({ v: "fibras" }, { sustituir: true });
    const f = FIBRAS[id], sola = [{ id, pct: 100 }], aguanta = media(sola, "aguanta");
    const nombres = f.otros.split(" ").filter(Boolean).slice(0, 3).join(", ");
    pintar("ficha resultado", cabecera(),
      h("main", {},
        respuesta([h("span", { class: "marca" }, f.nombre), " ", linea(f.tipo ? TIPOS[f.tipo] : "", "sede")], []),
        nombres && h("p", { class: "nota" }, `En las etiquetas también la verás como: ${nombres}.`),
        f.nota && h("p", {}, f.nota),
        h("dl", { class: "datos" }, valorar(sola).map((v) => fila(v.pregunta, v.respuesta, "", v.nivel)),
          fila("¿Aguanta el uso?", aguanta && ["Poco", "Algo", "Bastante", "Mucho"][aguanta - 1], "", aguanta), filasCuidado(sola)),
        h("p", { class: "nota" }, "Habla de la fibra en general. El grosor y la forma de tejerla cuentan mucho, y en el cuidado mandan los símbolos de la etiqueta."),
        fuentes(f.fuentes)),
      barraRopa());
  }

  return { empezar, verEtiqueta, verPegar, verPrenda, verFibras, verFibra };
}
