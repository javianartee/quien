# Root

Web para móvil: escaneas un producto y ves de dónde viene y qué empresa está detrás. También compara el origen de un mismo producto en varios supermercados.

## Partes escondidas

La parte de ropa y «Mejor súper» siguen hechas, pero no se ven. Para volver a sacarlas, abre `config.js` y cambia `ropa: false` o `mejorSuper: false` por `true`.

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

Abre `https://tu-usuario.github.io/quien/pruebas.html` en el ordenador. Tiene un botón que comprueba la conexión con Open Food Facts y, si activas los ejemplos en `config.js`, seis códigos para escanear con el móvil.

| Caso | Cómo probarlo | Qué debe pasar |
|---|---|---|
| Producto encontrado | Escanea un producto Hacendado | Hacendado → Mercadona → Sede en España |
| Marca desconocida | Escanea un producto de una marca que no esté en tu tabla | Producto y marca, y el botón «Solicitar esta marca» |
| Código inexistente | Escribe a mano 2973184062752 | «No encontramos este código» |
| Cámara denegada | En una ventana de incógnito, no des permiso | «La cámara está bloqueada», con la opción de escribir el código o hacer una foto |
| Sin conexión | Abre la web, activa el modo avión y busca «nescafe» | Encuentra Nescafé. Un código real avisa de que no hay conexión |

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

El estado, la fuente y la fecha valen para toda la fila. Si algún dato tiene otros, usa las columnas opcionales: `sede_estado`, `sede_fuente` y `sede_fecha`, y las mismas con `fabricante_`, `fabricado_` o `directivo_`.

`fabricado_en` es opcional: el lugar donde se fabrica la marca, si una fuente lo dice. Si Open Food Facts sabe dónde se fabricó el producto escaneado, la ficha muestra ese dato antes que el de la tabla.

`directivo` y `directivo_cargo` son opcionales: quién dirige la empresa y su cargo. Estos cargos cambian a menudo, así que revísalos cada pocos meses. En el editor, al cambiarlos en una marca se cambian en todas las del mismo grupo que tenían a la misma persona.

`directivo_nacionalidad` y `directivo_nacionalidad_fuente` son opcionales: la nacionalidad de esa persona, en femenino (`española`), y la página que la dice. No la deduzcas del apellido ni del lugar de nacimiento. Sin esa página, no se muestra.

`directivo_nacimiento`, `directivo_lugar_nacimiento` y `directivo_nacimiento_fuente` son opcionales: cuándo y dónde nació, y la página que lo dice. Vale una fecha (`1949-10-08`) o solo el año (`1963`). Son datos personales: ponlos solo si se trata de un directivo conocido y ya los publica su empresa, Wikipedia o la prensa.

`sede_ciudad` y `sede_region` son opcionales: la ciudad de la sede y su comunidad autónoma. Tiene que decir la ciudad la misma fuente que la sede.

`seccion` va vacía, salvo en las marcas y tiendas de moda, donde pone `Ropa`. Esas salen en «Marcas y tiendas», dentro de Ropa.

`propietario` y `propietario_fuente` son opcionales: de quién es la empresa, y la página que lo dice.

`compradores` y `compradores_fuente` son opcionales: cuánta gente compra ahí en España, y la página que lo dice. Escríbelo así: `10,1 millones en 2025`, o `6.ª en 2022` si solo se conoce el puesto. La lista se ordena sola con ese dato.

`wikipedia` es opcional: el artículo sobre la empresa. Si está vacío, la ficha enlaza a la búsqueda en Wikipedia.

La web solo muestra un dato si está Confirmado y tiene fuente y fecha. Si falta algo, dice «No lo hemos encontrado».

## Los colores y la mascota

Los tres colores están al principio de `estilos.css` (`--hoja`, `--tomate` y `--lechuga`) y, para los dibujos, al principio de `mascota.js`. Si cambias uno, cámbialo en los dos sitios.

La mascota sale al buscar, cuando no se sabe algo y al pedir o agradecer una foto. No sale junto a un origen conocido, para que no parezca que se alegra más por un país que por otro.

## Completar los productos que faltan

«Ayudar con fotos», en la portada, enseña 34 productos de compra habitual en cada supermercado de `completar`, en `config.js`, y cuáles faltan. Al añadir uno a `origenes.csv`, pasa solo a «Ya lo sabemos».

Abajo está lo que has escaneado en ese móvil y cuántos productos salieron con origen. «Copiar la lista» copia los códigos, para poder buscar los que faltan.

También se puede añadir un origen sin subir nada: quien tenga una cuenta gratuita en Open Food Facts lo escribe en la ficha del producto y aquí sale solo.

## Recibir fotos de etiquetas

Cuando no sabemos de dónde viene un producto, la web enseña dónde mirarlo en la etiqueta y deja enviar una foto.

