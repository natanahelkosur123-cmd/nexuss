NEXUS 1.5 - FIX BIBLIOTECA LOCAL

Correcciones:
- Las pistas locales usan enlaces blob: y ahora pueden cargarse en Deck A o Deck B.
- La importación conserva carpetas cuando el selector del teléfono entrega la ruta.
- Si Android no permite elegir carpetas, al seleccionar varias canciones se puede asignarles un nombre de carpeta para organizarlas dentro de NEXUS.
- Se actualizó la caché de la PWA para que el navegador descargue los archivos nuevos.

Para actualizar: reemplazá index.html, app.js, styles.css, sw.js y README.txt en GitHub. No borres netlify.toml ni netlify/functions.
Las canciones ya guardadas quedan en el almacenamiento local del navegador del teléfono.
