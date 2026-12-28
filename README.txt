NEXUS 1.6 - Consola DJ optimizada para celular

Cambios:
- Crossfade y MAGIC MIX ubicados arriba de la biblioteca.
- Progreso y tiempos independientes para Deck A y Deck B; la barra permite buscar dentro de cada pista.
- Discos con símbolo musical cuando hay una pista cargada.
- Biblioteca organizada en carpetas desplegables: tocar una carpeta muestra u oculta sus canciones debajo, estilo explorador de archivos.
- Filas compactas para celular: nombres limitados a dos líneas y botones A/B siempre dentro de la pantalla.
- Biblioteca local almacenada en IndexedDB.

Para publicar: reemplazar index.html, app.js, styles.css, sw.js y README.txt en GitHub. Mantener netlify.toml, netlify/functions, manifest.webmanifest e icon.svg existentes.

NEXUS 1.7: el reloj holografico de inicio y la onda de fondo reaccionan en tiempo real al audio de los decks A/B. El efecto se activa al reproducir y se calma al pausar.


NEXUS 1.8 - AUTO DJ MEJORADO
- Al activarse, conserva la canción que ya está sonando.
- Prepara en el deck libre una canción aleatoria de toda la biblioteca local.
- Inicia el siguiente tema cerca del final y realiza un crossfade automático de 5 segundos.
- Después de cada transición prepara otra canción aleatoria en el deck que quedó libre.
- Si no había ninguna canción reproduciéndose, continúa desde un deck ya cargado o elige una canción aleatoria.
- El efecto SIREN fue reemplazado por una bocina de aire de tres golpes.


NEXUS 1.9 - MODOS DE AUTO DJ
- Se agregó un selector de modo para Auto DJ.
- ALEATORIO: elige canciones de toda la biblioteca local, evitando repetir inmediatamente la pista actual cuando hay alternativas.
- CONTINUO: reproduce las canciones de la carpeta de la pista actual en orden alfabético; al terminar la última canción de esa carpeta, detiene Auto DJ y conserva el último tema.
- El cambio entre canciones sigue usando crossfade automático.
