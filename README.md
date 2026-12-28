# LaTengo TCG

Página web para llevar una colección de cartas Pokémon. Quien entra ve una colección de ejemplo y puede jugar con ella; armar la propia dice "Próximamente". La mía es privada: va cifrada y se abre solo con mi link.

## Dónde se ve

https://mjimenezq.github.io/Tool-TCG-Collector/

Se publica con GitHub Pages desde la rama `main`, carpeta raíz (Settings, Pages). Cada cambio en `main` aparece en uno o dos minutos.

## Actualizar los precios

- **Solo:** GitHub corre `actualizar.mjs` tres veces al día, cerca de las 12:07, 17:07 y 21:07 de Chile (`.github/workflows/precios.yml`). No necesita el PC encendido. La primera pasada del día revisa todas las cartas; las otras dos, la mitad: las que están en oferta y las de más valor.
- **El botón Actualizar** de la página trae los últimos precios publicados. No le pregunta a TCGmatch en el momento.
- **Cuando quiera:** en GitHub, pestaña Actions, "Actualizar precios", botón "Run workflow".
- **Desde el PC:** `git pull`, luego `node actualizar.mjs`, y subir los cambios. Necesita Node 18 o superior.

Si TCGmatch bloquea a GitHub, la tarea falla, no cambia nada y queda la opción del PC.

## Los precios

- **Valor aproximado (≈):** el internacional de TCGplayer en pesos, según edición y estado. Es el único que se ve en la grilla.
- **En Chile (con la bandera):** lo más barato a la venta en TCGmatch. Está en "Precios y detalles" y en Oportunidades. Solo lo tienen las cartas del álbum.
- **Más barata afuera:** sale si todas las ofertas de Chile piden al menos 15% y $15.000 más que su valor internacional. No cuenta envío ni impuestos.

Ojo: TCGmatch pide no recorrer su API interna, que es la que usa `actualizar.mjs`, y ofrece una oficial en https://developers.tcgmatch.cl. La gratis alcanza para unos 330 precios al mes. Antes de crecer hay que pedirles permiso o pasarse a esa.

## Precio según el estado

TCGplayer da un solo precio por carta: el de una casi nueva y en inglés. Para los otros estados la página estima un porcentaje de ese precio, según la época de la carta. Se cambian en `COND` dentro de `index.html`.

| Estado | Antes de 2003 | Desde 2003 |
|---|---|---|
| Poco jugada (LP) | 65% | 82% |
| Jugada (MP) | 34% | 65% |
| Muy jugada (HP) | 25% | 45% |
| Dañada (DMG) | 17% | 30% |

"Completarlo en Chile" usa el estado elegido: la más barata a la venta en ese estado o mejor y, si nadie la vende, el valor internacional de ese estado (sale como estimada).

El de mis cartas va en `mio.bin`, cifrado. Lo que yo cambie al abrir una carta, o en `#estados` para muchas seguidas, queda guardado solo en ese equipo y manda sobre lo publicado.

Las siglas de la foto son las que usan las tiendas: NM casi nueva, LP poco jugada, MP jugada, HP muy jugada, DMG dañada.

Cómo se puso el de las mías el 28 de diciembre de 2026: 30 aniversario casi nuevas (del sobre al protector), Base y Jungle jugadas, Rocket casi nuevas y el resto poco jugadas. Después Claude miró las fotos una por una y cambió las que se veían claramente mejor o peor. Son solo del frente, así que no se ve el reverso.

De dónde salen: el 28 de diciembre de 2026 comparé 29.448 publicaciones de TCGmatch de 685 cartas, siempre dentro de la misma carta e idioma. Lo típico es que pidan 88%, 74%, 50% y 40% de lo que piden por una casi nueva, pero varía mucho de una carta a otra. Los porcentajes de la tabla son una estimación.

Precio real por estado hay en JustTCG (1.000 consultas gratis al mes, sin uso comercial). Necesita una cuenta y una clave, y la clave tendría que ir en GitHub Actions, nunca en la página.

Mis Base Set de 1ª edición en español: TCGplayer no tiene ese precio. `ue` es el de la 1ª edición en inglés (producto `t1`) y la página cuenta el 25% (`B1ES`), más el ajuste por estado. El 28 de diciembre de 2026, en eBay las comunes casi nuevas se pedían cerca del 30% de la inglesa. Es lo que piden, no lo vendido.

## Ranking de oportunidades

Compara lo que piden en TCGmatch con el valor internacional, rebajado según el estado y a 70% si no está en inglés.

Con una colección armada salen primero las ofertas de los sets que se están juntando (desde un 10% del set). "Todos los sets" muestra el resto. Solo hay ofertas de los 17 sets de `cards.json`. "Nueva" es la que apareció o bajó de precio el último día revisado.

Las 1ª edición solo se comparan con ofertas de 1ª edición, porque su precio es otro.

## Amigos y colecciones a tu gusto

- **Amigos:** no hay servidor. "Compartir mi colección" arma un link con el nombre y qué cartas hay, sin costos. Es una foto de ese día: si agrego cartas, mando otro. Guarda un bit por carta en el orden de `cartas/cartas.json`, así que las cartas publicadas no pueden cambiar de lugar.
- **Colecciones a tu gusto:** se arman solas con una regla (Pokémon, rareza, tipo o ilustrador). Las ideas de la portada están en `IDEAS`, dentro de `index.html`.

## Verla en el PC antes de subirla

`python -m http.server` y abrir http://localhost:8000. Con doble clic en `index.html` no cargan las cartas.

## Archivos

- `cards.json`: una carta por línea, de los 17 sets que sigo. `usd` es TCGplayer en su versión normal, `u1` el de la 1ª edición, `min` es lo más barato en TCGmatch y `best` son las más baratas de cada estado (precio, estado, idioma, un 1 si es 1ª edición y el día en que apareció o bajó).
- `demo.json`: la colección de ejemplo, con cartas al azar y costos inventados. La arma `herramientas/demo.mjs`.
- `mio.bin` y `fotos/`: mi lista de cartas y mis fotos, cifradas. Sin la llave no se pueden abrir.
- `meta.json`: fecha y hora de los precios, valor del dólar y el último día en que se revisaron todas las cartas.
- `dex` es el número de Pokédex y `tp` el producto de TCGplayer, para enlazar la foto de las que faltan.
- `logo.svg`: el logo y el ícono de la pestaña: un abanico de tres cartas, la de adelante con un visto. `icono.png` es el del celular y `preview.jpg` la imagen al compartir el link.
- `cartas/`: el catálogo completo en inglés, de TCGdex. Se rehace con `herramientas/` cuando sale un set nuevo.
- `escaner.js` y `vision.js`: reconocen la carta de una foto, dentro del teléfono.
- `historial.json` y `historial-1ed.json`: precios anteriores de TCGplayer, para los gráficos. Crecen solos: un punto por día el último mes, uno por semana hasta un año y uno por mes hacia atrás.
