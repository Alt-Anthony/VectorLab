const SUGERENCIAS = ['No entiendo este paso', '¿De dónde sale esta fórmula?', 'Explícalo más simple'];
const AVISO_INICIAL = 'Aquí aparecerá la figura de la pregunta y se moverá con cada paso.';
const ALTO_MAXIMO_TEXTO = 140;
const ID_VALIDO = /^[1-9]\d*$/;

const mensajes = document.getElementById('mensajes');
const lista = document.getElementById('listaConversaciones');
const texto = document.getElementById('textoPregunta');
const botonEnviar = document.getElementById('btnEnviar');
const entrada = document.getElementById('inputImagen');
const sugerencias = document.getElementById('sugerencias');
const laboratorio = document.getElementById('laboratorio');
const aviso = document.getElementById('avisoLaboratorio');
const zonaChat = document.getElementById('zonaChat');
const cajaAdjunto = document.getElementById('adjunto');
const vistaAdjunto = document.getElementById('vistaAdjunto');

let conversacion = null;
let pasoActual = -1;
let ocupado = false;
let solicitud = 0;
let adjunta = null;

const pasos = () => conversacion?.solucion.pasos || [];

function burbuja(clase, ...contenido) {
    const elemento = crearElemento('div', `burbuja ${clase}`);
    elemento.append(...contenido);
    mensajes.append(elemento);
    elemento.scrollIntoView({ behavior: 'smooth', block: 'end' });
    return elemento;
}

function textoConFormulas(contenido, clase = 'chat-texto') {
    const parrafo = crearElemento('p', clase, contenido);
    renderizarFormulas(parrafo);
    return parrafo;
}

function escribiendo(nota) {
    const puntos = crearElemento('div', 'escribiendo');
    puntos.append(crearElemento('span'), crearElemento('span'), crearElemento('span'));
    return burbuja('ia', puntos, ...(nota ? [crearElemento('p', 'chat-nota', nota)] : []));
}

const mostrarFalla = (mensaje) => burbuja('ia error', crearElemento('p', 'chat-texto', mensaje));

const ICONO_IMAGEN = '<svg class="icono" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4.5-4.5L6 21"/></svg>';

function mostrarBienvenida() {
    const zona = crearElemento('label', 'chat-bienvenida');
    zona.htmlFor = 'inputImagen';
    const icono = crearElemento('span', 'chat-bienvenida-icono');
    icono.innerHTML = ICONO_IMAGEN;
    zona.append(
        icono,
        crearElemento('h2', '', 'Sube una foto o escribe tu pregunta'),
        crearElemento('p', '', 'Resuelvo ejercicios paso a paso y los dibujo en el laboratorio. También puedes preguntarme una duda general.'),
        crearElemento('span', 'chat-bienvenida-pista', 'Haz clic, arrastra o pega una imagen, o escribe abajo')
    );
    mensajes.replaceChildren(zona);
}

function crearLineaPasos() {
    const linea = crearElemento('ol', 'linea-pasos');
    linea.append(...pasos().map((paso, indice) => {
        const item = crearElemento('li');
        const boton = crearElemento('button', '', String(indice + 1));
        boton.type = 'button';
        boton.title = paso.titulo;
        boton.addEventListener('click', () => irAPaso(indice));
        item.append(boton);
        return item;
    }));
    return linea;
}

function crearSolucion(solucion) {
    const contenedor = crearElemento('div', 'chat-solucion');
    if (solucion.enunciado) contenedor.append(crearElemento('p', 'chat-enunciado', solucion.enunciado));
    if (solucion.alternativas.length > 0) {
        const alternativas = crearElemento('ul', 'chat-alternativas');
        alternativas.append(...solucion.alternativas.map((a) => crearElemento('li', a.letra === solucion.respuesta ? 'correcta' : '', `${a.letra}) ${a.texto}`)));
        contenedor.append(alternativas);
    } else if (solucion.respuesta) {
        contenedor.append(crearElemento('p', 'correcta-texto', `Respuesta: ${solucion.respuesta}`));
    }
    if (pasos().length > 0) contenedor.append(crearLineaPasos(), crearElemento('div', 'chat-paso'));
    renderizarFormulas(contenedor);
    return contenedor;
}

function botonPaso(etiqueta, indice) {
    const boton = crearElemento('button', 'chat-paso-boton', etiqueta);
    boton.type = 'button';
    boton.disabled = indice < 0 || indice >= pasos().length;
    boton.addEventListener('click', () => irAPaso(indice));
    return boton;
}

