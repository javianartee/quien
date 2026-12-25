// Cámara y lectura del código. Usa el mismo lector en iPhone y en Android.
import { prepararLector, leerBarras } from "./zxing.js";
import { leerCodigo } from "./nucleo.js";

export const precargarLector = () => prepararLector().catch(() => {});

function primerCodigo(resultados) {
  for (const r of resultados) {
    const { codigo } = leerCodigo(r.text);
    if (r.isValid !== false && codigo) return codigo;
  }
  return null;
}

// Un código torcido o algo borroso se lee mejor si se enfoca y se gira la imagen.
// Cada fotograma prueba una de estas formas; una foto las prueba todas.
export const PASADAS = [
  { giro: 0, enfocar: false },
  { giro: 0, enfocar: true, ampliar: true },
  { giro: 45, enfocar: true },
  { giro: 30, enfocar: true },
  { giro: -30, enfocar: true },
];

function enfocar(imagen) {
  const { data, width: w, height: h } = imagen;
  const g = new Float32Array(w * h), t = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
  for (let y = 0; y < h; y++) {
    const f = y * w;
    for (let x = 0; x < w; x++) {
      const a = x > 1 ? x - 2 : 0, b = x ? x - 1 : 0, c = x < w - 1 ? x + 1 : x, d = x < w - 2 ? x + 2 : w - 1;
      t[f + x] = (g[f + a] + 4 * g[f + b] + 6 * g[f + x] + 4 * g[f + c] + g[f + d]) / 16;
    }
  }
  for (let y = 0; y < h; y++) {
    const f = y * w, a = Math.max(0, y - 2) * w, b = Math.max(0, y - 1) * w, c = Math.min(h - 1, y + 1) * w, d = Math.min(h - 1, y + 2) * w;
    for (let x = 0; x < w; x++) {
      const suave = (t[a + x] + 4 * t[b + x] + 6 * t[f + x] + 4 * t[c + x] + t[d + x]) / 16;
      const i = (f + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = g[f + x] + 3 * (g[f + x] - suave);
    }
  }
}

const lienzos = [document.createElement("canvas"), document.createElement("canvas")];
const pinceles = lienzos.map((l) => l.getContext("2d", { willReadFrequently: true }));

// Busca un código en una zona de la imagen. Devuelve el código o null.
export async function leerZona(fuente, [x, y, w, h], pasada, lado = 1280) {
  const r = Math.min(1, lado / Math.max(w, h));
  const [l, l2] = lienzos, [c, c2] = pinceles;
  l.width = Math.round(w * r); l.height = Math.round(h * r);
  if (pasada.giro) {
    c.fillStyle = "#888";
    c.fillRect(0, 0, l.width, l.height);
    c.translate(l.width / 2, l.height / 2);
    c.rotate((pasada.giro * Math.PI) / 180);
    c.translate(-l.width / 2, -l.height / 2);
  }
  c.drawImage(fuente, x, y, w, h, 0, 0, l.width, l.height);
  let imagen = c.getImageData(0, 0, l.width, l.height);
  if (pasada.enfocar) enfocar(imagen);
  if (pasada.ampliar && Math.max(l.width, l.height) <= 900) {
    c.putImageData(imagen, 0, 0);
    l2.width = l.width * 2; l2.height = l.height * 2;
    c2.drawImage(l, 0, 0, l2.width, l2.height);
    imagen = c2.getImageData(0, 0, l2.width, l2.height);
  }
  return primerCodigo(await leerBarras(imagen));
}

// Enciende la cámara. Devuelve { parar, linterna } o lanza un error con .motivo:
// "denegada", "sin-camara", "ocupada" o "no-compatible".
export async function abrirCamara(video, alLeer) {
  const error = (motivo) => Object.assign(new Error(motivo), { motivo });
  if (!navigator.mediaDevices?.getUserMedia) throw error("no-compatible");
  let flujo;
  try {
    flujo = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
    });
  } catch (e) {
    if (e.name === "NotAllowedError" || e.name === "SecurityError") throw error("denegada");
    if (e.name === "NotFoundError" || e.name === "OverconstrainedError") throw error("sin-camara");
    throw error("ocupada");
  }

  let activa = true;
  const pista = flujo.getVideoTracks()[0];
  const parar = () => {
    activa = false;
    flujo.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
  };
  try {
    video.srcObject = flujo;
    await video.play();
    await prepararLector();
  } catch {
    if (activa) parar();
    throw error("ocupada");
  }

  (async () => {
    // Un código solo se acepta si se lee igual dos veces: evita lecturas equivocadas.
    let paso = 0, anterior = null;
    while (activa) {
      if (video.readyState >= 2 && video.videoWidth) {
        // Se analiza solo la franja central de lo que se ve en pantalla.
        const caja = video.getBoundingClientRect();
        const escala = Math.max(caja.width / video.videoWidth, caja.height / video.videoHeight) || 1;
        const w = Math.min(video.videoWidth, caja.width / escala);
        const h = Math.min(video.videoHeight, caja.height / escala) * 0.6;
        const zona = [(video.videoWidth - w) / 2, (video.videoHeight - h) / 2, w, h];
        const codigo = await leerZona(video, zona, PASADAS[paso]).catch(() => null);
        if (codigo && codigo === anterior && activa) {
          parar();
          navigator.vibrate?.(60);
          alLeer(codigo);
          return;
        }
        if (codigo) anterior = codigo; // se repite la misma pasada para confirmarlo
        else paso = (paso + 1) % PASADAS.length;
      }
      await new Promise((r) => setTimeout(r, 50));
    }
  })();

  const tieneLinterna = Boolean(pista.getCapabilities?.().torch);
  let encendida = false;
  return {
    parar,
    linterna: tieneLinterna
      ? async () => {
          await pista.applyConstraints({ advanced: [{ torch: !encendida }] });
          return (encendida = !encendida);
        }
      : null,
  };
}

// Lee el código de una foto. Devuelve el código o null.
export async function leerFoto(archivo) {
  await prepararLector();
  const url = URL.createObjectURL(archivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const zona = [0, 0, img.naturalWidth, img.naturalHeight];
    for (const lado of [1600, 2600]) {
      for (const pasada of PASADAS) {
        const codigo = await leerZona(img, zona, pasada, lado);
        if (codigo) return codigo;
      }
      if (Math.max(img.naturalWidth, img.naturalHeight) <= lado) break;
    }
    return null;
  } finally { URL.revokeObjectURL(url); }
}
