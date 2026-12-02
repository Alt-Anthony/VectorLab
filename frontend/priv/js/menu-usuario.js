(() => {
    const contenedor = document.querySelector('[data-menu-usuario]');
    if (!contenedor) return;

    const nodo = (etiqueta, clase, texto) => {
        const elemento = document.createElement(etiqueta);
        if (clase) elemento.className = clase;
        if (texto !== undefined) elemento.textContent = texto;
        return elemento;
    };

    const leerJson = async (url) => {
        const respuesta = await fetch(url);
        if (respuesta.status === 401) window.location.href = '/login.html';
        return respuesta.ok ? (await respuesta.json()).data : null;
    };

    const cerrarSesion = async () => {
        await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
        window.location.href = '/login.html';
    };

    function crearPanel(usuario) {
        const panel = nodo('div', 'menu-panel');
        panel.hidden = true;
        const nombre = nodo('p');
        nombre.append(nodo('strong', '', usuario.nombre));
        panel.append(nombre, nodo('small', '', usuario.email), nodo('small', '', `Rol: ${usuario.rol}`));
        const perfil = nodo('a', '', 'Mi perfil');
        perfil.href = '/priv/pages/perfil.html';
        panel.append(perfil);
        if (usuario.rol === 'admin' || usuario.rol === 'superadmin') {
            const admin = nodo('a', '', 'Panel de administración');
            admin.href = '/priv/pages/estudiantes.html';
            panel.append(admin);
        }
        const salir = nodo('button', '', 'Cerrar sesión');
        salir.type = 'button';
        salir.addEventListener('click', cerrarSesion);
        panel.append(salir);
        return panel;
    }

    async function iniciar() {
        const usuario = await leerJson('/api/perfil').catch(() => null);
        if (!usuario) return;
        const boton = nodo('button');
        boton.type = 'button';
        boton.setAttribute('aria-haspopup', 'true');
        boton.append(nodo('span', 'avatar', usuario.nombre.trim().charAt(0).toUpperCase()), nodo('span', '', usuario.nombre.split(' ')[0]));
        const panel = crearPanel(usuario);
        boton.addEventListener('click', () => { panel.hidden = !panel.hidden; });
        document.addEventListener('click', (evento) => { if (!contenedor.contains(evento.target)) panel.hidden = true; });
        document.addEventListener('keydown', (evento) => { if (evento.key === 'Escape') panel.hidden = true; });
        contenedor.replaceChildren(boton, panel);
    }

    iniciar();
})();