1. Escribe en `config.js` el correo donde quieres recibirlas. Se ve en el código de la web: usa uno creado solo para esto. Sin correo, la web no pide fotos.
2. Sube los archivos y envía tú la primera foto desde la web. FormSubmit te mandará un correo para activar el servicio: ábrelo y confirma. Hasta entonces no llega ninguna foto.
3. Ese correo trae también una clave larga. Si la pones en `claveFotos`, tu correo deja de verse en el formulario de las fotos.

Cada correo trae la foto, el producto, su código y lo que ha escrito la persona. Mira siempre la foto antes de añadir el dato a `origenes.csv`: pon `Confirmado` solo si se lee. La fuente es la propia foto: súbela junto a los demás archivos con el nombre `etiqueta-CÓDIGO.jpg` y pon su dirección, por ejemplo `https://javianartee.github.io/quien/etiqueta-8400000000000.jpg`.

## Cambiar los supermercados

Están en `supermercados.csv`, que se abre con Excel. Lleva una línea por dato, con estas columnas: `supermercado`, `dato`, `valor`, `detalle`, `estado`, `fuente` y `fecha`.

- **dato** puede ser `grupo`, `propietario`, `sede`, `directivo`, `directivo_grupo`, `tiendas`, `marcas` o `ensenas` (otras cadenas suyas).
- En `marcas` y `ensenas`, separa los nombres con comas. Si una marca propia está también en `marcas.csv`, la ficha enlaza con ella.
- `directivo_nacionalidad` y `directivo_grupo_nacionalidad` son opcionales: la nacionalidad de esa persona, en femenino, con su propia fuente.
- `directivo_nacimiento` y `directivo_grupo_nacimiento` son opcionales: la fecha va en `valor` y el lugar en `detalle`.
- `sede_ciudad` es opcional: la ciudad va en `valor` y la comunidad autónoma en `detalle`.
- `zona` es opcional: agrupa las cadenas de un mismo lugar, por ejemplo Andalucía.
- Para añadir un supermercado, copia las líneas de otro y cambia los datos.

Guárdalo como CSV con el mismo nombre y súbelo a GitHub. Aquí también se muestra solo lo Confirmado con fuente y fecha.

## Cambiar los orígenes de la lista de la compra

Están en `origenes.csv`, que se abre con Excel. Lleva una línea por artículo de un supermercado: `producto`, `supermercado`, `articulo`, `origen`, `clase`, `detalle`, `estado`, `fuente` y `fecha`.

- **producto** es el tipo, tal como aparece en la aplicación: `Manzanas`, `Salmón`. La lista completa está en `origenes.js`.
- **supermercado** tiene que llamarse igual que en `supermercados.csv`.
- **origen** es el país. Si la ficha nombra varios, sepáralos con ` / `.
- **clase** va vacía si es el país de origen. Pon `zona` si es una zona de pesca, o `elaborado` si solo se sabe dónde se ha elaborado. Esas dos no cuentan como origen en el porcentaje.
- **estado** es `Confirmado`, o `La empresa no lo publica` si la ficha no dice el origen.
- **codigo** es opcional: el código de barras, si la ficha lo publica. Al escanear ese producto saldrá este origen como Confirmado.
- **alcance** es opcional. Pon `marca` si la fuente habla de todo ese producto en la marca del supermercado, por ejemplo «toda la leche de Dia es de España». Al escanear uno de esa marca del que no se sabe más, saldrá «Suele venir de».
- **fecha** es el día en que se miró. A los tres meses, la aplicación avisa de que puede haber cambiado.

## Antes de abrirla al público

1. Revisa las marcas reales de la tabla y abre sus fuentes.
2. Comprueba que `config.js` tiene tu correo y `mostrarEjemplos: false`. Las 5 marcas de EJEMPLO siguen en la tabla, pero ocultas.

## Límites

- Open Food Facts permite 15 consultas de producto por minuto desde cada conexión. Si se superan, la web pide esperar un minuto.
- Si una marca no está en `marcas.csv`, la web pregunta a Wikidata de qué grupo es y lo enseña como «Sin verificar». Las reglas están en `abierta.js`. Para que salga como «Confirmado», añádela a la tabla con su fuente.
- Los avisos y las solicitudes te llegan por correo. No se guardan en ninguna lista.
- El fabricante es un dato de la marca, no de cada producto. La ficha lo advierte.

## Cosméticos e higiene

El escáner pregunta primero a Open Food Facts. Si el código es de un cosmético o de otro producto, esa base lo dice y la web consulta a su hermana: Open Beauty Facts, Open Products Facts u Open Pet Food Facts. Los ingredientes solo aparecen si alguien los ha anotado allí.

## La parte de ropa

- `fibras.js` tiene los datos de cada fibra, sus fuentes y cómo se leen los textos. Las notas van de 1 (poco) a 4 (mucho). Si una fuente no dice algo, se deja sin poner y la web muestra «No lo hemos encontrado».
- `ropa.js` tiene las pantallas.
- En las mezclas se hace una media según el peso de cada fibra, y solo si se conoce el dato de al menos el 80 % de la prenda.
- Los porcentajes se comprueban: si no suman 100, la web avisa.
