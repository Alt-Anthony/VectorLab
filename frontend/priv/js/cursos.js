// Inicio: muestra las tarjetas de los cursos.

function crearCarrusel(imagenes) {
    const carrusel = crearElemento('div', 'carrusel');
    const pista = crearElemento('div', 'carrusel-pista');
    pista.style.setProperty('--cantidad', imagenes.length);
    [...imagenes, ...imagenes].forEach((ruta) => {
        const imagen = crearElemento('img');
        imagen.src = ruta;
        imagen.alt = '';
        imagen.loading = 'lazy';
        pista.append(imagen);
    });
    carrusel.append(pista);
    return carrusel;
}

function crearTarjetaCurso(curso) {
    const tarjeta = crearElemento('a', 'tarjeta');
    tarjeta.href = `curso.html?curso=${encodeURIComponent(curso.clave)}`;
    if (curso.imagenes.length > 0) tarjeta.append(crearCarrusel(curso.imagenes));
    tarjeta.append(
        crearElemento('h3', '', curso.nombre),
        crearElemento('p', 'texto-suave', `${curso.total_temas} temas`),
        crearElemento('span', 'chip', `${curso.total_preguntas} preguntas`)
    );
    return tarjeta;
}

async function cargarCursos() {
    const contenedor = document.getElementById('listaCursos');
    try {
        const cursos = await pedirDatos('/api/cursos');
        contenedor.replaceChildren(...cursos.map(crearTarjetaCurso));
    } catch (error) {
        mostrarError(contenedor, error);
    }
}

cargarCursos();
