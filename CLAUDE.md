# LaTengo TCG

Página web para llevar colecciones de cartas Pokémon: https://mjimenezq.github.io/latengo/

Háblame en español de Chile, corto y claro.

## Qué ve cada uno

- Sin sesión: una colección de ejemplo con cartas y costos inventados (`demo.json`, la arma `herramientas/demo.mjs`). No usa mis cartas.
- Por ahora nadie más puede crear su colección: sale "Próximamente" y se juega con el ejemplo, sin guardar. Se abre con `ABIERTO` en `index.html`.
- Yo: mi álbum con mis fotos y lo que pagué. Se abre una vez por equipo con mi link privado (`#mio=`).
- Con un link con clave (`#ver=`): mi álbum sin costos, o la lista de cartas de un amigo. Lleva también mis carpetas y su orden (`carpV`), y abre en la carpeta desde donde lo compartí.

## Lo privado

Lo que pagué por mis cartas está en `../datos-privados-album/compras.json` (carpeta IA y Desarrollo, al lado del repo). `cartas` trae lo pagado por carta y se cruza con `cards.json` usando `s` y `n`; `exacto` true es el precio real y false una parte estimada de un lote. `compras` trae el total de cada compra.

**Es privado: no lo copies al repo, no lo subas a GitHub y no lo muestres en la página pública. Úsalo solo cuando yo te pregunte cuánto pagué o cuánto he ganado. Cuando te cuente una compra nueva, súmala a ese archivo.** Tampoco escribas montos en este archivo ni en los commits.

- En esa carpeta también están qué cartas tengo (`mi-coleccion.json`), mis fotos originales, la llave (`llave.txt`) y mi link privado (`mi-link.txt`).
- Una carta mía de un set que no está en el álbum va en `sueltas` de `compras.json` y viaja al final del link privado. Al abrirlo se agrega solo si falta en ese equipo.
- `mio.bin` y `fotos/*.bin` son mi lista y mis fotos, cifradas con esa llave. Se rehacen con `node ../datos-privados-album/preparar.mjs`. Nunca llevan costos.
- `node ../datos-privados-album/link.mjs` rehace mi link privado, que es el único que lleva los costos. Van después del `#`, así que no pasan por el servidor.
- La nube: `nube/worker.js` (Cloudflare, base D1, `nube/tablas.sql`) guarda costos, estados y cartas agregadas, cifrados en mi equipo con una llave aparte. Esa llave solo viaja en mi link corto (`#mi=`), nunca en el de amigos ni en el repo. Se prende poniendo la dirección en `NUBE` de `index.html`; vacía, todo queda en cada equipo.
- El link depende del orden y la cantidad de cartas de `cards.json`: no reordenar ni borrar. Si se agregan cartas, hay que rehacer el link.

## Cómo funciona

- HTML, CSS y JS puro en `index.html`, sin frameworks ni build.
- `cards.json`: una carta por línea. `s`=set, `n` y `lab`=número, `usd`=TCGplayer versión normal, `u1`=TCGplayer 1ª edición, `min` y `best`=TCGmatch (la más barata de cada estado), `dex`=Pokédex, `tp`=producto TCGplayer. No dice cuáles tengo.
- `historial.json` y `historial-1ed.json`: el precio de cada producto de TCGplayer en el tiempo, en centavos de dólar, para los gráficos.
- `actualizar.mjs` refresca precios. GitHub Actions lo corre tres veces al día (12:07, 17:07 y 21:07 de Chile) y hace commit: siempre `git pull` antes de editar.
- `cartas/`: catálogo de TCGdex en inglés (21 mil cartas). `sets.json` trae los sets y qué carta del álbum es cada una, `cartas.json` las cartas y `indice.bin` los vectores para reconocer fotos. El índice sigue el orden de `cartas.json`: si cambia uno, se rehacen los dos. Las cartas ya publicadas no cambian de lugar, porque los links de amigos dependen de ese orden. Un logo `sx:` viene de Scrydex.
- `escaner.js` y `vision.js`: reconocen la carta dentro del teléfono, la foto no se sube. En una foto guardada la buscan en toda la foto (`etapas` y `encuadra`), no solo al centro; con la cámara, alrededor del marco.
- Sesión: por ahora es solo un nombre en localStorage, sin clave. Las cartas y colecciones agregadas quedan en `tengo_<nombre>` y `colecciones_<nombre>`; una colección con `r` se arma sola por regla.
- Estado: `COND` tiene cuánto vale cada uno. El de mis cartas viene en `mio.bin`; lo que cambio en mi equipo va en `pagado.e` y manda. El de las agregadas va en su propio registro. `#estados` sirve para cambiar muchas. "Mi valor" (`pagado.m`, o `m` en las agregadas) es lo que anoto a mano en dólares: manda sobre la estimación, queda en mi equipo y no se comparte.
- Amigos: `#amigo=...` lleva qué cartas tiene cada uno, sin servidor y nunca con costos. Los guardados quedan en `amigos_<nombre>`.
- La página no puede leer TCGmatch directo (CORS), por eso existe el script.

