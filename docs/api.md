# API

Todas las respuestas son JSON. Las rutas que modifican datos piden sesión de admin: sin ella responden `401` con `{codigo, mensaje}`, donde `codigo` es `SIN_SESION` o `SESION_CADUCADA`.

Toda la API (también leer) solo responde a las páginas de esta web: el navegador tiene que mandar `Sec-Fetch-Site: same-origin`, o, en navegadores antiguos, un `Origin` o `Referer` de esta misma web. Escribir la dirección en la barra del navegador, llamarla desde otra web o sin esas cabeceras (curl, Postman) responde `403 {"mensaje": "Acceso no permitido"}`. Para probarla a mano: `curl -H 'Sec-Fetch-Site: same-origin' http://localhost:3000/api/conciertos`.

## Conciertos

| Método | Ruta | Sesión | Qué hace | Respuestas |
|---|---|---|---|---|
| GET | `/api/conciertos` | No | Lista todos, ordenados por fecha y hora | `200` lista |
| GET | `/api/conciertos/:id` | No | Uno por id | `200` concierto · `404` |
| POST | `/api/conciertos` | Sí | Crea uno | `201 {mensaje, creado}` · `400 {errores}` |
| PUT | `/api/conciertos/:id` | Sí | Sustituye uno entero | `200 {mensaje, modificado}` · `400 {errores}` · `404` |
| DELETE | `/api/conciertos/:id` | Sí | Borra uno | `200 {mensaje, borrado}` · `404` |

### Campos

| Campo | Tipo | Obligatorio | Reglas |
|---|---|---|---|
| `artista` | texto | Sí | Hasta 100. Letras, números, espacios y `- — & / ' . , ! ( )`, con al menos una letra |
| `fecha` | texto `AAAA-MM-DD` | Sí | Tiene que existir y no ser anterior a hoy. Al editar se puede mantener la que ya tenía aunque sea pasada |
| `hora` | texto `HH:MM` o `HH:MM:SS` | Sí | |
| `descripcion` | texto | Sí | Entre 10 y 250 |
| `estilo` | texto | Sí | Hasta 50, mismas reglas que `artista` |
| `precio` | número | No | Entre 0 y 9999.99, máximo 2 decimales. Sin él se guarda 0 (entrada libre) |
| `imagen_url` | texto | Sí | `http://` o `https://`, hasta 255 |
| `instagram`, `facebook`, `youtube` | texto | No | Enlace de su propia web (`youtu.be` vale para YouTube, `fb.com` para Facebook). Vacío se guarda como `null` |
| `destacado` | `true` / `false` | No | Sin él se guarda `false` |

`400` devuelve todos los errores a la vez: `{"errores": ["Falta el campo hora", "La fecha no existe"]}`.

## Sesión

| Método | Ruta | Qué hace | Respuestas |
|---|---|---|---|
| GET | `/api/sesion` | Estado de la sesión, sin contar como actividad | `200 {estado}` y, si está activa, `usuario` y `restanteMs` |
| POST | `/api/sesion` | Inicia sesión con `{usuario, contrasena}` | `200` · `400 DATOS_INCOMPLETOS` · `401 CREDENCIALES_INCORRECTAS` · `409 SESION_YA_INICIADA` · `429 DEMASIADOS_INTENTOS` |
| POST | `/api/sesion/actividad` | Avisa de que el admin sigue usando el panel | `204` |
| DELETE | `/api/sesion` | Cierra la sesión | `200` |

- La sesión caduca tras `SESION_MINUTOS` sin actividad (30 por defecto). Cada petición con sesión reinicia la cuenta y devuelve lo que queda en la cabecera `X-Sesion-Restante`.
- Tras 5 intentos fallidos seguidos desde la misma IP, el login se bloquea 15 minutos.
