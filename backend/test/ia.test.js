const { test } = require('node:test');
const assert = require('node:assert/strict');
const { normalizarResultado, validarImagen } = require('../ia/gemini');

test('normaliza una respuesta bien formada y descarta los pasos sin título', () => {
    const resultado = normalizarResultado({
        enunciado: ' Halla T ',
        alternativas: [{ letra: 'a', texto: '40 N' }, { letra: 'B' }, 'basura'],
        respuesta: 'A',
        pasos: [
            { titulo: 'Datos', explicacion: 'Piden T', formulas: ['T = ?', 3], resaltar: ['cuerda'], simular: 'si' },
            { explicacion: 'sin título' },
            { titulo: 'Fin', formulas: ['T = 40'], respuesta: true, simular: true }
        ],
        escena: { piezas: [{ tipo: 'bloque', x: 0, y: 0 }, null], escala: -3, unidad: 'lb' }
    });
    assert.equal(resultado.enunciado, 'Halla T');
    assert.deepEqual(resultado.alternativas, [{ letra: 'A', texto: '40 N' }]);
    assert.equal(resultado.pasos.length, 2);
    assert.deepEqual(resultado.pasos[0].formulas, ['T = ?']);
    assert.equal(resultado.pasos[0].simular, false);
    assert.equal(resultado.pasos[1].respuesta, true);
    assert.deepEqual(resultado.escena, { unidad: 'N', piezas: [{ tipo: 'bloque', x: 0, y: 0 }], escala: 20, unidadLargo: 'u', objetos: [] });
});

test('una respuesta mal formada queda vacía pero con la forma correcta', () => {
    [null, 'texto', [], { pasos: 'no' }].forEach((malo) => {
        assert.deepEqual(normalizarResultado(malo), { enunciado: '', alternativas: [], respuesta: '', pasos: [], escena: null });
    });
});

test('sin piezas ni objetos no hay escena', () => {
    assert.equal(normalizarResultado({ escena: { piezas: [], objetos: [] } }).escena, null);
    assert.equal(normalizarResultado({ escena: { objetos: [{ id: 'A', tipo: 'punto', x: 0, y: 0 }] } }).escena.objetos.length, 1);
});

test('solo acepta imágenes PNG, JPG o WEBP de hasta 4 MB', () => {
    assert.match(validarImagen('image/gif', Buffer.from('x')), /PNG/);
    assert.match(validarImagen('image/png', Buffer.alloc(0)), /ninguna/);
    assert.match(validarImagen('image/jpeg', Buffer.alloc(4 * 1024 * 1024 + 1)), /4 MB/);
    assert.equal(validarImagen('image/webp', Buffer.from('imagen')), null);
});

const { armarConsulta, validarConsulta, validarEnunciado } = require('../ia/tutor');

const SOLUCION = {
    enunciado: 'Halla la tensión T',
    alternativas: [{ letra: 'A', texto: '40 N' }],
    respuesta: 'A',
    pasos: [
        { titulo: 'Datos', explicacion: 'Piden T', formulas: ['m = 4'] },
        { titulo: 'Equilibrio', explicacion: 'Suma de fuerzas', formulas: ['T = mg', 'T = 40'] }
    ]
};

test('la consulta al tutor incluye la solución, el paso que mira el estudiante y su duda', () => {
    const consulta = armarConsulta({ solucion: SOLUCION, paso: 1, historial: [], pregunta: '¿Por qué T = mg?' });
    assert.match(consulta, /Halla la tensión T/);
    assert.match(consulta, /Paso 2: Equilibrio/);
    assert.match(consulta, /T = mg ; T = 40/);
    assert.match(consulta, /está mirando el paso 2 \("Equilibrio"\)/);
    assert.match(consulta, /¿Por qué T = mg\?/);
});

test('la consulta solo lleva los últimos mensajes de la conversación', () => {
    const historial = Array.from({ length: 14 }, (_, i) => ({ rol: i % 2 ? 'ia' : 'usuario', texto: `mensaje ${i}` }));
    const consulta = armarConsulta({ solucion: SOLUCION, paso: null, historial, pregunta: 'otra duda' });
    assert.doesNotMatch(consulta, /mensaje 3\b/);
    assert.match(consulta, /Estudiante: mensaje 4/);
    assert.match(consulta, /Profesor: mensaje 13/);
    assert.match(consulta, /no eligió un paso/);
});

test('valida la duda y el paso antes de preguntarle a la IA', () => {
    assert.deepEqual(validarConsulta({ pregunta: '  ¿y esto?  ', paso: 1 }, SOLUCION), { pregunta: '¿y esto?', paso: 1 });
    assert.deepEqual(validarConsulta({ pregunta: 'hola', paso: 7 }, SOLUCION), { pregunta: 'hola', paso: null });
    assert.deepEqual(validarConsulta({ pregunta: 'hola', paso: '1' }, SOLUCION), { pregunta: 'hola', paso: null });
    assert.equal(validarConsulta({ pregunta: '   ' }, SOLUCION).error, 'Escribe tu duda');
    assert.equal(validarConsulta({ pregunta: 'x'.repeat(1001) }, SOLUCION).error, 'La duda no puede pasar de 1000 caracteres');
    assert.equal(validarConsulta(null, SOLUCION).error, 'Escribe tu duda');
});

test('valida el enunciado escrito antes de resolverlo', () => {
    assert.deepEqual(validarEnunciado({ texto: '  Un bloque de 2 kg cae.\0  ' }), { texto: 'Un bloque de 2 kg cae.' });
    assert.equal(validarEnunciado({ texto: '   ' }).error, 'Escribe el enunciado o tu duda');
    assert.equal(validarEnunciado({ texto: 'x'.repeat(1001) }).error, 'El texto no puede pasar de 1000 caracteres');
    assert.equal(validarEnunciado(undefined).error, 'Escribe el enunciado o tu duda');
});
