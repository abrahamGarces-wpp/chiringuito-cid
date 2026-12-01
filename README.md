# Chiringuito CID

CRUD de los conciertos del Chiringuito CID.

## Stack

- HTML
- CSS
- JavaScript
- Node.js + Express
- MySQL

## Estructura

```
chiringuito-cid/
├── index.js         # Punto de entrada del servidor
├── config/          # Configuracion (conexion a la base de datos)
├── middlewares/     # Middlewares de Express (errores, 404)
├── routes/          # Rutas de la API
├── servicios/       # Logica de negocio
├── datos/           # Consultas SQL
├── db/              # Script SQL de la base de datos
├── docs/            # Documentacion
└── public/          # Front (HTML, CSS, JS, imagenes)
```

## Instalacion

1. Instalar dependencias:

   ```bash
   npm install
   ```

2. Copiar `.env.example` como `.env` y rellenar los datos de MySQL:

   ```bash
   cp .env.example .env
   ```

3. Con MySQL arrancado, abrir DBeaver, crear una conexion a MySQL y ejecutar `db/schema.sql` como script.

4. Configurar el admin del panel en el `.env`:
   - `ADMIN_USUARIO`: el usuario para entrar
   - `ADMIN_CONTRASENA_HASH`: el hash de la contraseña, que se genera con `npm run hash -- "tu contraseña"`. Va entre comillas simples porque lleva `$`
   - `SESSION_SECRET`: un texto largo y aleatorio, por ejemplo el que da `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - `SESION_MINUTOS`: minutos sin actividad hasta que caduca la sesion (30 por defecto)

   La tabla `sesiones` la crea el servidor solo al arrancar.

5. Arrancar el servidor en modo desarrollo:

   ```bash
   npm run dev
   ```

   La web publica esta en http://localhost:3000 y el panel en http://localhost:3000/admin.html (pide iniciar sesion).
