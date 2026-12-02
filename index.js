// Punto de entrada: arranca el servidor con la app montada en app.js.

const app = require('./app');

// El puerto viene del .env en local y de Render en produccion (Render elige el suyo)
app.listen(process.env.PORT, () => console.log(`Escuchando en puerto ${process.env.PORT}`));
