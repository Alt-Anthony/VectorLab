const express = require('express');
const router = express.Router();
const { listarEstudiantes,
    listarAdministradores,
    eliminarEstudiante,
    eliminarAdmin,
    cambiarSuspensionUsuario,
    registrarAdmin } = require('../controllers/adminController');
const { verificarSesion, esAdmin, esSuperAdmin } = require('../middlewares/authMiddleware');

router.get('/', verificarSesion, esAdmin, listarEstudiantes);
router.get('/administradores', verificarSesion, esAdmin, listarAdministradores);
router.delete('/:id', verificarSesion, esAdmin, eliminarEstudiante);
router.delete('/administradores/:id', verificarSesion, esSuperAdmin, eliminarAdmin);
router.patch('/:id/suspension', verificarSesion, esAdmin, cambiarSuspensionUsuario);
router.post('/nuevo-admin', verificarSesion, esAdmin, registrarAdmin);

module.exports = router;