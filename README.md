# Exaggerator: montaje

1. **Supabase > SQL Editor:** ejecuta `supabase/esquema.sql` y después `supabase/02_pagina.sql` (una sola vez, en un proyecto sin esas tablas). Si ya ejecutaste el primero, corre solo el segundo.
2. **Database > Extensions:** activa `pg_cron` y ejecuta:
   `select cron.schedule('vencer','* * * * *','select vencer()');`
3. **config.js:** pon la URL y la clave anon/publicable. Nunca la `service_role`.
4. Los pago móvil de la empresa ya están en `app.js` (`const PM=`): verifícalos antes de publicar.
5. **GitHub:** sube todo el contenido de esta carpeta. **Vercel:** importa el repositorio (Framework: Other, sin comando de build).
6. Regístrate en la página y hazte administrador en SQL Editor:
   `update perfiles set es_admin=true where cedula='TU_CEDULA';`
   Entra al panel tocando 5 veces el logo.
7. Authentication: decide si exiges confirmar el correo.

## Prueba antes de usar dinero real
Con dos cuentas y montos ficticios: recarga y aprobación, puestos, versus, apuesta parcial, eliminar,
retirar caballo, pagar con empate, anular y retiro. Revisa que los saldos cuadren.

Las pantallas se actualizan cada 5 segundos. Cada consulta trae como máximo 1000 filas.

## Qué va en la raíz de GitHub
Sube el CONTENIDO de la carpeta `exaggerator`, no la carpeta:

    index.html
    app.js
    conexion.js
    config.js
    README.md
    img/           (las imágenes)
    api/
      telegram.js  (función de Vercel)
    supabase/      (los SQL; se ejecutan en Supabase)

## Telegram
En Vercel > Settings > Environment Variables crea:
`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `SUPABASE_URL`, `SUPABASE_KEY` (la anon/publicable).
Después vuelve a desplegar. Abre tu bot y envíale /start para que pueda escribirte.
El token nunca va en GitHub ni en config.js.
El aviso lo dispara la página del cliente: revisa también el panel, que es el registro oficial.
