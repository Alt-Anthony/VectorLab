(() => {
    const MAXIMO_RECIENTES = 3;
    const estado = document.getElementById('tutorEstado');
    const bloqueRecientes = document.getElementById('bloqueRecientes');
    const recientes = document.getElementById('tutorRecientes');
    const zona = document.getElementById('zonaTutor');
    const entrada = document.getElementById('imagenTutor');
    const vacia = zona.querySelector('.tutor-zona-vacia');
    const lista = zona.querySelector('.tutor-zona-lista');
    const vista = document.getElementById('vistaTutor');
    const nombre = document.getElementById('nombreTutor');
    const botonEnviar = document.getElementById('enviarTutor');
    const formTexto = document.getElementById('formTexto');
    const textoTutor = document.getElementById('textoTutor');
    const botonTexto = document.getElementById('enviarTexto');
    let elegida = null;

    function elegir(archivo) {
        if (!archivo) return;
        const error = validarImagenIa(archivo);
        estado.textContent = error || '';
        if (error) return;
        if (vista.src) URL.revokeObjectURL(vista.src);
        elegida = archivo;
        vista.src = URL.createObjectURL(archivo);
        nombre.textContent = archivo.name || 'Imagen pegada';
        vacia.hidden = true;
        lista.hidden = false;
        botonEnviar.focus();
    }

    async function irAlChat(pregunta, boton) {
        boton.disabled = true;
        try {
            await guardarPendiente(pregunta);
            window.location.href = '/resolver?nueva=1';
        } catch (error) {
            boton.disabled = false;
            estado.textContent = 'No se pudo preparar tu pregunta. Intenta de nuevo.';
        }
    }

    const actualizarBotonTexto = () => {
        botonTexto.disabled = !textoTutor.value.trim();
    };

    async function cargarRecientes() {
        const conversaciones = await pedirDatos('/api/ia/conversaciones').catch(() => []);
        if (conversaciones.length === 0) return;
        recientes.replaceChildren(...conversaciones.slice(0, MAXIMO_RECIENTES).map((item) => {
            const enlace = crearElemento('a', '', item.titulo);
            enlace.href = `/resolver?c=${item.id}`;
            enlace.title = item.titulo;
            return enlace;
        }));
        bloqueRecientes.hidden = false;
    }

    async function saludar() {
        const usuario = await pedirDatos('/api/perfil').catch(() => null);
        if (usuario?.nombre) document.getElementById('saludoTutor').textContent = `, ${usuario.nombre.split(' ')[0]}`;
    }

    entrada.addEventListener('change', () => {
        elegir(entrada.files[0]);
        entrada.value = '';
    });
    botonEnviar.addEventListener('click', () => {
        if (elegida) irAlChat(elegida, botonEnviar);
    });
    formTexto.addEventListener('submit', (evento) => {
        evento.preventDefault();
        const pregunta = textoTutor.value.trim();
        if (pregunta) irAlChat(pregunta, botonTexto);
    });
    textoTutor.addEventListener('input', actualizarBotonTexto);
    textoTutor.addEventListener('keydown', (evento) => {
        if (evento.key !== 'Enter' || evento.shiftKey) return;
        evento.preventDefault();
        formTexto.requestSubmit();
    });
    zona.addEventListener('dragover', (evento) => {
        evento.preventDefault();
        zona.classList.add('encima');
    });
    zona.addEventListener('dragleave', () => zona.classList.remove('encima'));
    zona.addEventListener('drop', (evento) => {
        evento.preventDefault();
        zona.classList.remove('encima');
        elegir(evento.dataTransfer.files[0]);
    });
    document.addEventListener('paste', (evento) => {
        const imagen = [...evento.clipboardData.files].find((archivo) => TIPOS_IMAGEN_IA.includes(archivo.type));
        if (imagen) elegir(imagen);
    });
    window.addEventListener('pageshow', () => {
        botonEnviar.disabled = false;
        actualizarBotonTexto();
    });

    saludar();
    cargarRecientes();
})();
