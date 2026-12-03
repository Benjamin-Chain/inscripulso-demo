const test = require('node:test');
const assert = require('node:assert/strict');
const { leerHogar } = require('./hogar');

test('lee los conteos con los nombres que guarda el formulario', () => {
  const h = leerHogar({
    abuelos: '1', abuelas: '2', hermanos: '0', hermanas: '3',
    otrosAdultos: '1', otrosMenores: '2', menores: '4'
  });
  assert.deepEqual(
    { ...h, aclaraciones: undefined },
    { abuelos: '1', abuelas: '2', hermanos: '0', hermanas: '3', otrosAdultos: '1', otrosMenores: '2', menores: '4', aclaraciones: undefined }
  );
});

test('un 0 cargado se conserva y no se confunde con vacío', () => {
  const h = leerHogar({ hermanas: '0', otrosAdultos: 0 });
  assert.equal(h.hermanas, '0');
  assert.equal(h.otrosAdultos, 0);
});

test('si falta el nombre nuevo usa el viejo (registros importados)', () => {
  const h = leerHogar({ cantHermanas: '2', cantOtrosAdultos: '1', cantOtrosMenores: '1', cantMenores: '3' });
  assert.equal(h.hermanas, '2');
  assert.equal(h.otrosAdultos, '1');
  assert.equal(h.otrosMenores, '1');
  assert.equal(h.menores, '3');
});

test('el nombre nuevo gana sobre el viejo', () => {
  assert.equal(leerHogar({ hermanas: '1', cantHermanas: '5' }).hermanas, '1');
});

test('un hermanos viejo en formato array se cuenta; uno vacío se ignora', () => {
  assert.equal(leerHogar({ hermanos: [{ nombre: 'A' }, { nombre: 'B' }] }).hermanos, '2');
  assert.equal(leerHogar({ hermanos: [], cantHermanos: '4' }).hermanos, '4');
});

test('abuelos y abuelas: total del formulario, o suma de los datos viejos', () => {
  assert.equal(leerHogar({ abuelos: '2' }).abuelos, '2');
  assert.equal(leerHogar({ abueloM: '1', abueloP: '1' }).abuelos, '2');
  assert.equal(leerHogar({ abuelaP: '1' }).abuelas, '1');
  assert.equal(leerHogar({}).abuelos, '');
});

test('arma las aclaraciones del hogar a partir de otros adultos y menores', () => {
  assert.equal(
    leerHogar({ otrosAdultosAclarar: 'Tío', otrosMenoresAclarar: 'Primo, 5 años' }).aclaraciones,
    'Otros adultos: Tío | Otros menores: Primo, 5 años'
  );
  assert.equal(leerHogar({ aclaraciones: 'Nota', otrosMenoresAclarar: 'Primo' }).aclaraciones, 'Nota | Otros menores: Primo');
  assert.equal(leerHogar({}).aclaraciones, '');
});

test('acepta un documento de Mongoose (toObject) y un objeto vacío', () => {
  const doc = { toObject: () => ({ hermanas: '2', cantOtrosAdultos: '1' }) };
  const h = leerHogar(doc);
  assert.equal(h.hermanas, '2');
  assert.equal(h.otrosAdultos, '1');
  assert.equal(leerHogar(undefined).hermanas, '');
});
