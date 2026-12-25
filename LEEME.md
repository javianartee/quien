# ¿Quién hay detrás?

Web para móvil. Escaneas un producto o buscas una marca y ves qué empresa está detrás.

## Publicarla en GitHub Pages (gratis)

Hazlo desde un ordenador. La cámara solo funciona cuando la web está publicada, porque el móvil exige una dirección https.

1. Descomprime el archivo .zip.
2. Crea una cuenta en github.com. Tu nombre de usuario formará parte de la dirección de la web.
3. Pulsa **+**, **New repository**. Ponle un nombre corto, por ejemplo `quien`. Marca **Public** y pulsa **Create repository**.
4. En la página que aparece, pulsa **uploading an existing file**.
5. Abre la carpeta descomprimida, selecciona todos los archivos de dentro (no la carpeta) y arrástralos a la página. Pulsa **Commit changes**.
6. Ve a **Settings**, **Pages**. En **Branch** elige `main` y `/ (root)`. Pulsa **Save**.
7. Espera unos minutos y recarga esa página. Aparecerá la dirección: `https://tu-usuario.github.io/quien/`.

GitHub Pages no permite usar este alojamiento gratuito para tiendas ni negocios en línea. Si la web pasa a ser comercial, súbela a otro alojamiento: son los mismos archivos.

## Primeros ajustes

En GitHub, abre `config.js`, pulsa el lápiz y escribe tu correo entre las comillas de `correo`. Será público: usa uno creado solo para esto. Hasta entonces, los avisos de error solo se pueden copiar.

## Probarla

Abre `https://tu-usuario.github.io/quien/pruebas.html` en el ordenador. Tiene un botón que comprueba la conexión con Open Food Facts y seis códigos para escanear con el móvil.

| Caso | Cómo probarlo | Qué debe pasar |
|---|---|---|
| Producto encontrado | Escanea «Marca con todos los datos» | Brumeña → Grupo Ficticio Alfa → Sede en Portugal |
| Marca desconocida | Escanea cualquier producto de tu cocina | Producto y marca, y el botón «Solicitar esta marca» |
| Código inexistente | Escanea «Código inexistente» | «No encontramos este código» |
| Cámara denegada | En una ventana de incógnito, no des permiso | «La cámara está bloqueada», con la opción de escribir el código o hacer una foto |
| Sin conexión | Abre la web, activa el modo avión y busca «brumena» | Encuentra Brumeña. Un código real avisa de que no hay conexión |

Si Open Food Facts no tiene un producto de tu cocina, verás «No encontramos este código». Prueba con otro.

## Cambiar la tabla de marcas

1. Abre `https://tu-usuario.github.io/quien/editor.html`.
2. Añade marcas a mano o pulsa **Importar CSV**. El editor señala lo que falta: fuente, fecha, estado o marcas repetidas.
3. Pulsa **Descargar marcas.csv** y después **Abrir la página de subida en GitHub**. Arrastra el archivo y pulsa **Commit changes**.

El archivo debe llamarse exactamente `marcas.csv`. Si el navegador lo ha llamado `marcas (1).csv`, cámbiale el nombre. La web se actualiza en unos minutos.

Cualquiera puede abrir el editor, pero nadie puede cambiar tu web desde él: para publicar hay que entrar en tu cuenta de GitHub.

### Columnas

`marca`, `grupo`, `pais_sede`, `fabricante`, `estado`, `fuente`, `fecha`

- **estado**: `Confirmado`, `La empresa no lo publica` o `No lo hemos encontrado`.
- **fuente**: enlace completo, con `https://`.
- **fecha**: `2026-12-22` o `22/12/2026`.

El estado, la fuente y la fecha valen para toda la fila. Si la sede o el fabricante tienen otros, usa las columnas opcionales: `sede_estado`, `sede_fuente`, `sede_fecha`, `fabricante_estado`, `fabricante_fuente` y `fabricante_fecha`.

La web solo muestra un dato si está Confirmado y tiene fuente y fecha. Si falta algo, dice «No lo hemos encontrado».

## Antes de abrirla al público

1. En el editor, pulsa **Borrar las marcas de EJEMPLO** y sube la tabla.
2. En `config.js`, cambia `mostrarEjemplos: true` por `mostrarEjemplos: false`.

## Límites

- Open Food Facts permite 15 consultas de producto por minuto desde cada conexión. Si se superan, la web pide esperar un minuto.
- Los avisos y las solicitudes te llegan por correo. No se guardan en ninguna lista.
- El fabricante es un dato de la marca, no de cada producto. La ficha lo advierte.
