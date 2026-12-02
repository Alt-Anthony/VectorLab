const MAXIMO_HISTORIAL = 10;
const MAXIMO_TEXTO = 1000;

const limpiar = (valor) => (typeof valor === 'string' ? valor.replace(/\0/g, '').trim() : '');

const describirPaso = (paso, indice) => {
    const formulas = Array.isArray(paso.formulas) && paso.formulas.length > 0 ? `\n   Fórmulas: ${paso.formulas.join(' ; ')}` : '';
    return `Paso ${indice + 1}: ${paso.titulo}\n   ${paso.explicacion || ''}${formulas}`;
};

function validarEnunciado(cuerpo) {
    const texto = limpiar(cuerpo?.texto);
    if (!texto) return { error: 'Escribe el enunciado o tu duda' };
    if (texto.length > MAXIMO_TEXTO) return { error: `El texto no puede pasar de ${MAXIMO_TEXTO} caracteres` };
    return { texto };
}

function validarConsulta(cuerpo, solucion) {
    const pregunta = limpiar(cuerpo?.pregunta);
    if (!pregunta) return { error: 'Escribe tu duda' };
    if (pregunta.length > MAXIMO_TEXTO) return { error: `La duda no puede pasar de ${MAXIMO_TEXTO} caracteres` };
    const total = Array.isArray(solucion?.pasos) ? solucion.pasos.length : 0;
    const paso = Number.isInteger(cuerpo.paso) && cuerpo.paso >= 0 && cuerpo.paso < total ? cuerpo.paso : null;
    return { pregunta, paso };
}

function armarConsulta({ solucion, paso, historial, pregunta }) {
    const pasos = Array.isArray(solucion.pasos) ? solucion.pasos : [];
    const alternativas = (solucion.alternativas || []).map((a) => `${a.letra}) ${a.texto}`).join('   ');
    const actual = paso !== null && pasos[paso]
        ? `El estudiante está mirando el paso ${paso + 1} ("${pasos[paso].titulo}").`
        : 'El estudiante no eligió un paso.';
    const conversacion = historial
        .slice(-MAXIMO_HISTORIAL)
        .map((mensaje) => `${mensaje.rol === 'ia' ? 'Profesor' : 'Estudiante'}: ${mensaje.texto}`)
        .join('\n');

    return `Eres el profesor de un laboratorio preuniversitario. Ya resolviste esta pregunta paso a paso y ahora un estudiante te hace una consulta.

PREGUNTA
${solucion.enunciado || '(sin enunciado)'}
${alternativas ? `Alternativas: ${alternativas}` : ''}
Respuesta correcta: ${solucion.respuesta || '(sin respuesta)'}

TU SOLUCIÓN
${pasos.map(describirPaso).join('\n') || '(sin pasos)'}

${actual}
${conversacion ? `\nCONVERSACIÓN HASTA AHORA\n${conversacion}\n` : ''}
DUDA DEL ESTUDIANTE
${pregunta}

CÓMO RESPONDER
- En español, como un profesor paciente que le habla a un estudiante de 16 a 18 años.
- Corto: máximo 120 palabras. Si la duda es sobre el paso que está mirando, explica ese paso con otras palabras o con un ejemplo sencillo.
- Escribe las fórmulas entre signos de dólar, por ejemplo $T = mg$. No uses markdown (ni **, ni #, ni listas con viñetas); separa ideas con saltos de línea.
- No cambies los datos ni la respuesta. Si el estudiante encuentra un error real en la solución, reconócelo y corrígelo.
- Si la duda no tiene que ver con esta pregunta, dilo en una línea y vuelve al tema.`;
}

module.exports = { armarConsulta, validarConsulta, validarEnunciado };
