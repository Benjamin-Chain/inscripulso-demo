const test = require('node:test');
const assert = require('node:assert/strict');
const { validarIngresosHogar } = require('./ingresos');

test('acepta montos formados solo por dígitos', () => {
  for (const valor of ['35000', '0', ' 35000 ', 35000]) {
    assert.equal(validarIngresosHogar(valor).isValid, true, String(valor));
  }
});

test('un valor vacío es válido (la obligatoriedad se valida aparte)', () => {
  for (const valor of ['', '   ', null, undefined]) {
    assert.equal(validarIngresosHogar(valor).isValid, true, String(valor));
  }
});

test('rechaza puntos, comas y otros símbolos', () => {
  for (const valor of ['35.000', '1.250.000', '35000.', '.5', '35,000', '$35000', '35 000', '35000 pesos']) {
    const r = validarIngresosHogar(valor);
    assert.equal(r.isValid, false, valor);
    assert.ok(r.message);
  }
});
