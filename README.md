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
