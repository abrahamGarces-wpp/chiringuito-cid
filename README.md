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
├── index.js         # Punto de entrada: arranca el servidor
├── app.js           # Monta la app de Express (middlewares y rutas)
├── config/          # Configuracion (conexion a la base de datos)
├── middlewares/     # Middlewares de Express (errores, 404)
├── routes/          # Rutas de la API
├── servicios/       # Logica de negocio
├── datos/           # Consultas SQL
├── db/              # Script SQL de la base de datos
├── docs/            # Documentacion (api.md: rutas y campos de la API)
├── public/          # Front (HTML, CSS, JS, imagenes)
└── test/            # Pruebas automaticas (npm test)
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

3. Con MySQL arrancado, abrir DBeaver, crear una conexion a MySQL y ejecutar como script:
   - `db/schema.sql`: crea la base y la tabla. Se puede relanzar: no borra nada.
   - `db/datos-ejemplo.sql` (opcional): conciertos inventados, dos pasados y el resto futuros. Solo inserta si la tabla esta vacia.

   Para empezar de cero hay que borrar la tabla a mano (`DROP TABLE conciertos;`) antes de relanzarlos.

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

## Pruebas

```bash
npm test
```

Comprueban las reglas de los conciertos, el login (credenciales, bloqueo por intentos, redirecciones) y la API de punta a punta. No necesitan MySQL: la base de datos y las sesiones se sustituyen por versiones en memoria (`test/apoyo.js`). GitHub las lanza solo en cada PR.

## Publicar (Render + Aiven)

La web y el servidor van en **Render** (Express sirve tambien las paginas de `public/`) y la base de datos MySQL en **Aiven**, porque Render no tiene MySQL.

### 1. Base de datos en Aiven

1. En [aiven.io](https://aiven.io), crear un servicio **MySQL** con el plan gratis.
2. Cuando este encendido, apuntar de la pestaña *Overview*: host, puerto, usuario (`avnadmin`) y contraseña, y descargar el **CA certificate**.
3. En DBeaver, crear una conexion nueva con esos datos. En la pestaña *SSL*: activar SSL y poner el CA certificate descargado.
4. Ejecutar `db/schema.sql` como script en esa conexion. Crea la base `chiringuito_cid` con su tabla. Si se quieren conciertos de ejemplo, ejecutar despues `db/datos-ejemplo.sql`.

### 2. Web y servidor en Render

1. En [render.com](https://render.com), *New* → *Web Service* y elegir este repositorio, rama `main`.
2. Ajustes:
   - Runtime: Node
   - Build command: `npm install`
   - Start command: `npm start`
   - Plan: Free
3. En *Environment*, añadir estas variables (sin comillas, aunque el valor lleve `$`):

   | Variable | Valor |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DB_HOST` | host de Aiven |
   | `DB_PORT` | puerto de Aiven |
   | `DB_USER` | `avnadmin` |
   | `DB_PASS` | contraseña de Aiven |
   | `DB_NAME` | `chiringuito_cid` |
   | `DB_SSL_CA` | el contenido entero del CA certificate (abrirlo con el bloc de notas y pegarlo tal cual) |
   | `ADMIN_USUARIO` | usuario del panel |
   | `ADMIN_CONTRASENA_HASH` | el hash de `npm run hash -- "contraseña"` |
   | `SESSION_SECRET` | texto aleatorio nuevo, distinto del de local |
   | `SESION_MINUTOS` | `30` |

   `PORT` no se pone: lo elige Render.
4. *Create Web Service*. Cada vez que se fusiona algo en `main`, Render lo vuelve a publicar solo.

Con el plan gratis, Render apaga el servidor tras 15 minutos sin visitas: la primera visita despues tarda alrededor de un minuto.
