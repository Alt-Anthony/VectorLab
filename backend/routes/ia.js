const express = require('express');
const { verificarSesion } = require('../middlewares/authMiddleware');
const { resolverImagen, resolverTexto, responderPregunta, validarImagen } = require('../ia/gemini');
const { validarConsulta, validarEnunciado } = require('../ia/tutor');
const conversaciones = require('../data/conversaciones');

const router = express.Router();
const LIMITE_POR_HORA = { nueva: 10, pregunta: 40 };
const HORA_MS = 60 * 60 * 1000;
const LARGO_TITULO = 120;
const ID_VALIDO = /^[1-9]\d{0,8}$/;
const TIPOS_IMAGEN = ['image/png', 'image/jpeg', 'image/webp'];
const CONVERSACION_BORRADA = '23503';
const pedidos = new Map();

function dentroDelLimite(tipo, usuarioId) {
    const clave = `${tipo}:${usuarioId}`;
    const ahora = Date.now();
    const recientes = (pedidos.get(clave) || []).filter((momento) => ahora - momento < HORA_MS);
    if (recientes.length >= LIMITE_POR_HORA[tipo]) return false;
    pedidos.set(clave, [...recientes, ahora]);
    return true;
}

const usuarioDe = (req) => req.session.usuario.id;
const tituloDe = (solucion, texto) => (solucion.enunciado || texto || 'Pregunta sin enunciado').replace(/\s+/g, ' ').slice(0, LARGO_TITULO);
const falla = (res, estado, message) => res.status(estado).json({ status: 'fail', message });

function exigirClave(req, res, next) {
    if (!process.env.GEMINI_API_KEY) return falla(res, 503, 'Falta configurar GEMINI_API_KEY');
    next();
}

function leerPreguntaNueva(req) {
    const tipo = req.headers['content-type']?.split(';')[0];
    if (!tipo?.startsWith('image/')) return validarEnunciado(req.body);
    const error = validarImagen(tipo, req.body);
    return error ? { error } : { imagen: req.body, tipoImagen: tipo };
}

function exigirId(req, res, next) {
    if (!ID_VALIDO.test(req.params.id)) return falla(res, 400, 'Conversación inválida');
    next();
}

router.use(verificarSesion);

router.get('/conversaciones', async (req, res) => {
    res.json({ status: 'success', data: await conversaciones.listarConversaciones(usuarioDe(req)) });
});

router.post('/conversaciones', exigirClave, express.raw({ type: TIPOS_IMAGEN, limit: '4mb' }), async (req, res) => {
    const pedido = leerPreguntaNueva(req);
    if (pedido.error) return falla(res, 400, pedido.error);
    if (!dentroDelLimite('nueva', usuarioDe(req))) return falla(res, 429, `Llegaste al límite de ${LIMITE_POR_HORA.nueva} preguntas nuevas por hora`);
    let solucion;
    try {
        solucion = pedido.imagen ? await resolverImagen(pedido.imagen, pedido.tipoImagen) : await resolverTexto(pedido.texto);
    } catch (fallo) {
        console.error('Error al resolver con IA:', fallo);
        return falla(res, 502, 'La IA no pudo resolver la pregunta. Prueba otra vez o con más detalle.');
    }
    const conversacion = await conversaciones.crearConversacion({
        usuarioId: usuarioDe(req),
        titulo: tituloDe(solucion, pedido.texto),
        solucion,
        consulta: pedido.texto || null,
        imagen: pedido.imagen || null,
        tipoImagen: pedido.tipoImagen || null
    });
    res.status(201).json({ status: 'success', data: conversacion });
});

router.get('/conversaciones/:id', exigirId, async (req, res) => {
    const conversacion = await conversaciones.buscarConversacion(Number(req.params.id), usuarioDe(req));
    if (!conversacion) return falla(res, 404, 'Conversación no encontrada');
    res.json({ status: 'success', data: conversacion });
});

router.get('/conversaciones/:id/imagen', exigirId, async (req, res) => {
    const imagen = await conversaciones.buscarImagen(Number(req.params.id), usuarioDe(req));
    if (!imagen?.imagen) return falla(res, 404, 'Imagen no encontrada');
    res.set('Cache-Control', 'private, max-age=86400').type(imagen.tipo_imagen).send(imagen.imagen);
});

router.post('/conversaciones/:id/mensajes', exigirClave, exigirId, async (req, res) => {
    const conversacion = await conversaciones.buscarConversacion(Number(req.params.id), usuarioDe(req));
    if (!conversacion) return falla(res, 404, 'Conversación no encontrada');
    const consulta = validarConsulta(req.body, conversacion.solucion);
    if (consulta.error) return falla(res, 400, consulta.error);
    if (!dentroDelLimite('pregunta', usuarioDe(req))) return falla(res, 429, `Llegaste al límite de ${LIMITE_POR_HORA.pregunta} preguntas por hora`);
    let respuesta;
    try {
        respuesta = await responderPregunta({ solucion: conversacion.solucion, historial: conversacion.mensajes, ...consulta });
    } catch (fallo) {
        console.error('Error al responder con IA:', fallo);
        return falla(res, 502, 'La IA no pudo responder ahora. Intenta de nuevo en unos segundos.');
    }
    const mensajes = await conversaciones.guardarIntercambio(conversacion.id, { ...consulta, respuesta }).catch((fallo) => {
        if (fallo.code === CONVERSACION_BORRADA) return null;
        throw fallo;
    });
    if (!mensajes) return falla(res, 404, 'La conversación se eliminó');
    res.status(201).json({ status: 'success', data: mensajes });
});

router.delete('/conversaciones/:id', exigirId, async (req, res) => {
    const eliminada = await conversaciones.eliminarConversacion(Number(req.params.id), usuarioDe(req));
    if (!eliminada) return falla(res, 404, 'Conversación no encontrada');
    res.status(204).end();
});

router.use((fallo, req, res, next) => {
    if (fallo.status === 413) return falla(res, 413, 'La imagen pesa más de 4 MB');
    if (fallo.type?.startsWith('entity.') || fallo.status === 400) return falla(res, 400, 'No se pudo leer lo que enviaste');
    console.error('Error en la IA:', fallo);
    falla(res, 500, 'Error del servidor');
});

module.exports = router;
