# Puesta en marcha
1. La base de datos ya está creada. NO vuelvas a ejecutar `supabase.sql`.
2. Authentication > Users > Add user: crea tu correo y contraseña. Desactiva el registro de usuarios nuevos.
3. En el SQL Editor, con tu correo:
   `insert into public.admins select id from auth.users where email = 'TU_CORREO';`
4. `config.js` ya tiene la URL y la clave pública.
5. Publica esta carpeta en Cloudflare Pages o GitHub Pages. El panel está en `/admin.html`.
