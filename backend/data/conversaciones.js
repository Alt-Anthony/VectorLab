const pool = require('../db');

const MAXIMO_LISTADO = 50;

exports.listarConversaciones = async (usuarioId) => {
    const res = await pool.query(
        `SELECT id, titulo, fecha_actualizacion
         FROM conversaciones_ia
         WHERE usuario_id = $1
         ORDER BY fecha_actualizacion DESC
         LIMIT $2`,
        [usuarioId, MAXIMO_LISTADO]
    );
    return res.rows;
};

const COLUMNAS = 'id, titulo, solucion, consulta, imagen IS NOT NULL AS tiene_imagen, fecha_actualizacion';

exports.crearConversacion = async ({ usuarioId, titulo, solucion, consulta, imagen, tipoImagen }) => {
    const res = await pool.query(
        `INSERT INTO conversaciones_ia (usuario_id, titulo, solucion, consulta, imagen, tipo_imagen)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ${COLUMNAS}`,
        [usuarioId, titulo, JSON.stringify(solucion), consulta, imagen, tipoImagen]
    );
    return { ...res.rows[0], mensajes: [] };
};

exports.buscarConversacion = async (id, usuarioId) => {
    const res = await pool.query(
        `SELECT ${COLUMNAS} FROM conversaciones_ia WHERE id = $1 AND usuario_id = $2`,
        [id, usuarioId]
    );
    if (!res.rows[0]) return null;
    const mensajes = await pool.query(
        'SELECT id, rol, texto, paso, fecha_creacion FROM mensajes_ia WHERE conversacion_id = $1 ORDER BY id',
        [id]
    );
    return { ...res.rows[0], mensajes: mensajes.rows };
};

exports.buscarImagen = async (id, usuarioId) => {
    const res = await pool.query(
        'SELECT imagen, tipo_imagen FROM conversaciones_ia WHERE id = $1 AND usuario_id = $2',
        [id, usuarioId]
    );
    return res.rows[0] || null;
};

exports.guardarIntercambio = async (conversacionId, { pregunta, respuesta, paso }) => {
    const cliente = await pool.connect();
    try {
        await cliente.query('BEGIN');
        const res = await cliente.query(
            `INSERT INTO mensajes_ia (conversacion_id, rol, texto, paso)
             VALUES ($1, 'usuario', $2, $4), ($1, 'ia', $3, $4)
             RETURNING id, rol, texto, paso, fecha_creacion`,
            [conversacionId, pregunta, respuesta, paso]
        );
        await cliente.query('UPDATE conversaciones_ia SET fecha_actualizacion = CURRENT_TIMESTAMP WHERE id = $1', [conversacionId]);
        await cliente.query('COMMIT');
        return res.rows;
    } catch (error) {
        await cliente.query('ROLLBACK');
        throw error;
    } finally {
        cliente.release();
    }
};

exports.eliminarConversacion = async (id, usuarioId) => {
    const res = await pool.query('DELETE FROM conversaciones_ia WHERE id = $1 AND usuario_id = $2', [id, usuarioId]);
    return res.rowCount > 0;
};
