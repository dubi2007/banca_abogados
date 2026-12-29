# Faynshteyn Abogados y Consultores

Sitio bilingüe del estudio jurídico y aplicación de correo corporativo. Los visitantes pueden consultar las áreas de práctica, buscar profesionales, localizar las sedes de Lima y Delray Beach y solicitar una consulta. El equipo del estudio dispone de un webmail con acceso a buzones, envío de mensajes y recuperación de contraseña.

**Next.js 15** · React 19 · TypeScript · Tailwind CSS 4 · CSS Modules

[Inicio rápido](#inicio-rápido) · [Mantenimiento](#mantenimiento) · [Configuración](#configuración) · [Verificación](#verificación) · [Despliegue](#despliegue) · [Soporte de correo](#soporte-de-correo)

## Inicio rápido

Necesitas Git, Node.js **22.12.0 o posterior** y npm. Si ya tienes el repositorio abierto, empieza en `npm ci` desde la carpeta que contiene [package.json](package.json).

```sh
git clone https://github.com/dubi2007/banca_abogados.git
cd banca_abogados
npm ci
npm run dev
```

Abre [localhost:3000](http://localhost:3000). La raíz redirige al [inicio en español](http://localhost:3000/es). Comprueba también el [inicio en inglés](http://localhost:3000/en). Para detener el servidor, pulsa `Ctrl+C`.

Puedes trabajar en las páginas públicas sin configurar el correo. El contenido se lee de archivos JSON del repositorio y no requiere inicializar una base de datos local.

> **Antes de probar el formulario de contacto**, usa un destino de pruebas en `CONTACT_RECIPIENT_EMAIL` (cuando Resend está configurado) o en `CONTACT_FORM_ENDPOINT` (solo si Resend no está configurado). Si omites `CONTACT_RECIPIENT_EMAIL`, la aplicación envía las consultas a `info@faynshteynjuridico.com`.

| Comando | Cuándo usarlo |
| --- | --- |
| `npm ci` | Instalar las versiones de `package-lock.json` al clonar o después de un cambio de dependencias. Reemplaza `node_modules`. |
| `npm run dev` | Desarrollar con recarga automática. Usa `.next-dev/`. |
| `npm run dev -- --port 3001` | Iniciar el servidor en otro puerto si el 3000 está ocupado. |
| `npm test` | Ejecutar las pruebas de correo y recuperación con el ejecutor de Node.js. |
| `npm run build` | Comprobar tipos y generar la compilación de producción en `.next/`. |
| `npm start` | Probar la última compilación de producción con Next.js. Ejecuta primero `npm run build`. |

## Mantenimiento

### Cómo se construye una página

El primer segmento de la URL identifica el idioma, `es` o `en`. Los demás segmentos conservan el mismo nombre en ambos idiomas. Por ejemplo, `/es/areas/litigios` y `/en/areas/litigios` comparten el identificador `litigios`.

El archivo `src/app/[lang]/[[...slug]]/page.tsx` elige la vista según la ruta. Su función `generateStaticParams` reúne las páginas públicas, las especialidades y los perfiles que se generan durante la compilación. Si agregas una sección pública, revisa tanto la lista `paths` como la selección de la vista.

| Quiero modificar | Dónde empezar |
| --- | --- |
| Orden de la portada, encabezado y llamadas a la acción | `src/app/[lang]/[[...slug]]/HomePage.tsx` |
| Preguntas frecuentes, compromisos y tarjetas destacadas | [home.json](src/data/home.json) |
| Catálogo y detalle de especialidades | [areas.json](src/data/areas.json) y `PracticeAreas.tsx`, junto a `HomePage.tsx` |
| Tarjetas y efecto al pasar el cursor | [PracticeAreaLink.tsx](src/app/components/PracticeAreaLink.tsx) y [sus estilos](src/app/components/PracticeAreaLink.module.css) |
| Profesionales y filtros de búsqueda | [directorio.json](src/data/directorio.json) y [DirectoryFilters.tsx](src/app/components/DirectoryFilters.tsx) |
| Sedes y canales de atención | [sedes.json](src/data/sedes.json) y [contact.json](src/data/contact.json) |
| Clientes y movimiento de los logos | [partners.json](src/data/partners.json), [ClientCarousel.tsx](src/app/components/ClientCarousel.tsx) y [sus estilos](src/app/components/ClientCarousel.module.css) |
| Estudio, novedades y productos legales | [about.json](src/data/about.json), [novedades.json](src/data/novedades.json) y [productos.json](src/data/productos.json) |
| Textos compartidos e idiomas | [es.json](src/data/es.json), [en.json](src/data/en.json) y [i18n.ts](src/utils/i18n.ts) |
| Colores, tipografías y estilos generales | [globals.css](src/app/globals.css), especialmente el bloque `@theme` |
| Imágenes y videos | [public/](public/). La ruta pública de `public/images/clients/aspis.png` es `/images/clients/aspis.png`. |

### Cambios habituales

**Agregar un profesional**

1. Añade una entrada a `members` en [directorio.json](src/data/directorio.json). Usa un `id` único y estable, ya que forma parte de la URL pública.
2. Completa los textos en ambos idiomas. Para `category`, `area` y `location`, usa los identificadores definidos en `filters`. Las sedes actuales son `lima` y `usa`. Deja la sede vacía si aún no está confirmada.
3. Guarda la fotografía en `public/images/team/`. Si el perfil no tiene foto, el directorio muestra las iniciales.
4. Busca el nombre en el inicio y en `/es/directorio`. Abre el perfil y comprueba también `/en/directorio/<id>`.

**Agregar un área de práctica**

1. Crea la especialidad en `es.items` y `en.items` de [areas.json](src/data/areas.json) con el mismo `id`.
2. Para destacarla en la portada, agrega su tarjeta en `practice_areas.es` y `practice_areas.en` de [home.json](src/data/home.json). Usa `/areas/<id>` como enlace. La portada añade el idioma.
3. Comprueba que el icono exista en [ServiceIcon.tsx](src/app/components/ServiceIcon.tsx). Si la especialidad debe aparecer en los filtros del directorio, revisa también `filters.areas` en `directorio.json`.

**Actualizar una sede o un cliente**

- Al cambiar una sede, revisa ambas traducciones de `sedes.json`, las opciones de `filters.locations`, los datos de contacto y las preguntas frecuentes. Mantén los identificadores que ya usan los perfiles.
- Para añadir un cliente, guarda su logo en `public/images/clients/` y agrega una sola entrada a `partners.json`. El carrusel duplica la lista para mantener el movimiento continuo.

## Configuración

Para activar integraciones en desarrollo, copia la [plantilla de variables](.env.example) en la raíz del proyecto. Si ya tienes `.env.local`, compara su contenido con la plantilla antes de modificarlo.

```sh
cp -n .env.example .env.local
```

En PowerShell, usa `if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }`. Completa solo los grupos que necesites y reinicia el servidor de desarrollo. En producción, configura los valores en el entorno del servidor. Mantén las credenciales fuera del repositorio y de las variables públicas `NEXT_PUBLIC_*`.

| Función | Variables |
| --- | --- |
| Destino del [formulario de contacto](src/app/api/contact/route.ts) | `RESEND_API_KEY`, `CONTACT_FROM` o `WEBMAIL_RECOVERY_FROM`, `CONTACT_RECIPIENT_EMAIL` (por defecto `info@faynshteynjuridico.com`); `CONTACT_FORM_ENDPOINT` opcional como respaldo |
| Sesión del webmail | `WEBMAIL_SESSION_SECRET` |
| Lectura de correo | `WEBMAIL_IMAP_HOST`, `WEBMAIL_IMAP_PORT` |
| Envío de correo | `WEBMAIL_SMTP_HOST`, `WEBMAIL_SMTP_PORT` |
| Nombre del certificado cuando difiere del host de conexión | `WEBMAIL_IMAP_TLS_SERVERNAME`, `WEBMAIL_SMTP_TLS_SERVERNAME` |
| Recuperación mediante PHP 8.3 | `WEBMAIL_RECOVERY_SECRET`, `WEBMAIL_BRIDGE_SIGNING_KEY` |
| Almacenamiento de recuperación en Upstash | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` |
| Envío de códigos mediante Resend | `RESEND_API_KEY`, `WEBMAIL_RECOVERY_FROM` |

### Webmail y recuperación

La interfaz está en `src/app/[lang]/webmail/`. Las [rutas de la API](src/app/api/webmail/) reciben las solicitudes de sesión, mensajes, envío, diagnóstico y recuperación. La lógica se distribuye entre [webmail.ts](src/utils/webmail.ts), [webmailInput.ts](src/utils/webmailInput.ts) y [webmailRecovery.ts](src/utils/webmailRecovery.ts).

- Genera un secreto de sesión aleatorio de al menos 32 bytes con `openssl rand -hex 32`. Usa un valor independiente para recuperación. Rotar el secreto de sesión invalida las sesiones anteriores. Si se utilizó la antigua clave predeterminada, cambia las contraseñas de los buzones afectados.
- Consulta el nombre seguro del servidor en **cPanel → Connect Devices → Mail Client Manual Settings**. IMAP usa TLS directo, normalmente en 993. SMTP usa TLS directo en 465 y exige STARTTLS en los demás puertos. Si conectas por IP, indica el nombre DNS del certificado en la variable correspondiente. Mantén activa la validación TLS.
- Para habilitar la recuperación, completa los tres grupos de cPanel, Upstash y Resend. El remitente debe estar autorizado en Resend. Prueba primero con un buzón de laboratorio, ya que el flujo modifica la contraseña real.

## Verificación

Antes de entregar cambios, ejecuta desde la raíz del proyecto los siguientes comandos.

```sh
npm test
npm run build
```

Las pruebas de [tests/](tests/) cubren correo y recuperación. Algunas abren un servidor temporal en `127.0.0.1`. Si aparece `listen EPERM`, comprueba que el entorno permita abrir puertos locales.

Para revisar la interfaz, detén el servidor de desarrollo si ocupa el mismo puerto, ejecuta `npm start` y recorre esta lista en ambas versiones del sitio.

- [ ] Abrir `/es` y `/en` en escritorio y móvil. Revisar navegación y cambio de idioma.
- [ ] Recorrer las tarjetas con el teclado, abrir una especialidad y desplegar una pregunta frecuente.
- [ ] Buscar un profesional, combinar filtros, limpiar la búsqueda y abrir un perfil.
- [ ] Revisar las sedes, los logos y la pausa del carrusel al pasar el cursor.
- [ ] Si cambió el contacto o el correo, validar el flujo con destinos y buzones de prueba.

## Despliegue

El repositorio incluye dos configuraciones. Confirma cuál usa el entorno de destino antes de publicar. Las rutas de la API requieren un servidor con ejecución de Node.js.

| Entorno | Configuración y comprobaciones |
| --- | --- |
| Vercel | [vercel.json](vercel.json) declara Next.js, `npm install` y `next build`. Revisa las variables del entorno de destino antes de desplegar. |
| cPanel | [.cpanel.yml](.cpanel.yml) instala dependencias, compila y copia el servidor autónomo, los estáticos y `public/`. Verifica `DEPLOYPATH` antes de ejecutar las tareas, especialmente si cambia la cuenta de hosting. |

[next.config.mjs](next.config.mjs) genera la salida `standalone`. En cPanel, configura la aplicación Node.js para arrancar con el `server.js` copiado al directorio de destino. El script de despliegue se ocupa de la copia de archivos. Comprueba el arranque o reinicio del proceso desde el hosting.

Después de publicar, verifica que carguen las imágenes y los estilos. Si el entorno ofrece webmail, comprueba la conectividad saliente hacia IMAP y SMTP. Inicia sesión, guarda un borrador, envía un mensaje de prueba y confirma tanto la recepción como la copia en Enviados.

## Soporte de correo

### Si un correo externo demora en llegar

El webmail consulta por IMAP si hay cambios aproximadamente cada 5 segundos mientras
la pestaña está visible, sin solapar actualizaciones en segundo plano. También consulta
al volver a la pestaña. La hora de sincronización indica cuándo leyó el buzón, no
cuándo el servidor aceptó el mensaje.

1. Envía un mensaje a un buzón de pruebas desde Gmail u otro proveedor y anota hora,
   asunto único y destinatario.
2. En **cPanel → Track Delivery**, busca por destinatario y revisa hora, estado y detalle.
   Si aún no aparece, pide al proveedor que compruebe los registros SMTP entrantes.
3. Si cPanel confirma entrega local, compara la recepción en Roundcube y en el webmail
   del sitio. Si Roundcube lo ve y el sitio no, revisa la carpeta y el error de
   sincronización. Si ambos lo reciben tarde, investiga MX, enrutamiento y cola/reintentos
   del servidor de correo, no el código del sitio.
4. No cambies el MX ni las reglas de filtrado sin confirmar el proveedor y el motivo de
   la demora. La prueba SMTP desde el propio buzón no mide la recepción desde Gmail.

### Antes de habilitar el cambio de contraseña por recuperación

Comprueba que el origen HTTPS de cPanel acepte UAPI y que el usuario del token
administre el buzón. El cambio usa `Email/passwd_pop` con la dirección completa;
la contraseña va solo en el cuerpo HTTPS. No habilites registros de cuerpos de
petición en el proveedor. Prueba con un buzón de laboratorio: solicitar el código,
cambiar la contraseña y entrar de nuevo. Si cPanel devuelve éxito pero IMAP no
acepta la nueva contraseña, el sitio no marca la operación como confirmada.
Si cPanel devuelve 401/403, revisa el usuario, token y permisos de correo desde
el hosting. No compartas el token, la contraseña ni el código de recuperación.
