# Rehacer el catálogo

Solo hace falta cuando sale un set nuevo. Demora cerca de media hora y baja unos 400 MB.

1. Crea una carpeta vacía fuera del repo y ábrela en la terminal.
2. Copia ahí los `.mjs` de esta carpeta y corre `npm i sharp onnxruntime-node`.
3. Corre en orden `node 1-sets.mjs`, `2-detalle`, `3-fotos` y `4-vectores`. Si uno se corta, vuelve a correrlo: sigue donde quedó.
4. El último va con la carpeta temporal abierta, pero usando el del repo, para que escriba en `cartas/`: `node "<repo>/herramientas/5-armar.mjs" 28-12-2026` (la fecha de los precios).
