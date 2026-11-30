exports.verificarSesion = (req, res, next) => {
    if (req.session && req.session.usuario) {
        return next();
    }
    if (req.originalUrl.startsWith('/api')) {
        return res.status(401).json({ status: 'fail', message: 'Unauthorized, faltan credenciales validas' });
    }
    return res.redirect('/login.html')
};

exports.esAdmin = (req, res, next) => {
    if (['admin', 'superadmin'].includes(req.session?.usuario?.rol)) {
        return next();
    }
    return res.status(403).json({ status: 'fail', message: 'Acceso denegado. Se requieren permisos de administrador.' });
};

exports.esSuperAdmin = (req, res, next) => {
    if (req.session?.usuario?.rol === 'superadmin') {
        return next();
    }
    return res.status(403).json({ status: 'fail', message: 'Acceso denegado. Se requieren permisos de superadministrador.' });
};