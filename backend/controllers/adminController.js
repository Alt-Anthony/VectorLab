const bcrypt = require('bcrypt');
const { crearAdmin,
    obtenerEstudiantes,
    obtenerAdministradores,
    obtenerUsuarioPorId,
    eliminarEstudiantePorId,
    eliminarAdminPorId,
    cambiarEstadoSuspension,
    cerrarSesionesDeUsuario } = require('../data/users');

exports.listarEstudiantes = async (req, res) => {
    try {
        const estudiantes = await obtenerEstudiantes();
        res.status(200).json({ status: 'success', data: estudiantes });
    } catch (error) {
        res.status(500).json({ status: 'fail', message: 'Error al obtener estudiantes' });
    }
};

exports.listarAdministradores = async (req, res) => {
    try {
        const administradores = await obtenerAdministradores();
        res.status(200).json({ status: 'success', data: administradores });
    } catch (error) {
        console.error('Error en listar', error);
        res.status(500).json({ status: 'fail', message: 'Error al obtener administradores' });
    }
};

exports.eliminarEstudiante = async (req, res) => {
    const { id } = req.params;

    if (!Number.isInteger(Number(id))) {
        return res.status(400).json({ status: 'fail', message: 'El ID debe ser un número entero' });
    }

    try {
        const eliminado = await eliminarEstudiantePorId(id);
        if (!eliminado) {
            return res.status(404).json({ status: 'fail', message: 'Estudiante no encontrado' });
        }
        await cerrarSesionesDeUsuario(Number(id));
        res.status(200).json({ status: 'success', message: 'Estudiante eliminado correctamente', data: eliminado });
    } catch (error) {
        res.status(500).json({ status: 'fail', message: 'Error al eliminar estudiante' });
    }
};
//nueva funcion de elminar admin
exports.eliminarAdmin = async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
        return res.status(400).json({ status: 'fail', message: 'El ID debe ser un número entero' });
    }

    if (id === req.session.usuario.id) {
        return res.status(403).json({ status: 'fail', message: 'No puedes eliminar tu propia cuenta' });
    }

    try {
        const eliminado = await eliminarAdminPorId(id);
        if (!eliminado) {
            return res.status(404).json({ status: 'fail', message: 'Administrador no encontrado o no se puede eliminar' });
        }
        await cerrarSesionesDeUsuario(id);
        res.status(200).json({ status: 'success', message: 'Administrador eliminado correctamente', data: eliminado });
    } catch (error) {
        res.status(500).json({ status: 'fail', message: 'Error al eliminar administrador' });
    }
};
//nueva funcion de suspension de usuario
exports.cambiarSuspensionUsuario = async (req, res) => {
    const id = Number(req.params.id);
    const { suspendido } = req.body;
    const solicitante = req.session.usuario;

    if (!Number.isInteger(id) || typeof suspendido !== 'boolean') {
        return res.status(400).json({ status: 'fail', message: 'Datos inválidos para actualizar el estado' });
    }

    if (id === solicitante.id) {
        return res.status(403).json({ status: 'fail', message: 'No puedes suspender tu propia cuenta' });
    }

    try {
        const objetivo = await obtenerUsuarioPorId(id);
        if (!objetivo) {
            return res.status(404).json({ status: 'fail', message: 'Usuario no encontrado' });
        }

        if (objetivo.rol === 'superadmin') {
            return res.status(403).json({ status: 'fail', message: 'No se puede suspender a un superadministrador' });
        }

        if (objetivo.rol === 'admin' && solicitante.rol !== 'superadmin') {
            return res.status(403).json({ status: 'fail', message: 'Solo el superadministrador puede suspender a un administrador' });
        }

        const actualizado = await cambiarEstadoSuspension(id, suspendido);
        if (suspendido) {
            await cerrarSesionesDeUsuario(id);
        }

        const accion = suspendido ? 'suspendida' : 'reactivada';
        res.status(200).json({
            status: 'success',
            message: `Cuenta de ${actualizado.nombre} ${accion} correctamente`,
            data: actualizado
        });
    } catch (error) {
        console.error('Error al cambiar suspensión:', error);
        res.status(500).json({ status: 'fail', message: 'Error al actualizar el estado del usuario' });
    }
};

exports.registrarAdmin = async (req, res) => {
    const { nombre, email, password } = req.body;
    const creadorId = req.session.usuario.id;
    try {
        const passwordHash = await bcrypt.hash(password, 10);
        const nuevoAdmin = await crearAdmin(nombre, email, passwordHash, creadorId);

        res.status(201).json({ status: 'success', message: 'Administrador creado correctamente', data: nuevoAdmin });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ status: 'fail', message: 'El correo electrónico ya está registrado' });
        }
        res.status(500).json({ status: 'fail', message: 'Error al crear administrador' });
    }
};