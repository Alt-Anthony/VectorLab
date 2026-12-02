const instrucciones = require('./instrucciones');
const { armarConsulta } = require('./tutor');

const URL_GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models';
const TIPOS_IMAGEN = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAXIMO_IMAGEN = 4 * 1024 * 1024;
const UNIDADES = ['N', 'kg', 'kgf'];
const TIEMPO_MAXIMO_MS = 180000;
const MODELO_OCUPADO = new Set([429, 503]);

const esObjeto = (valor) => valor !== null && typeof valor === 'object' && !Array.isArray(valor);
const lista = (valor) => (Array.isArray(valor) ? valor : []);
const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');
const textos = (valor) => lista(valor).map(texto).filter(Boolean);

function validarImagen(tipo, imagen) {
    if (!TIPOS_IMAGEN.has(tipo)) return 'La imagen debe ser PNG, JPG o WEBP';
    if (!Buffer.isBuffer(imagen) || imagen.length === 0) return 'No llegó ninguna imagen';
    if (imagen.length > MAXIMO_IMAGEN) return 'La imagen pesa más de 4 MB';
    return null;
}

const normalizarPaso = (paso) => ({
    titulo: texto(paso.titulo),
    explicacion: texto(paso.explicacion),
    formulas: textos(paso.formulas),
    resaltar: textos(paso.resaltar),
    mostrar: textos(paso.mostrar),
    flechas: lista(paso.flechas).filter(esObjeto),
    simular: paso.simular === true,
    respuesta: paso.respuesta === true
});

function normalizarEscena(escena) {
    if (!esObjeto(escena)) return null;
    const piezas = lista(escena.piezas).filter(esObjeto);
    const objetos = lista(escena.objetos).filter(esObjeto);
    if (piezas.length === 0 && objetos.length === 0) return null;
    return {
        unidad: UNIDADES.includes(escena.unidad) ? escena.unidad : 'N',
        piezas,
        escala: Number(escena.escala) > 0 ? Number(escena.escala) : 20,
        unidadLargo: texto(escena.unidadLargo).slice(0, 10) || 'u',
        objetos
    };
}

function normalizarResultado(datos) {
    const fuente = esObjeto(datos) ? datos : {};
    return {
        enunciado: texto(fuente.enunciado),
        alternativas: lista(fuente.alternativas)
            .filter(esObjeto)
            .map((a) => ({ letra: texto(a.letra).toUpperCase(), texto: texto(a.texto) }))
            .filter((a) => a.letra && a.texto),
        respuesta: texto(fuente.respuesta),
        pasos: lista(fuente.pasos).filter(esObjeto).map(normalizarPaso).filter((paso) => paso.titulo),
        escena: normalizarEscena(fuente.escena)
    };
}

const MODELOS_SOLUCION = 'gemini-3.5-flash,gemini-3.5-flash-lite';
const MODELOS_CHAT = 'gemini-3.5-flash-lite,gemini-3.5-flash';
const listaDeModelos = (valor, porDefecto) => (valor || porDefecto).split(',').map(texto).filter(Boolean);

async function pedirAGemini(modelo, cuerpo) {
    const respuesta = await fetch(`${URL_GEMINI}/${modelo}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: cuerpo,
        signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS)
    });
    return { estado: respuesta.status, datos: await respuesta.json() };
}

async function generar(modelos, partes, generationConfig) {
    const cuerpo = JSON.stringify({ contents: [{ parts: partes }], generationConfig });
    for (const modelo of modelos) {
        const { estado, datos } = await pedirAGemini(modelo, cuerpo);
        if (MODELO_OCUPADO.has(estado)) continue;
        if (estado !== 200) throw new Error(`Gemini ${modelo} ${estado}: ${datos.error?.message}`);
        return lista(datos.candidates?.[0]?.content?.parts).map((parte) => parte.text || '').join('');
    }
    throw new Error('Todos los modelos de Gemini están ocupados');
}

async function resolver(pregunta) {
    const salida = await generar(
        listaDeModelos(process.env.GEMINI_MODEL, MODELOS_SOLUCION),
        [{ text: instrucciones }, pregunta],
        { responseMimeType: 'application/json', temperature: 0.2 }
    );
    return normalizarResultado(JSON.parse(salida.replace(/^```(?:json)?\s*|\s*```$/g, '').replace(/\\u0000/g, '')));
}

const resolverImagen = (imagen, tipo) => resolver({ inline_data: { mime_type: tipo, data: imagen.toString('base64') } });
const resolverTexto = (enunciado) => resolver({ text: `PREGUNTA ESCRITA POR EL ESTUDIANTE:\n${enunciado}` });

async function responderPregunta(consulta) {
    const salida = await generar(listaDeModelos(process.env.GEMINI_MODEL_CHAT, MODELOS_CHAT), [{ text: armarConsulta(consulta) }], { temperature: 0.4 });
    const respuesta = texto(salida);
    if (!respuesta) throw new Error('Gemini devolvió una respuesta vacía');
    return respuesta;
}

module.exports = { resolverImagen, resolverTexto, responderPregunta, normalizarResultado, validarImagen };
