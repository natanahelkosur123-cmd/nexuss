NEXUS — paquete PWA para Netlify
================================

PUBLICAR
1. Descomprimí nexus-netlify.zip.
2. En Netlify: Add new site / Deploy manually (o arrastrá la carpeta descomprimida al área de deploy).
3. IMPORTANTE: para que funcione la búsqueda online, las Netlify Functions deben desplegarse. La forma más segura es conectar el proyecto a un repositorio Git y hacer deploy desde ahí, o usar Netlify CLI:
   npm install -g netlify-cli
   netlify login
   cd nexus
   netlify deploy --prod
   (cuando pregunte el publish directory, usar ".")
4. Abrí la URL HTTPS publicada desde Chrome en Android → menú ⋮ → Instalar aplicación / Agregar a pantalla principal.

MÚSICA
La búsqueda usa la API pública de metadatos de Internet Archive y localiza archivos de audio publicados allí. No es un catálogo comercial equivalente a Spotify/YouTube Music. Verificá los derechos y condiciones de cada pista antes de usarla públicamente.
El navegador puede bloquear CORS/decodificación o reproducción simultánea para ciertos archivos externos; por eso la mezcla depende de la fuente. Los decks funcionan con archivos de audio accesibles y compatibles.

FUNCIONES INCLUIDAS
- Reloj holográfico y navegación inferior.
- Búsqueda online en Internet Archive (requiere Netlify Function desplegada).
- Dos decks de audio, controles de volumen, crossfader y MAGIC MIX.
- Visualizador de frecuencias cuando el navegador permite analizar la fuente.
- 12 efectos de audio sintetizados.
- Cronómetro, QR online y notas locales.
- PWA, manifest, service worker y diseño adaptable a móvil.

LIMITACIONES HONESTAS
No se integra el catálogo completo de Spotify, YouTube Music o Apple Music: esos servicios tienen restricciones, autorización y condiciones propias. No se garantiza que todo resultado externo permita mezcla/visualización por Web Audio. La app requiere conexión para catálogo, streaming y QR; la interfaz base puede abrirse offline luego de la primera visita.
Este paquete es una base funcional, no una promesa de cero errores en todos los dispositivos/redes. Probalo en el sitio HTTPS publicado.


NEXUS 1.2 - AUDIO HEADROOM FIX
- Added master dynamics compression and output headroom to the two-deck mixer.
- Added dynamics control and lower output level to PARTY FX.
- Updated service-worker cache version so browsers request the new assets.

UPDATE FROM A PHONE (GitHub)
1. Extract this ZIP.
2. In the existing GitHub repository, use Add file > Upload files.
3. Select app.js and sw.js from this package (styles.css is unchanged).
4. Commit the upload. Netlify deploys the commit automatically.
5. Close the installed PWA completely and reopen it after the deploy says Published.

Note: this reduces clipping caused by overlapping audio inside NEXUS. It cannot repair a source recording that is already distorted or poor quality.

BIBLIOTECA LOCAL (actualización 1.4)
- En DJ Console aparece Biblioteca local debajo de los decks.
- SUBIR TEMAS permite elegir archivos de audio o intentar importar una carpeta completa desde el selector Android.
- Los archivos quedan guardados en IndexedDB del navegador, separados según la ruta de carpeta entregada por el selector.
- TODAS muestra la biblioteca completa; tocar una carpeta filtra su contenido; VOLVER regresa a todas.
- Cada pista tiene CARGAR A y CARGAR B.
- AUTO DJ reproduce sucesivamente las canciones importadas y alterna decks con transición de volumen cuando el navegador y las fuentes locales lo permiten.
- La biblioteca es local al dispositivo/navegador: no se sincroniza con Netlify ni con otros teléfonos. El selector de carpetas depende de que Chrome/Android lo admita; si no, elegí varios archivos a la vez.
