// Funciones compartidas por las páginas de cursos, temas y preguntas.

// Pide datos a la API (GET, o POST/DELETE con opciones) y devuelve el campo `data`. Si la sesión expiró, vuelve al login.
async function pedirDatos(url, opciones) {
    const res = await fetch(url, opciones);
    if (res.status === 401) {
        window.location.href = '../../pub/pages/login.html';
        throw new Error('Tu sesión expiró');
    }
    if (res.status === 204) return null;

    const respuesta = await res.json();
    if (!res.ok) {
        throw new Error(respuesta.message || 'No se pudieron cargar los datos');
    }
    return respuesta.data;
}

// Crea un elemento HTML con clase y texto. Usa textContent para no interpretar HTML.
function crearElemento(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto !== undefined && texto !== null) elemento.textContent = texto;
    return elemento;
}

// El banco escribe las fórmulas con $$...$$ dentro de la oración, así que se muestran en línea (KaTeX)
const OPCIONES_KATEX = {
    delimiters: [
        { left: '$$', right: '$$', display: false },
        { left: '$', right: '$', display: false }
    ],
    throwOnError: false
};

function renderizarFormulas(elemento) {
    if (typeof window.renderMathInElement === 'function') {
        window.renderMathInElement(elemento, OPCIONES_KATEX);
    }
}

function mostrarError(contenedor, error) {
    contenedor.replaceChildren(crearElemento('p', 'error', error.message));
}

const TIPOS_IMAGEN_IA = ['image/png', 'image/jpeg', 'image/webp'];
const MAXIMO_IMAGEN_IA = 4 * 1024 * 1024;

function validarImagenIa(archivo) {
    if (!archivo || !TIPOS_IMAGEN_IA.includes(archivo.type)) return 'La imagen debe ser PNG, JPG o WEBP';
    if (archivo.size > MAXIMO_IMAGEN_IA) return 'La imagen pesa más de 4 MB';
    return null;
}

const resolverImagenConIa = (archivo) =>
    pedirDatos('/api/ia/conversaciones', { method: 'POST', headers: { 'Content-Type': archivo.type }, body: archivo });

const resolverTextoConIa = (texto) =>
    pedirDatos('/api/ia/conversaciones', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto }) });

const ALMACEN_PENDIENTE = 'pendientes';
const CLAVE_PENDIENTE = 'pregunta';

function abrirAlmacenPendiente() {
    return new Promise((resolver, rechazar) => {
        const pedido = indexedDB.open('vectorlab', 1);
        pedido.onupgradeneeded = () => pedido.result.createObjectStore(ALMACEN_PENDIENTE);
        pedido.onsuccess = () => resolver(pedido.result);
        pedido.onerror = () => rechazar(pedido.error);
    });
}

async function usarAlmacenPendiente(accion) {
    const base = await abrirAlmacenPendiente();
    return new Promise((resolver, rechazar) => {
        const transaccion = base.transaction(ALMACEN_PENDIENTE, 'readwrite');
        const pedido = accion(transaccion.objectStore(ALMACEN_PENDIENTE));
        transaccion.oncomplete = () => {
            base.close();
            resolver(pedido.result);
        };
        transaccion.onerror = () => {
            base.close();
            rechazar(transaccion.error);
        };
    });
}

const guardarPendiente = (pregunta) => usarAlmacenPendiente((almacen) => almacen.put(pregunta, CLAVE_PENDIENTE));

const tomarPendiente = () => usarAlmacenPendiente((almacen) => {
    const pedido = almacen.get(CLAVE_PENDIENTE);
    almacen.delete(CLAVE_PENDIENTE);
    return pedido;
});
