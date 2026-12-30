// La mascota: un tomate con una pegatina que pregunta de dónde viene. Sale solo donde ayuda: al buscar, cuando no lo sabemos y al pedir una foto.
// Al dar un origen no sale nunca: así no parece que se alegre más por un país que por otro.
export const COLORES = { hoja: "#12492f", tomate: "#ff8061", lechuga: "#e9f4df", blanco: "#ffffff", tinta: "#0c2e1e", gris: "#a7c19f", media: "#3b6850" };
const { hoja: H, tomate: T, lechuga: L, blanco: W, tinta: K } = COLORES;

const trazo = (d, color, ancho = 9) => `<path fill="none" stroke="${color}" stroke-width="${ancho}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
const cuerpo = `<path fill="${T}" d="M100 38C118 20 156 18 176 42C194 64 196 96 189 124C180 164 146 190 100 190C54 190 20 164 11 124C4 96 6 64 24 42C44 18 82 20 100 38Z"/><path fill="none" stroke="${W}" stroke-opacity=".5" stroke-width="8" stroke-linecap="round" d="M25 98C22 84 25 70 34 60"/>`;
const HOJAS = ["M92 44C88 28 92 14 104 4L118 12C108 22 106 32 109 44Z", "M100 38C82 20 54 22 38 42C58 56 82 54 100 38Z", "M100 38C118 54 142 56 162 42C146 22 118 20 100 38Z", "M100 38C80 44 68 60 70 82C90 78 102 62 100 38Z", "M100 38C98 62 110 78 130 82C132 60 120 44 100 38Z"];
const caliz = (c) => HOJAS.map((d) => `<path fill="${c}" d="${d}"/>`).join("");
const ojo = (x, mx = 0) => `<circle cx="${x}" cy="114" r="10" fill="${K}"/><circle cx="${x - 3 + mx}" cy="110.5" r="3.4" fill="${W}"/>`;
const cara = (boca, mx = 0) => ojo(64, mx) + ojo(136, mx) + boca;
const SONRIE = trazo("M85 131Q100 145 115 131", K, 7);
const pegatina = (x, y, giro = -12) => `<g transform="translate(${x} ${y}) rotate(${giro})"><ellipse rx="25" ry="19" fill="${W}" stroke="${H}" stroke-width="4"/>${trazo("M-6-5C-5-12 7-12 7-4C7 1 0 1 0 6", H, 5)}<circle cx="0" cy="12.5" r="3" fill="${H}"/></g>`;
const piernas = (c) => trazo("M76 184V214H62M124 184V214H138", c);

// Cada postura: [caja, dibujo]. «c» es el color de hojas, brazos y piernas: claro sobre fondo oscuro, y al revés.
const POSTURAS = {
  busca: ["-14 -2 240 221", (c) => trazo("M18 134C0 140 -6 154 -2 170", c) + piernas(c) + cuerpo + caliz(c) + cara(`<ellipse cx="86" cy="140" rx="7" ry="8" fill="${K}"/>`, 3) + pegatina(48, 158, 12)
    + `<g class="lupa">${trazo("M184 140C204 146 212 158 204 172", c)}<path stroke="${H}" stroke-width="14" d="M160 132L186 156"/><path stroke="${c}" stroke-width="14" stroke-linecap="round" d="M186 156L204 173"/><circle cx="138" cy="112" r="34" fill="${W}"/><circle cx="138" cy="112" r="17" fill="${K}"/><circle cx="133" cy="105" r="6" fill="${W}"/><circle cx="138" cy="112" r="34" fill="none" stroke="${H}" stroke-width="9"/></g>`],
  duda: ["-28 0 256 220", (c) => trazo("M18 126C-4 122 -14 108 -12 88L-24 82M-12 88L-2 78M182 126C204 122 214 108 212 88L224 82M212 88L202 78", c) + piernas(c) + cuerpo + caliz(c) + cara(trazo("M86 139Q95 131 102 136T116 134", K, 7) + trazo("M52 96Q62 88 74 94M126 92Q138 84 149 94", K, 6), 4) + pegatina(150, 162)],
  foto: ["-56 4 268 215", (c) => trazo("M20 132C2 128 -10 112 -8 96", c) + trazo("M182 128C198 134 204 148 198 164", c) + piernas(c) + cuerpo + caliz(c) + cara(SONRIE, -1) + pegatina(150, 160)
    + `<rect x="-38" y="38" width="46" height="74" rx="8" fill="${W}" stroke="${H}" stroke-width="5"/><rect x="-32" y="46" width="34" height="50" rx="3" fill="${H}"/><circle cx="-15" cy="71" r="10" fill="none" stroke="${T}" stroke-width="4"/><circle cx="-15" cy="104" r="3" fill="${H}"/>${trazo("M-15 26V14M-44 34L-52 26M14 34L22 26", c, 6)}`],
  saluda: ["-14 0 252 219", (c) => trazo("M18 134C2 142 -2 156 8 170M184 122C204 112 212 92 208 70", c) + trazo("M226 60C230 68 230 78 226 86M192 58C188 64 187 70 188 76", c, 7) + piernas(c) + cuerpo + caliz(c) + cara(`<path fill="${K}" d="M82 129H118C118 146 110 153 100 153S82 146 82 129Z"/>`) + pegatina(150, 160)],
};
// Es un adorno: quien usa un lector de pantalla ya tiene el texto de al lado.
export function mascota(postura, { sobreOscuro = false, clase = "" } = {}) {
  const [caja, dibujo] = POSTURAS[postura];
  const svg = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${caja}" class="mascota ${postura} ${clase}" aria-hidden="true">${dibujo(sobreOscuro ? L : H)}</svg>`, "image/svg+xml").documentElement;
  return document.importNode(svg, true);
}
