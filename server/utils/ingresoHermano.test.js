const test = require('node:test');
const assert = require('node:assert/strict');
const { etiquetaDeIngreso, ingresoDesdeEtiqueta, contarPorIngreso } = require('./ingresoHermano');

test('traduce entre código y texto legible, en los dos sentidos', () => {
  assert.equal(etiquetaDeIngreso('sorteo'), 'Por sorteo');
  assert.equal(etiquetaDeIngreso('directo'), 'Directamente');
  assert.equal(ingresoDesdeEtiqueta('Por sorteo'), 'sorteo');
  assert.equal(ingresoDesdeEtiqueta('Directamente'), 'directo');
});

test('un valor desconocido o vacío da vacío, no "undefined"', () => {
  assert.equal(etiquetaDeIngreso(undefined), '');
  assert.equal(etiquetaDeIngreso(''), '');
  assert.equal(etiquetaDeIngreso('toString'), '');
  assert.equal(ingresoDesdeEtiqueta(undefined), '');
  assert.equal(ingresoDesdeEtiqueta('otra cosa'), '');
});

test('cuenta por forma de ingreso y separa los que no tienen el dato', () => {
  const hermanos = [
    { nombre: 'A', ingreso: 'sorteo' },
    { nombre: 'B', ingreso: 'sorteo' },
    { nombre: 'C', ingreso: 'directo' },
    { nombre: 'D', ingreso: '' },
    { nombre: 'E' },
    { nombre: 'F', ingreso: 'toString' },
  ];
  assert.deepEqual(contarPorIngreso(hermanos), { sorteo: 2, directo: 1, sinDato: 3 });
  assert.deepEqual(contarPorIngreso([]), { sorteo: 0, directo: 0, sinDato: 0 });
});
