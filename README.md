# Faynshteyn Abogados y Consultores

Sitio del estudio y webmail corporativo en Next.js. Requiere Node.js 22.12 o superior.

```sh
npm ci
npm run dev
npm run build
npm test
```

## Configuración de correo

Copia `.env.example` a `.env.local` para desarrollo. En el hosting, configura las variables directamente como secretos. No subas credenciales al repositorio.

- **Webmail:** crea un valor aleatorio nuevo para `WEBMAIL_SESSION_SECRET` (por ejemplo, con `openssl rand -hex 32`). Al cambiarlo, las sesiones anteriores deben iniciar sesión nuevamente. Si antes se usó la clave predeterminada del código, rota las contraseñas de los buzones que iniciaron sesión con ella.
- **cPanel:** usa el hostname de la sección «Connect Devices / Mail Client Manual Settings», que debe coincidir con el certificado. IMAP usa TLS directo (993 por defecto). SMTP usa TLS directo en 465 y exige STARTTLS en los otros puertos. Si la conexión se configura por IP, especifica también los nombres DNS del certificado en las variables `WEBMAIL_*_TLS_SERVERNAME`. No desactives la validación TLS.
- **Contacto:** la ruta `/api/contact` reenvía al formulario configurado en `CONTACT_FORM_ENDPOINT` o al Formspree existente. Es independiente de IMAP, SMTP y recuperación.
- **Recuperación:** configura todas las variables de cPanel, Redis y Resend indicadas en el ejemplo. Resend necesita un dominio/remitente autorizado. Esta función cambia contraseñas; valídala primero con un buzón de pruebas.
- **Antes de desplegar:** comprueba que el entorno permita conexiones salientes hacia los puertos IMAP y SMTP. Prueba iniciar sesión, guardar un borrador, enviar a un buzón de pruebas, comprobar su recepción y verificar la copia de Enviados. Que SMTP acepte un correo no garantiza que aparezca en la bandeja del destinatario.

## Si un correo externo demora en llegar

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
