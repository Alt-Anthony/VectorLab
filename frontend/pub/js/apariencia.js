(() => {
    const CLAVE = 'vectorlab-tema';
    const SVG = (trazo) => `<svg class="icono" viewBox="0 0 24 24" aria-hidden="true">${trazo}</svg>`;
    const LUNA = SVG('<path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a7 7 0 0 0 10.7 10.7z"/>');
    const SOL = SVG('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');

    const leer = () => {
        try {
            return localStorage.getItem(CLAVE) === 'claro' ? 'claro' : 'oscuro';
        } catch {
            return 'oscuro';
        }
    };

    const aplicar = (tema) => {
        document.documentElement.dataset.tema = tema;
        document.querySelectorAll('[data-cambiar-tema]').forEach((boton) => {
            boton.innerHTML = tema === 'claro' ? LUNA : SOL;
            boton.title = tema === 'claro' ? 'Modo oscuro' : 'Modo claro';
            boton.setAttribute('aria-label', boton.title);
        });
    };

    const cambiar = () => {
        const tema = leer() === 'claro' ? 'oscuro' : 'claro';
        try {
            localStorage.setItem(CLAVE, tema);
        } catch {}
        aplicar(tema);
    };

    aplicar(leer());
    document.addEventListener('DOMContentLoaded', () => {
        aplicar(leer());
        document.querySelectorAll('[data-cambiar-tema]').forEach((boton) => boton.addEventListener('click', cambiar));
    });
    window.addEventListener('storage', (evento) => {
        if (evento.key === CLAVE) aplicar(leer());
    });
})();
