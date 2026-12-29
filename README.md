# Memories

Álbum privado de fotos y vídeos con React, TypeScript, funciones de Vercel y Supabase. El acceso es compartido. Prohibidos exige un segundo paso y se bloquea al salir de la sección o después de diez minutos.

## Desarrollo

Usa Node.js 24 o posterior y FFmpeg con libx264 en el PATH local. Instala las dependencias con `npm ci`. Para ejecutar el proyecto existente, configura las variables indicadas en `.env.example` dentro de `.env.local` y ejecuta `npm run dev`. El servidor escucha en la interfaz local. `npm run build` genera el cliente. `npm run preview` sirve la compilación con las rutas de la API.

- `SUPABASE_URL` identifica el proyecto.
- `SUPABASE_SECRET_KEY` permite que el servidor acceda a Postgres y Storage. Debe permanecer en el servidor.
- `MEMORIES_PEPPER` es un secreto aleatorio independiente de al menos 32 bytes. Se necesita el mismo valor al crear y validar credenciales. Resérvalo en el gestor de secretos.

En Vercel configura estas variables como secretos de producción. No uses el prefijo VITE_ ni compartas las credenciales con despliegues de ramas. Las funciones están en `api/`. El conversor de vídeo en Vercel usa el binario Linux x64 fijado en el archivo de bloqueo.

## Inicialización en un proyecto vacío

1. Aplica la migración de `supabase/migrations/`. Las tablas tienen RLS y los roles de cliente carecen de permisos de lectura.
2. Proporciona por entrada estándar privada al comando `node --env-file=.env.local scripts/credentials.mjs` tres líneas con usuario, contraseña y PIN de seis cifras. No incluyas los valores en argumentos de terminal ni en el repositorio. Ejecuta `node --env-file=.env.local scripts/setup.mjs` una sola vez para guardar los verificadores y crear los buckets. Retira el archivo local `.private/seed.json` al terminar.
3. La importación inicial usa un catálogo privado en `.private/metadata.json`. Es una lista con los campos fileName, category, title, subtitle, polaroidNote, capturedDate, tag y mat. Los nombres de archivo son relativos a la carpeta de originales. Incluye cada archivo único una vez. Prepara también las portadas públicas de acceso logo.webp, fondo.webp y mobile.webp en `src/assets/`.
4. Ejecuta `node scripts/prepare.mjs iamgenevideos` y después `node --env-file=.env.local scripts/import.mjs iamgenevideos`. Conserva los originales por separado. No incluyas catálogos, archivos multimedia ni credenciales en Git.

## Seguridad y almacenamiento

El servidor normaliza el acceso original ignorando espacios y mayúsculas. Usa HMAC con una clave separada y scrypt con sal individual. Se almacena un verificador combinado del usuario y contraseña y otro para el PIN. Los identificadores de sesión se envían en cookies HttpOnly y solo se guarda su hash en la base de datos. La sesión caduca en doce horas. Hay límites de intentos en Postgres.

Los originales de las nuevas subidas pasan temporalmente por un bucket privado con permiso firmado de escritura. El servidor valida y recodifica el contenido, guarda un WebP o un MP4 H.264 con su miniatura WebP y elimina la copia temporal. Los archivos abandonados durante más de tres horas se recogen al iniciar otra subida. Límite de entrada de 48 MiB por archivo y 120 segundos por vídeo. Inicio reúne las tres categorías normales. Prohibidos consulta su propia tabla y conserva la vista de álbum sin duplicar tarjetas. La galería pide las miniaturas al acercarse a la pantalla. Los vídeos visibles se reproducen sin sonido. La vista ampliada permite activar el audio. Al guardar, la etiqueta determina el álbum y la aplicación actualiza las pestañas abiertas.

El proceso de compilación de producción copia exclusivamente los dos fondos y el logotipo de entrada desde album-portada al directorio estático de Vercel. Genera variantes más pequeñas para pantallas que lo permiten y conserva los WebP completos sin recodificar. Esos recursos de la pantalla de acceso son públicos. Incluso los enlaces directos a archivos del álbum requieren una sesión válida. Las fotos de Prohibidos y sus miniaturas requieren además un desbloqueo vigente.

## Ingreso con patrón en la app móvil

La app móvil entra con un patrón en lugar de la contraseña. Hay dos lugares en `album_devices`, uno por persona. Cada patrón queda atado al primer teléfono que lo usa y, con los dos vinculados, se rechaza cualquier otro. Cinco fallos bloquean cinco minutos un teléfono vinculado y quince minutos los desconocidos. La función `album_enter` resuelve el ingreso en una sola consulta. Solo se guardan un verificador del patrón y la huella de la clave aleatoria del teléfono.

`scripts/patterns.mjs` lee los patrones por entrada estándar, muestra el estado con `--status` y libera un lugar con `--free 1` o `--free 2`, por ejemplo tras cambiar de teléfono o reinstalar la app. No incluyas los patrones en Git.

## Verificación

Ejecuta `npm run build`, `npm run typecheck`, `npm run lint`, `npm test` y `npm audit`. Para las pruebas del navegador instala Chromium con `npx playwright install chromium --only-shell` y ejecuta `npm run test:e2e` tras compilar. Se usa un servidor local con datos sintéticos y sin grabaciones. Se siguieron las guías [verification-loop, security-review y e2e-testing de ECC](https://github.com/affaan-m/ECC/tree/88e768f5966094ce7ee163d205ce61c0a566ae31/skills).