function crearInicioPasos() {
    const boton = crearElemento('button', 'chat-iniciar', 'Iniciar paso a paso');
    boton.type = 'button';
    boton.addEventListener('click', () => irAPaso(0));
    return [crearElemento('p', 'chat-texto', `La resolví en ${pasos().length} pasos. Empieza cuando quieras y el laboratorio se moverá con cada paso.`), boton];
}

function mostrarPaso() {
    actualizarComposer();
    const paso = pasos()[pasoActual];
    const tarjeta = mensajes.querySelector('.chat-paso');
    if (!tarjeta) return;
    mensajes.querySelectorAll('.linea-pasos li').forEach((item, indice) => {
        item.classList.toggle('activo', indice === pasoActual);
        item.classList.toggle('visto', indice < pasoActual);
    });
    if (!paso) return tarjeta.replaceChildren(...crearInicioPasos());
    const esUltimo = pasoActual === pasos().length - 1;
    mensajes.querySelector('.chat-alternativas')?.classList.toggle('revelada', esUltimo || paso.respuesta);
    const navegacion = crearElemento('div', 'chat-paso-nav');
    navegacion.append(botonPaso('‹ Anterior', pasoActual - 1), crearElemento('span', '', `Paso ${pasoActual + 1} de ${pasos().length}`), botonPaso('Siguiente ›', pasoActual + 1));
    tarjeta.replaceChildren(
        crearElemento('h3', '', paso.titulo),
        crearElemento('p', 'chat-texto', paso.explicacion),
        ...paso.formulas.map((formula) => crearElemento('p', 'chat-formula', `$$${formula}$$`)),
        navegacion
    );
    renderizarFormulas(tarjeta);
}

function irAPaso(indice, desdeLaboratorio = false) {
    if (indice < 0 || indice >= pasos().length || (desdeLaboratorio && indice === pasoActual)) return;
    pasoActual = indice;
    mostrarPaso();
    if (!desdeLaboratorio && conversacion.solucion.escena) {
        laboratorio.contentWindow?.postMessage({ tipo: 'ir-a-paso', indice }, window.location.origin);
    }
}

function crearMensaje(mensaje) {
    const etiqueta = mensaje.rol === 'usuario' && Number.isInteger(mensaje.paso) ? [crearElemento('span', 'chat-etiqueta-paso', `Paso ${mensaje.paso + 1}`)] : [];
    return burbuja(mensaje.rol, ...etiqueta, textoConFormulas(mensaje.texto));
}

function mostrarLaboratorio(solucion) {
    laboratorio.hidden = !solucion?.escena;
    aviso.hidden = Boolean(solucion?.escena);
    if (!solucion?.escena) {
        laboratorio.removeAttribute('src');
        aviso.textContent = solucion ? 'Esta pregunta no necesita figura; sigue los pasos en el chat.' : AVISO_INICIAL;
        return;
    }
    sessionStorage.setItem('vectorlab-ia', JSON.stringify(solucion));
    laboratorio.src = `/laboratorio?fuente=ia&modo=solucion&incrustado=1&c=${conversacion.id}`;
}

function crearSugerencia(sugerencia) {
    const boton = crearElemento('button', 'chat-sugerencia', sugerencia);
    boton.type = 'button';
    boton.addEventListener('click', () => enviarPregunta(sugerencia));
    return boton;
}

function textoDeAyuda() {
    if (adjunta) return 'Presiona enviar para resolver esta pregunta';
    if (!conversacion) return 'Escribe un enunciado o una duda, o adjunta una foto';
    return pasoActual >= 0 ? `Pregunta sobre el paso ${pasoActual + 1}…` : 'Pregunta lo que no entiendas…';
}

function actualizarComposer() {
    const conDudas = Boolean(conversacion) && !ocupado && !adjunta;
    texto.disabled = Boolean(adjunta);
    texto.placeholder = textoDeAyuda();
    botonEnviar.disabled = ocupado || (!adjunta && !texto.value.trim());
    sugerencias.replaceChildren(...(conDudas ? SUGERENCIAS.map(crearSugerencia) : []));
}

function quitarAdjunto() {
    if (vistaAdjunto.src) URL.revokeObjectURL(vistaAdjunto.src);
    vistaAdjunto.removeAttribute('src');
    adjunta = null;
    cajaAdjunto.hidden = true;
    actualizarComposer();
}

