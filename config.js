// Lo único que necesitas cambiar a mano. Guarda el archivo y vuelve a subirlo.
export default {
  // Nombre que aparece en la web.
  nombre: "Root",
  // La frase que explica qué hace. Sale al compartir la web.
  lema: "De dónde viene lo que compras",

  // Correo donde recibirás las fotos de etiquetas, los avisos de error y las solicitudes de marcas.
  // Sin correo, la web no pide fotos.
  // Será público: usa uno creado solo para esto. Ejemplo: "avisos@tudominio.es"
  correo: "javianarte@hotmail.com",

  // Opcional: la clave que da FormSubmit al activar el correo. Con ella, las fotos llegan sin que se vea tu correo en el formulario.
  claveFotos: "",

  // Partes escondidas por ahora. No se han borrado: pon true y vuelven a salir.
  ropa: false,
  mejorSuper: false,

  // Supermercados que queremos completar primero, en «Ayudar con fotos». Con el mismo nombre que en supermercados.csv.
  completar: ["Mercadona", "Lidl", "Dia"],

  // Pon false cuando tengas tus propias marcas: oculta las 5 marcas de EJEMPLO
  // y los códigos de barras de prueba.
  mostrarEjemplos: false,
};