## Reglas

- Carpetas: una colección por regla con varios sets (`r.s` separados por coma, `esCarp`) sale arriba en Mis Colecciones y suma una tabla de set por rareza y las ideas de orden (`HOJAS`), que la dibujan como una carpeta de 360 (40 páginas de 9 bolsillos, tapa de cuero por idea en `CUERO`): `pintaCar` la arma, `irA`/`pasaH` giran la hoja, una página en celular y dos en pantalla ancha. Solo existen las hojas a la vista. `armonia` ordena por el color medido del dibujo (`TINTE`), con la mejor carta al centro. `dex` (Los 151) lleva todas las cartas que se tienen de los 151 de Kanto, en orden de Pokédex (Lugia y Ho-oh van solo en Johto), y al final los entrenadores que tengo y las energías de Base y las especiales de Rocket (las básicas de Gym no van); en «Los 151» esas 9 energías llenan la página 1, que en la carpeta va sola, para que Charmeleon y Charizard queden frente a frente; `MUEVE` y `juntoE` corren unas pocas familias para que ninguna carta quede sola al dar vuelta la hoja. En Kanto la última página guarda lugar para la Rainbow Energy (`JOYAS`); parte con un espacio por cada Pokémon que falta, que muestra su carta más barata. Si tengo otra carta de ese Pokémon fuera de la carpeta, va de suplente en vez del espacio, solo de la época, nunca modernas (`supl`). Un parche ocupa su bolsillo mientras no tenga otra de ese Pokémon o entrenador (`mia`). Con sets de Neo en la carpeta pasa a ser «Los 251» (`con251`, Kanto y Johto): es mi colección futura, para ir de a poco. Con solo sets de Neo es la carpeta Johto (`conJoh`), que sigue a Kanto: del 152 al 251, con espacio para todos los que faltan (los 100 llenan justo 12 páginas); cada espacio muestra la versión de Neo más barata en cualquier estado e idioma (`PRIM`, lista fija; él eligió puro Neo, sin Expedition ni las que siguen), y las que tengo de otro set, como el Porygon2 de Aquapolis, no cuentan, después las demás cartas de Neo (`masN`: más versiones de Johto, los Unown y los de Kanto junto a los míos de `kanNeo`), solo las baratas (`BARAT`, lista fija que vale también para los entrenadores y energías que faltan: él quiso los 100 Pokémon más lo barato, sobre 200 cartas), y al final los entrenadores y energías: los entrenadores que tengo, los que faltan y todas las energías juntas al final (`falE`: entrenadores, energías básicas y especiales). `soloC` arma la carpeta solo con las que se tienen, sin huecos. «Como lista» (`hoja` vacía) vuelve a la grilla con precios. Las fotos propias se recortan de su grilla con `recorta` y se sueltan: no volver a usar la grilla entera de fondo, pega el teléfono. Santo Grial (Base, Jungle, Fossil, Rocket y las promos de Wizards) es la mía y vive en mis colecciones, no en el repo. También puede ser de 480 (12 por página, `porH`): lo elegido va en `hojab` por colección y parte en 12 si no cabe en 360. Si la colección pasa de 400 cartas, parte solo con las que se tienen. Mis carpetas: Santo Grial, Kanto (los 4 primeros sets, Gym y promos) y De Base a Neo; Expedition y Aquapolis las siento más modernas y van aparte. «La era Wizards» son todos los sets que imprimió Wizards, de Base (1999) a Skyridge (2003). La quiero llena y linda con lo que tengo: no empujar a completar.
- Una sola moneda por vista, nunca dos juntas: dólares de entrada y pesos con el botón de arriba (`mon`, también en cada set y gráfico). Todo monto pasa por `us`, `us0` (reciben dólares) o `clp` (recibe pesos), que escriben en la moneda elegida; `usF` y `clpF` son fijas. Lo pagado se guarda siempre en pesos. En una casilla, viendo en dólares, un número grande sin "US$" se toma como pesos (`leeM`).
- No todo es dinero: cada carta muestra siempre dos precios, y no se saca ninguno: el internacional (según edición y estado, y al abrirla dice de dónde sale) y, con la bandera, el de TCGmatch. En mi equipo, también lo que me costó, en chico, y debajo, con una flecha verde chica y traslúcida, la ganancia contra el internacional; si va abajo, flecha burdeo suave; a la par (hasta 3%), "Even" en gris. El detalle va plegado en "Precios y detalles". Las que me faltan avisan "Conviene acá" (la regla de Oportunidades) o "Dejar para un viaje" si acá son harto más caras, sin contar envío ni impuestos. Las de viaje se juntan en `#viaje`. El valor de la colección usa el internacional.
- `actualizar.mjs` usa la API interna de TCGmatch, que pide no recorrerla: no sumarle más consultas. La oficial está en developers.tcgmatch.cl.
- Por ahora la página es para mí: mis sets, mis cartas y mis ofertas. Cuentas para otros, más adelante.
- El gráfico de mi colección es de línea, con semana, mes, 3 meses, 6 meses, año y todo. En la portada, lo pagado aparece solo al tocar la i. En el portafolio va chico y apagado, y por set queda plegado: lo que destaca es cuánto vale y cuánto gano.
- La portada dice, en porcentaje (y en plata con el ojito), el ROI desde el comienzo y, debajo, cuánto cambió el último día. Si baja va en gris, nunca en rojo. En el portafolio está el día a día (7 días) y qué cartas lo movieron. `historial.json` guarda un precio por día del último mes.
- En el gráfico, hoy lo marca una carta: parte con mi Dragonite japonés de Fossil y en la ficha de cualquier carta se cambia con "Usar en mi gráfico". Con Magic, que también se pueda elegir una de goblins.
- Estilo de los sets (`.lux` en `index.html`): inspirado en TCG Pocket y TCG Live, con rayos y brillo del color del set, letra Lilita One en títulos y cifras, anillo holográfico con el porcentaje, un rombo por cada 25% y estrella al completarlo, y las cartas que faltan en fila. Las carpetas muestran el porcentaje, no el valor, y su portada usa la foto oficial. La rareza va con los símbolos de las cartas (círculo, rombo, estrella): `ra` en cards.json (1 común, 2 infrecuente, 3 rara, 5 especial; la holo sale de `holo`), y en el catálogo sale de `rar`. También va en las carpetas (`porRz`) y en "Por rareza" de la portada (`#rareza-1` a `#rareza-5`). La portada (`.hero`) y el portafolio llevan el mismo estilo, con los colores del logo: amarillo, coral y morado.
- Orden de la portada: primero mis sets y "Ver todas mis cartas", que es lo más importante (mirar cada carta y cuánto vale); después Oportunidades, grande; y al final el valor total. Ese total parte tapado y se ve con el ojito (`verV`). Lo invertido solo sale al tocar la i (`verI`), también en el portafolio. Los porcentajes se ven siempre. Al recargar vuelve a taparse.
- Magic, solo Premodern (`#magic`, solo para mí): los 29 sets de premodernmagic.com y todas las reimpresiones legales en torneo, también las modernas. `magic.mjs` arma `magic/cartas.json` con Scryfall (cada 3 días, en la misma tarea de precios) y `magic.js` es la vista. Mis cartas van en `pagado.mg`, que viaja cifrado a la nube. Scry no se lee: solo un botón que copia el nombre. TCGmatch, solo el link de búsqueda.
- Nunca mostrarle a otro lo que pagué: el repo es público. En mi equipo queda en localStorage `pagado`, y ningún link para amigos lo lleva.
- Una baja de precio se muestra como "Precio bajo, oportunidad de compra", nunca en rojo ni como pérdida, y sin prometer que va a subir. Única excepción, pedida por mí: la línea chica por carta, en burdeo suave.
- Lo que un vendedor marca HP se considera MP, en mis compras y al valorar ofertas (la etiqueta HP se sigue viendo). Las que quedaron HP por mi propia foto no cambian.
- Idiomas: cada carta mía lleva la bandera de su idioma (español España, portugués Portugal). Una japonesa usa su propio precio de TCGplayer (`j`, producto `tj`, unidos con `herramientas/japonesas.mjs`), sin pasar de la inglesa; las en español siguen con el precio de la inglesa. Todos los sets muestran siempre los menús de idioma, moneda y calidad. Cada set dice cuánto falta en inglés, español (80%, según lo que piden en Chile) o japonés; First Partner y las promos no tienen precio japonés.
- Sirven Unlimited, 1ª edición y japonesas. En los sets antiguos me sirve cualquier estado (tengo hartas MP y HP); en los modernos, buen estado.
- El set 30 aniversario va sin las Mew RGB, pero con First Partner.
- Mis fotos se ven naturales, sin contraste fuerte.
- Las fotos de las que me faltan se enlazan desde TCGplayer, no se copian. Una mía sin foto propia muestra la oficial, sin aviso de que falta.
- Probar en ancho de celular (390 px) antes de subir.

## Probar en el PC

`python -m http.server` y abrir http://localhost:8000. Con doble clic en `index.html` no cargan las cartas.
