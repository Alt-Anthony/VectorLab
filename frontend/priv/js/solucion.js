// Solución de una pregunta: enunciado, figura y alternativas a la izquierda; laboratorio con su figura a la derecha.

const idPregunta = new URLSearchParams(window.location.search).get('pregunta');

// Guarda el intento en el servidor; el servidor dice si es correcto
async function registrarIntento(preguntaId, letra) {
    const res = await fetch('/api/panel/intentos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pregunta_id: preguntaId, respuesta: letra })
    });
    if (res.status === 401) {
        window.location.href = '/pub/pages/login.html';
        throw new Error('Tu sesión expiró');
    }
    const respuesta = await res.json();
    if (!res.ok) {
        throw new Error(respuesta.message || 'No se pudo guardar el intento');
    }
    return respuesta.data;
}

function crearAlternativas(pregunta) {
    const lista = crearElemento('ul', 'alternativas');
    const mensaje = crearElemento('p', 'intento-mensaje');
    let ocupada = false;

    pregunta.alternativas.forEach((a) => {
        const item = crearElemento('li', `elegible${a.es_correcta ? ' correcta' : ''}`, `${a.letra}) ${a.texto}`);

        item.addEventListener('click', async () => {
            // No hace nada si ya se resolvió, si se está guardando o si esta opción ya falló
            if (ocupada || lista.classList.contains('resuelta') || item.classList.contains('fallo')) return;
            ocupada = true;

            try {
                const intento = await registrarIntento(pregunta.id, a.letra);
                if (intento.es_correcta) {
                    item.classList.add('acierto');
                    lista.classList.add('resuelta');
                    mensaje.className = 'intento-mensaje ok';
                    mensaje.textContent = '¡Correcto! Tu intento quedó guardado.';
                } else {
                    item.classList.add('fallo');
                    mensaje.className = 'intento-mensaje mal';
                    mensaje.textContent = 'Incorrecto. Tu intento quedó guardado, prueba otra alternativa.';
                }
            } catch (error) {
                mensaje.className = 'intento-mensaje mal';
                mensaje.textContent = error.message;
            }
            ocupada = false;
        });

        lista.append(item);
    });

    return { lista, mensaje };
}

// Al abrir la resolución también se marca en verde la alternativa correcta
function crearResolucion(pregunta, lista) {
    const detalles = crearElemento('details', 'respuesta');
    const correcta = pregunta.alternativas.find((a) => a.es_correcta);
    detalles.append(
        crearElemento('summary', '', 'Ver respuesta y resolución'),
        crearElemento('p', 'correcta-texto', correcta ? `Respuesta: ${correcta.letra}) ${correcta.texto}` : 'Sin respuesta registrada'),
        crearElemento('p', '', pregunta.resolucion || 'Sin resolución.')
    );
    detalles.addEventListener('toggle', () => lista.classList.toggle('revelada', detalles.open));
    return detalles;
}

function mostrarPregunta(pregunta) {
    document.title = `${pregunta.tema} · Pregunta ${pregunta.numero} - VectorLab`;
    document.getElementById('ubicacion').textContent = `${pregunta.curso} · ${pregunta.tema} · Pregunta ${pregunta.numero}`;

    const contenedor = document.getElementById('pregunta');
    const { lista, mensaje } = crearAlternativas(pregunta);
    const elementos = [
        crearElemento('h1', '', `Pregunta ${pregunta.numero}`),
        crearElemento('p', 'sol-fuente', pregunta.fuente),
        crearElemento('p', 'enunciado', pregunta.enunciado)
    ];
    if (pregunta.imagen) {
        const figura = crearElemento('figure', 'figura');
        const img = crearElemento('img');
        img.src = pregunta.imagen;
        img.alt = 'Figura de la pregunta';
        figura.append(img);
        elementos.push(figura);
    }
    elementos.push(lista, mensaje, crearResolucion(pregunta, lista));
    contenedor.replaceChildren(...elementos);
    renderizarFormulas(contenedor);
}

// El laboratorio (iframe) avisa qué paso muestra; en el paso de la respuesta se marca la alternativa correcta
window.addEventListener('message', (evento) => {
    if (evento.origin !== window.location.origin || evento.data?.tipo !== 'paso') return;
    document.querySelector('.alternativas')?.classList.toggle('revelada', Boolean(evento.data.paso?.respuesta));
});

async function iniciar() {
    const contenedor = document.getElementById('pregunta');
    if (!/^[1-9]\d*$/.test(idPregunta || '')) {
        mostrarError(contenedor, new Error('No se indicó la pregunta'));
        return;
    }

    try {
        const pregunta = await pedirDatos(`/api/preguntas/${idPregunta}`);
        document.getElementById('laboratorio').src = `/laboratorio?pregunta=${idPregunta}&modo=solucion`;
        mostrarPregunta(pregunta);
    } catch (error) {
        mostrarError(contenedor, error);
    }
}

iniciar();