function adjuntar(archivo) {
    if (ocupado || !archivo) return;
    const error = validarImagenIa(archivo);
    if (error) return mostrarFalla(error);
    quitarAdjunto();
    adjunta = archivo;
    vistaAdjunto.src = URL.createObjectURL(archivo);
    document.getElementById('nombreAdjunto').textContent = archivo.name || 'Imagen pegada';
    cajaAdjunto.hidden = false;
    actualizarComposer();
    botonEnviar.focus();
}

function enviar() {
    if (adjunta) {
        const archivo = adjunta;
        quitarAdjunto();
        return subirImagen(archivo);
    }
    if (conversacion) return enviarPregunta(texto.value);
    resolverTexto(texto.value);
}

const marcarActiva = () =>
    lista.querySelectorAll('.chat-item').forEach((fila) => fila.classList.toggle('activa', Number(fila.dataset.id) === conversacion?.id));

function crearPreguntaEnviada() {
    if (!conversacion.tiene_imagen) return textoConFormulas(conversacion.consulta || conversacion.titulo);
    const imagen = crearElemento('img', 'chat-imagen');
    imagen.src = `/api/ia/conversaciones/${conversacion.id}/imagen`;
    imagen.alt = 'Pregunta enviada';
    return imagen;
}

function mostrarConversacion() {
    mensajes.replaceChildren();
    burbuja('usuario', crearPreguntaEnviada());
    burbuja('ia', crearSolucion(conversacion.solucion));
    pasoActual = -1;
    mostrarPaso();
    conversacion.mensajes.forEach(crearMensaje);
    mostrarLaboratorio(conversacion.solucion);
    actualizarComposer();
    marcarActiva();
}

function mostrarInicio() {
    conversacion = null;
    mostrarBienvenida();
    mostrarLaboratorio(null);
    actualizarComposer();
    marcarActiva();
}

function nuevaConversacion() {
    if (ocupado) return;
    solicitud += 1;
    history.pushState(null, '', window.location.pathname);
    mostrarInicio();
}

async function abrirConversacion(id, guardarEnHistorial = true) {
    if (ocupado) return;
    const propia = ++solicitud;
    try {
        const encontrada = await pedirDatos(`/api/ia/conversaciones/${id}`);
        if (propia !== solicitud || ocupado) return;
        conversacion = encontrada;
        if (guardarEnHistorial) history.pushState(null, '', `?c=${id}`);
        mostrarConversacion();
    } catch (error) {
        if (propia !== solicitud || ocupado) return;
        mostrarInicio();
        mostrarFalla(error.message);
    }
}

async function eliminarConversacion(id) {
    if (ocupado || !window.confirm('¿Eliminar esta conversación?')) return;
    try {
        await pedirDatos(`/api/ia/conversaciones/${id}`, { method: 'DELETE' });
        if (conversacion?.id === id) nuevaConversacion();
        cargarHistorial();
    } catch (error) {
        mostrarFalla(error.message);
    }
}

function crearItemHistorial(item) {
    const fila = crearElemento('div', 'chat-item');
    fila.dataset.id = item.id;
    const enlace = crearElemento('a', '', item.titulo);
    enlace.href = `?c=${item.id}`;
    enlace.title = item.titulo;
    enlace.addEventListener('click', (evento) => {
        evento.preventDefault();
        abrirConversacion(item.id);
    });
    const borrar = crearElemento('button', 'chat-borrar', '×');
    borrar.type = 'button';
    borrar.setAttribute('aria-label', `Eliminar ${item.titulo}`);
    borrar.addEventListener('click', () => eliminarConversacion(item.id));
    fila.append(enlace, borrar);
    return fila;
}

async function cargarHistorial() {
    try {
        const conversaciones = await pedirDatos('/api/ia/conversaciones');
        lista.replaceChildren(...(conversaciones.length > 0 ? conversaciones.map(crearItemHistorial) : [crearElemento('p', 'chat-vacio', 'Aún no tienes conversaciones.')]));
        marcarActiva();
    } catch (error) {
        mostrarError(lista, error);
    }
}

async function empezarConversacion(pregunta, pedir) {
    ocupado = true;
    solicitud += 1;
    conversacion = null;
    actualizarComposer();
    mostrarLaboratorio(null);
    mensajes.replaceChildren();
    burbuja('usuario', pregunta);
    const espera = escribiendo('Resolviendo la pregunta y armando la figura… puede tardar hasta un minuto.');
    try {
        conversacion = await pedir();
        ocupado = false;
        history.pushState(null, '', `?c=${conversacion.id}`);
        mostrarConversacion();
        cargarHistorial();
    } catch (fallo) {
        ocupado = false;
        espera.remove();
        mostrarFalla(fallo.message);
        actualizarComposer();
    }
}

