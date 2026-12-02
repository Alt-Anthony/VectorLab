const bcrypt = require('bcrypt');
const { buscarPorEmail } = require('../data/users');
const {
    listarIntentos,
    obtenerProgreso,
    actualizarPasswordHash,
    buscarAlternativa,
    registrarIntento
} = require('../data/panelEstudiante');
exports.historial = async (req, res) => {
    try {
        const datos = await listarIntentos(req.session.usuario.id);
        res.status(200).json({ status: 'success', message: 'Historial obtenido', data: datos });
    } catch (error) {
        console.error('Error en historial:', error);
        res.status(500).json({ status: 'fail', message: 'Error al obtener el historial' });
    }
};

exports.progreso = async (req, res) => {
    try {
        const datos = await obtenerProgreso(req.session.usuario.id);
        res.status(200).json({ status: 'success', message: 'Progreso obtenido', data: datos });
    } catch (error) {
        console.error('Error en progreso:', error);
        res.status(500).json({ status: 'fail', message: 'Error al obtener el progreso' });
    }
};

exports.cambiarPassword = async (req, res) => {
    const { passwordActual, passwordNueva, passwordConfirmar } = req.body;

    if (!passwordActual || !passwordNueva || !passwordConfirmar) {
        return res.status(400).json({ status: 'fail', message: 'Completa todos los campos' });
    }
    if (passwordNueva.length < 8) {
        return res.status(400).json({ status: 'fail', message: 'La nueva contraseña debe tener al menos 8 caracteres' });
    }
    if (passwordNueva !== passwordConfirmar) {
        return res.status(400).json({ status: 'fail', message: 'La confirmación no coincide' });
    }
    if (passwordNueva === passwordActual) {
        return res.status(400).json({ status: 'fail', message: 'La nueva contraseña debe ser distinta a la actual' });
    }

    try {
        const usuario = await buscarPorEmail(req.session.usuario.email);
        if (!usuario || !(await bcrypt.compare(passwordActual, usuario.password_hash))) {
            return res.status(401).json({ status: 'fail', message: 'La contraseña actual es incorrecta' });
        }
        const nuevoHash = await bcrypt.hash(passwordNueva, 10);
        await actualizarPasswordHash(usuario.id, nuevoHash);
        res.status(200).json({ status: 'success', message: 'Contraseña actualizada correctamente' });
    } catch (error) {
        console.error('Error al cambiar contraseña:', error);
        res.status(500).json({ status: 'fail', message: 'Error al cambiar la contraseña' });
    }
};
const ID_VALIDO = /^[1-9]\d{0,9}$/;
const LETRA_VALIDA = /^[A-E]$/;

exports.responder = async (req, res) => {
    const { pregunta_id, respuesta } = req.body;

    if (!ID_VALIDO.test(String(pregunta_id)) || !LETRA_VALIDA.test(respuesta)) {
        return res.status(400).json({ status: 'fail', message: 'Datos inválidos' });
    }

    try {
        const alternativa = await buscarAlternativa(Number(pregunta_id), respuesta);
        if (!alternativa) {
            return res.status(404).json({ status: 'fail', message: 'Pregunta o alternativa no encontrada' });
        }

        const intento = await registrarIntento(
            req.session.usuario.id,
            Number(pregunta_id),
            respuesta,
            alternativa.es_correcta
        );
        res.status(201).json({ status: 'success', message: 'Intento registrado', data: intento });
    } catch (error) {
        console.error('Error al registrar el intento:', error);
        res.status(500).json({ status: 'fail', message: 'Error al registrar el intento' });
    }
};