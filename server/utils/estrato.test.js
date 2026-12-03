const test = require('node:test');
const assert = require('node:assert/strict');
const {
  limiteDeIngresos, estaEnZonaTolerancia, calcularEstratoYCondicionalidad, textoRazones
} = require('./estrato');

const LIMITES = { 1: 19706, 2: 35696, 3: 50623, 4: 65550, 5: 80477, 6: 95404 };
const calcular = (datos) => calcularEstratoYCondicionalidad(datos, LIMITES);

test('ingresos por encima del límite: estrato normal y condicional por ingresos', () => {
  const r = calcular({ totalIntegrantesHogar: '4', ingresosAclarar: '82000', zonaTolerancia: 'No' });
  assert.deepEqual(r, { estratoSocioeconomico: 'normal', estadoCondicional: true, razonesCondicional: ['ingresos_superan_limite'] });
});

test('ingresos dentro del límite (o justo en el límite): estrato bajo y no condicional', () => {
  assert.deepEqual(
    calcular({ totalIntegrantesHogar: '4', ingresosAclarar: '32000', zonaTolerancia: 'No' }),
    { estratoSocioeconomico: 'bajo', estadoCondicional: false, razonesCondicional: [] }
  );
  assert.equal(calcular({ totalIntegrantesHogar: '4', ingresosAclarar: '65550' }).estadoCondicional, false);
  assert.equal(calcular({ totalIntegrantesHogar: '4', ingresosAclarar: '65551' }).estadoCondicional, true);
});

test('zona de tolerancia con ingresos bajos: condicional, pero el estrato sigue siendo bajo', () => {
  assert.deepEqual(
    calcular({ totalIntegrantesHogar: '3', ingresosAclarar: '28000', zonaTolerancia: 'Sí' }),
    { estratoSocioeconomico: 'bajo', estadoCondicional: true, razonesCondicional: ['zona_tolerancia'] }
  );
});

test('zona de tolerancia e ingresos altos: las dos razones, en ese orden', () => {
  assert.deepEqual(
    calcular({ totalIntegrantesHogar: '4', ingresosAclarar: '82000', zonaTolerancia: 'Sí' }),
    { estratoSocioeconomico: 'normal', estadoCondicional: true, razonesCondicional: ['ingresos_superan_limite', 'zona_tolerancia'] }
  );
});

test('la Tarjeta Uruguay Social es estrato bajo aunque el monto supere el límite, pero la zona igual cuenta', () => {
  assert.deepEqual(
    calcular({ totalIntegrantesHogar: '2', ingresosAclarar: '90000', tarjetaUruguaySocial: true, zonaTolerancia: 'No' }),
    { estratoSocioeconomico: 'bajo', estadoCondicional: false, razonesCondicional: [] }
  );
  assert.deepEqual(
    calcular({ totalIntegrantesHogar: '2', ingresosAclarar: '90000', tarjetaUruguaySocial: true, zonaTolerancia: 'Sí' }).razonesCondicional,
    ['zona_tolerancia']
  );
});

test('7 o más integrantes no tienen límite: nunca condicional por ingresos', () => {
  assert.equal(calcular({ totalIntegrantesHogar: '7', ingresosAclarar: '130000' }).estratoSocioeconomico, 'bajo');
  assert.equal(calcular({ totalIntegrantesHogar: 'masde7', ingresosAclarar: '130000' }).estadoCondicional, false);
  assert.equal(limiteDeIngresos('masde7', LIMITES), null);
  assert.equal(limiteDeIngresos('', LIMITES), null);
});

test('faltan datos: estrato bajo y no condicional (como un borrador recién creado)', () => {
  assert.deepEqual(calcular({}), { estratoSocioeconomico: 'bajo', estadoCondicional: false, razonesCondicional: [] });
  assert.deepEqual(calcular(undefined), { estratoSocioeconomico: 'bajo', estadoCondicional: false, razonesCondicional: [] });
  assert.equal(calcular({ totalIntegrantesHogar: '3', ingresosAclarar: '' }).estadoCondicional, false);
});

test('un límite que falta en la configuración no hace condicional', () => {
  assert.equal(calcularEstratoYCondicionalidad({ totalIntegrantesHogar: '3', ingresosAclarar: '999999' }, { 1: 100 }).estadoCondicional, false);
  assert.equal(limiteDeIngresos('3', undefined), null);
});

test('la zona de tolerancia acepta Sí con o sin tilde y cualquier caja; No o vacío no cuentan', () => {
  for (const v of ['Sí', 'si', 'SÍ', ' Si ']) assert.equal(estaEnZonaTolerancia(v), true, v);
  for (const v of ['No', 'no', '', undefined, null, 'Tal vez']) assert.equal(estaEnZonaTolerancia(v), false, String(v));
});

test('arma el texto de las razones para Excel y PDF', () => {
  assert.equal(textoRazones(['ingresos_superan_limite', 'zona_tolerancia']), 'Ingresos superan el límite de estrato bajo, Zona de tolerancia');
  assert.equal(textoRazones([]), '');
  assert.equal(textoRazones(undefined), '');
  assert.equal(textoRazones(['otra']), 'otra');
});