function subirImagen(archivo) {
    if (ocupado || !archivo) return;
    const error = validarImagenIa(archivo);
    if (error) return mostrarFalla(error);
    const vista = crearElemento('img', 'chat-imagen');
    vista.src = URL.createObjectURL(archivo);
    vista.alt = 'Pregunta enviada';
    vista.addEventListener('load', () => URL.revokeObjectURL(vista.src), { once: true });
    empezarConversacion(vista, () => resolverImagenConIa(archivo));
}

function resolverTexto(enunciado) {
    const limpio = enunciado.trim();
    if (ocupado || !limpio) return;
    texto.value = '';
    ajustarAltura();
    empezarConversacion(textoConFormulas(limpio), () => resolverTextoConIa(limpio));
}

async function enviarPregunta(pregunta) {
    const limpia = pregunta.trim();
    if (!conversacion || ocupado || !limpia) return;
    const paso = pasoActual >= 0 ? pasoActual : null;
    ocupado = true;
    texto.value = '';
    ajustarAltura();
    actualizarComposer();
    crearMensaje({ rol: 'usuario', texto: limpia, paso });
    const espera = escribiendo();
    const actual = conversacion;
    try {
        const nuevos = await pedirDatos(`/api/ia/conversaciones/${actual.id}/mensajes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pregunta: limpia, paso })
        });
        espera.remove();
        crearMensaje(nuevos[nuevos.length - 1]);
        conversacion = { ...actual, mensajes: [...actual.mensajes, ...nuevos] };
        cargarHistorial();
    } catch (error) {
        espera.remove();
        mostrarFalla(error.message);
    }
    ocupado = false;
    actualizarComposer();
    texto.focus();
}

function ajustarAltura() {
    texto.style.height = 'auto';
    texto.style.height = `${Math.min(texto.scrollHeight, ALTO_MAXIMO_TEXTO)}px`;
}

async function abrirSegunUrl() {
    if (ocupado) return;
    const parametros = new URLSearchParams(window.location.search);
    const id = parametros.get('c');
    if (ID_VALIDO.test(id || '')) return abrirConversacion(Number(id), false);
    mostrarInicio();
    if (!parametros.has('nueva')) return;
    history.replaceState(null, '', window.location.pathname);
    try {
        const pendiente = await tomarPendiente();
        if (typeof pendiente === 'string') resolverTexto(pendiente);
        else if (pendiente) subirImagen(pendiente);
    } catch (error) {
        mostrarFalla('No se pudo leer lo que enviaste. Vuelve a intentarlo.');
    }
}

document.getElementById('btnNueva').addEventListener('click', nuevaConversacion);
document.getElementById('quitarAdjunto').addEventListener('click', quitarAdjunto);
document.getElementById('formChat').addEventListener('submit', (evento) => {
    evento.preventDefault();
    enviar();
});
texto.addEventListener('input', () => {
    ajustarAltura();
    actualizarComposer();
});
texto.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Enter' || evento.shiftKey) return;
    evento.preventDefault();
    enviar();
});
entrada.addEventListener('change', () => {
    adjuntar(entrada.files[0]);
    entrada.value = '';
});
zonaChat.addEventListener('dragover', (evento) => {
    evento.preventDefault();
    zonaChat.classList.add('encima');
});
zonaChat.addEventListener('dragleave', () => zonaChat.classList.remove('encima'));
zonaChat.addEventListener('drop', (evento) => {
    evento.preventDefault();
    zonaChat.classList.remove('encima');
    adjuntar(evento.dataTransfer.files[0]);
});
document.addEventListener('paste', (evento) => {
    const imagen = [...evento.clipboardData.files].find((archivo) => TIPOS_IMAGEN_IA.includes(archivo.type));
    if (imagen) adjuntar(imagen);
});
window.addEventListener('popstate', abrirSegunUrl);
window.addEventListener('message', (evento) => {
    if (evento.origin !== window.location.origin || evento.source !== laboratorio.contentWindow) return;
    if (evento.data?.tipo === 'pasos-listos' && pasoActual >= 0) laboratorio.contentWindow.postMessage({ tipo: 'ir-a-paso', indice: pasoActual }, window.location.origin);
    if (evento.data?.tipo === 'paso') irAPaso(evento.data.indice, true);
});

cargarHistorial();
abrirSegunUrl();
