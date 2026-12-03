const test = require('node:test');
const assert = require('node:assert/strict');
const { leerHermanosCentro, apilar } = require('./hermanosCentro');

test('lee todos los hermanos del array, no solo el primero', () => {
  const { tiene, hermanos } = leerHermanosCentro({
    tieneHermanosPrimaria: true,
    hermanosPrimaria: [
      { nombre: 'Felipe Hernández', nivel: '6', grupo: 'A', ingreso: 'sorteo' },
      { nombre: 'Ana Hernández', nivel: '3', grupo: 'B', ingreso: 'directo' }
    ]
  });
  assert.equal(tiene, 'Sí');
  assert.equal(hermanos.length, 2);
  assert.equal(apilar(hermanos, 'nombre'), 'Felipe Hernández\nAna Hernández');
  assert.equal(apilar(hermanos, 'nivel'), '6\n3');
  assert.equal(apilar(hermanos, 'grupo'), 'A\nB');
  assert.equal(apilar(hermanos, 'ingreso'), 'Por sorteo\nDirectamente');
});

test('mantiene la posición cuando a un hermano le falta un dato', () => {
  const { hermanos } = leerHermanosCentro({
    tieneHermanosPrimaria: true,
    hermanosPrimaria: [
      { nombre: 'A', grupo: 'X' },
      { nombre: 'B', grupo: '' },
      { nombre: 'C', grupo: 'Z' }
    ]
  });
  assert.equal(apilar(hermanos, 'grupo'), 'X\n\nZ');
});

test('una columna sin ningún dato queda vacía', () => {
  const { hermanos } = leerHermanosCentro({ hermanosPrimaria: [{ nombre: 'A' }, { nombre: 'B' }] });
  assert.equal(apilar(hermanos, 'apellido'), '');
});

test('sin hermanos devuelve No y celdas vacías', () => {
  const r = leerHermanosCentro({ tieneHermanosPrimaria: false, hermanosPrimaria: [] });
  assert.equal(r.tiene, 'No');
  assert.equal(apilar(r.hermanos, 'nombre'), '');
});

test('registros viejos: usa los campos sueltos del único hermano', () => {
  const r = leerHermanosCentro({
    hermanoCentroPrimaria: 'Sí',
    hermanoCentroPrimariaNombre: 'Felipe',
    hermanoCentroPrimariaNivel: '6',
    hermanoCentroPrimariaGrupo: 'A',
    hermanoCentroPrimariaIngreso: 'Por sorteo'
  });
  assert.equal(r.tiene, 'Sí');
  assert.equal(r.hermanos.length, 1);
  assert.equal(apilar(r.hermanos, 'ingreso'), 'Por sorteo');
});

test('el array gana sobre los campos sueltos', () => {
  const r = leerHermanosCentro({
    hermanoCentroPrimariaNombre: 'Viejo',
    hermanosPrimaria: [{ nombre: 'Nuevo 1' }, { nombre: 'Nuevo 2' }]
  });
  assert.equal(apilar(r.hermanos, 'nombre'), 'Nuevo 1\nNuevo 2');
});

test('acepta documentos de Mongoose (toObject)', () => {
  const doc = { toObject: () => ({ tieneHermanosPrimaria: true, hermanosPrimaria: [{ nombre: 'A' }] }) };
  assert.equal(leerHermanosCentro(doc).hermanos.length, 1);
});
