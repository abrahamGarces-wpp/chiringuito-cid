// Capa de datos de conciertos: contendra las consultas SQL a la tabla "conciertos".

const pool = require('../config/database');   // conexion a mysql de config/database.js

// devuelve todos los conciertos ordenados. la usa la ruta get /api/conciertos de routes/conciertos.js
async function listarConciertos(){   // funcion asincrona porque espera a la base de datos
    const [filas] = await pool.query('SELECT * FROM conciertos ORDER BY fecha, hora');   // pide todos los conciertos por fecha y hora y nos quedamos con las filas
    return filas;   // devuelve el array de conciertos
}

// busca un concierto por su id. la usan las rutas get /:id y put /:id
async function obtenerConciertoPorId(idconcierto){   // recibe el id del concierto
    const [filas] = await pool.query('SELECT * FROM conciertos WHERE id = ?', [idconcierto])   // el ? se cambia por el id de forma segura (evita inyeccion sql)
    return filas[0] ?? null;   // devuelve el primero y si no hay ninguno, null
}

// inserta un concierto nuevo. la usa la ruta post de routes/conciertos.js
async function crearConcierto(concierto){   // recibe el objeto concierto ya limpio y validado
    // insert con un ? por cada columna; el sql ocupa varias lineas dentro de un template
    const [resultado] = await pool.query(`INSERT INTO conciertos (artista, fecha, hora, descripcion, estilo, precio,
        imagen_url, instagram, facebook, youtube, destacado)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [concierto.artista, concierto.fecha, concierto.hora,   // los valores van en el mismo orden que los ?
            concierto.descripcion, concierto.estilo, concierto.precio ?? 0, concierto.imagen_url, concierto.instagram,   // si no hay precio se guarda 0
            concierto.facebook, concierto.youtube, concierto.destacado ?? false]);   // si no hay destacado se guarda false
    return resultado.insertId;   // devuelve el id que mysql le ha dado al concierto nuevo
}

// cambia los datos de un concierto. la usa la ruta put /:id de routes/conciertos.js
async function modificarConcierto(id, concierto){   // recibe el id y los datos nuevos
    // update de todas las columnas del concierto con ese id; el sql va en un template de varias lineas
    const [resultado] = await pool.query(`UPDATE conciertos SET artista = ?, fecha = ?, hora = ?, descripcion = ?,
         estilo = ?, precio = ?, imagen_url = ?, instagram = ?, facebook = ?, youtube = ?, destacado = ?
         WHERE id = ?`, [concierto.artista, concierto.fecha, concierto.hora, concierto.descripcion,   // valores en el mismo orden que los ?
            concierto.estilo, concierto.precio ?? 0, concierto.imagen_url, concierto.instagram, concierto.facebook,   // precio 0 si no llega
            concierto.youtube, concierto.destacado ?? false, id]);   // el ultimo ? es el id del where
    return resultado.affectedRows > 0;   // true si ha cambiado alguna fila, false si no existia
}

// borra un concierto por id. la usa la ruta delete /:id de routes/conciertos.js
async function eliminarConcierto(id){   // recibe el id a borrar
    const [resultado] = await pool.query(`DELETE FROM conciertos WHERE id = ?`, [id]);   // borra la fila con ese id
    return resultado.affectedRows > 0;   // true si se ha borrado algo
}

module.exports = {listarConciertos, obtenerConciertoPorId, crearConcierto, modificarConcierto, eliminarConcierto};   // exportamos las funciones para routes/conciertos.js
