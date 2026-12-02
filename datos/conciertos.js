// Capa de datos de conciertos: las consultas SQL a la tabla "conciertos".

const pool = require('../config/database');

async function listarConciertos() {
    const [filas] = await pool.query('SELECT * FROM conciertos ORDER BY fecha, hora');
    return filas;
}

async function obtenerConciertoPorId(idconcierto) {
    const [filas] = await pool.query('SELECT * FROM conciertos WHERE id = ?', [idconcierto]);
    return filas[0] ?? null;
}

async function crearConcierto(concierto) {
    const [resultado] = await pool.query(
        `INSERT INTO conciertos (artista, fecha, hora, descripcion, estilo, precio,
        imagen_url, instagram, facebook, youtube, destacado)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            concierto.artista,
            concierto.fecha,
            concierto.hora,
            concierto.descripcion,
            concierto.estilo,
            concierto.precio ?? 0,
            concierto.imagen_url,
            concierto.instagram,
            concierto.facebook,
            concierto.youtube,
            concierto.destacado ?? false
        ]
    );
    return resultado.insertId;
}

async function modificarConcierto(id, concierto) {
    const [resultado] = await pool.query(
        `UPDATE conciertos SET artista = ?, fecha = ?, hora = ?, descripcion = ?,
         estilo = ?, precio = ?, imagen_url = ?, instagram = ?, facebook = ?, youtube = ?, destacado = ?
         WHERE id = ?`,
        [
            concierto.artista,
            concierto.fecha,
            concierto.hora,
            concierto.descripcion,
            concierto.estilo,
            concierto.precio ?? 0,
            concierto.imagen_url,
            concierto.instagram,
            concierto.facebook,
            concierto.youtube,
            concierto.destacado ?? false,
            id
        ]
    );
    return resultado.affectedRows > 0;
}

async function eliminarConcierto(id) {
    const [resultado] = await pool.query(`DELETE FROM conciertos WHERE id = ?`, [id]);
    return resultado.affectedRows > 0;
}

module.exports = { listarConciertos, obtenerConciertoPorId, crearConcierto, modificarConcierto, eliminarConcierto };
