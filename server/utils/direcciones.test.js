const test = require('node:test');
const assert = require('node:assert/strict');
const { expandirAbreviaturas, incluyePortal, claveDireccion, partirEsquina, partirEntre, recortes, distanciaMetros, limpiar, variantes, quitarPortal, filtrarPorNombre } = require('./direcciones');

const calles = (...nombres) => nombres.map((nomVia) => ({ nomVia }));
const nombres = (resultado) => resultado.map((c) => c.nomVia);
const filtrar = (texto, ...candidatos) => nombres(filtrarPorNombre(calles(...candidatos), texto, (c) => c.nomVia));

test('acepta la ortografía "septiembre" para la calle oficial "Setiembre"', () => {
  assert.deepEqual(
    filtrar('21 de septiembre', '20 DE SETIEMBRE', '21 DE SETIEMBRE', '9 DE SETIEMBRE'),
    ['21 DE SETIEMBRE']
  );
});

test('tolera una letra de diferencia en palabras largas', () => {
  assert.deepEqual(filtrar('Aparicio Sarabia', 'BULEVAR APARICIO SARAVIA', 'GENERAL TIMOTEO APARICIO'), ['BULEVAR APARICIO SARAVIA']);
});

test('prefiere la coincidencia exacta a la aproximada', () => {
  assert.deepEqual(filtrar('Millan', 'AVENIDA MILLAN', 'MILAN'), ['AVENIDA MILLAN']);
});

test('ignora tipo de vía, abreviaturas y acentos', () => {
  assert.deepEqual(filtrar('Gral Flores', 'AVENIDA GENERAL FLORES', 'GENERAL JOSE MARIA PAZ'), ['AVENIDA GENERAL FLORES']);
  assert.deepEqual(filtrar('José Belloni', 'AVENIDA JOSE BELLONI'), ['AVENIDA JOSE BELLONI']);
});

test('no devuelve nada si ningún nombre se parece', () => {
  assert.deepEqual(filtrar('Calle Inexistente Zzz', 'CALLE ESTE', 'CALLE OESTE'), []);
});

test('sin palabras con sentido no filtra ("Calle 5")', () => {
  assert.deepEqual(filtrar('Calle', 'CALLE 5', 'PASAJE B'), ['CALLE 5', 'PASAJE B']);
});

test('quitarPortal saca el número de puerta pero no el de "Calle 5"', () => {
  assert.equal(quitarPortal('21 de setiembre 3000'), '21 de setiembre');
  assert.equal(quitarPortal('18 de Julio 1234'), '18 de Julio');
  assert.equal(quitarPortal('Calle 5'), 'Calle 5');
});

test('limpiar descarta apartamento y referencias', () => {
  assert.equal(limpiar('Instrucciones 1200 apto 3'), 'Instrucciones 1200');
  assert.equal(limpiar('  Gral   Flores  4500 '), 'Gral Flores 4500');
});

test('partirEsquina detecta la esquina con "y", "e", "esq." y "esquina"', () => {
  assert.deepEqual(partirEsquina('21 de septiembre y Luis de la torre'), ['21 de septiembre', 'Luis de la torre']);
  assert.deepEqual(partirEsquina('Instrucciones esq. Aparicio Saravia'), ['Instrucciones', 'Aparicio Saravia']);
  assert.deepEqual(partirEsquina('Instrucciones esquina Aparicio Saravia'), ['Instrucciones', 'Aparicio Saravia']);
  assert.deepEqual(partirEsquina('Instrucciones 1200 y Aparicio Saravia'), ['Instrucciones 1200', 'Aparicio Saravia']);
  assert.deepEqual(partirEsquina('Instrucciones esq. Calle 5'), ['Instrucciones', 'Calle 5']);
});

test('partirEsquina no toma como esquina una calle con "y" y su número de puerta', () => {
  assert.equal(partirEsquina('Batlle y Ordóñez 4567'), null);
  assert.equal(partirEsquina('Bulevar José Batlle y Ordóñez 4567'), null);
  assert.equal(partirEsquina('Calle E 4000'), null);
  assert.equal(partirEsquina('Gral Flores 4500'), null);
});

test('variantes: prueba el texto completo y después lo anterior a la coma', () => {
  assert.deepEqual(variantes('Instrucciones 1200, casa verde'), ['Instrucciones 1200, casa verde', 'Instrucciones 1200']);
  assert.deepEqual(variantes('Instrucciones 1200'), ['Instrucciones 1200']);
  assert.deepEqual(variantes('Instrucciones 1200 apto 3, fondo'), ['Instrucciones 1200']);
});

test('partirEntre separa la calle y las dos calles que la cruzan', () => {
  assert.deepEqual(partirEntre('Lutecia 3837 entre Bérgamo Luis Ponce de León y Tesino'), {
    calle: 'Lutecia 3837',
    lados: [['Bérgamo Luis Ponce de León', 'Tesino']]
  });
});

test('partirEntre acepta "e/", "e" y "&", y no distingue mayúsculas', () => {
  assert.deepEqual(partirEntre('Lutecia 3837 E/ Bergamo e Tesino').lados, [['Bergamo', 'Tesino']]);
  assert.deepEqual(partirEntre('Lutecia ENTRE Bergamo & Tesino').lados, [['Bergamo', 'Tesino']]);
});

test('partirEntre ignora las referencias después de la coma', () => {
  assert.deepEqual(partirEntre('Lutecia 3837 entre Bergamo y Tesino, casa verde').lados, [['Bergamo', 'Tesino']]);
});

test('partirEntre devuelve todas las formas de partir cuando una calle lleva " y " en el nombre', () => {
  assert.deepEqual(partirEntre('Lutecia entre Batlle y Ordóñez y Tesino').lados, [
    ['Batlle', 'Ordóñez y Tesino'],
    ['Batlle y Ordóñez', 'Tesino']
  ]);
});

test('partirEntre es null sin "entre" o sin dos calles', () => {
  assert.equal(partirEntre('Lutecia 3837'), null);
  assert.equal(partirEntre('Instrucciones esq. Aparicio Saravia'), null);
  assert.equal(partirEntre('Lutecia entre Tesino'), null);
});

test('una esquina o un portal con "y" no se confunden con "entre"', () => {
  assert.equal(partirEntre('Batlle y Ordóñez 4567'), null);
});

test('recortes prueba el nombre completo y después comienzos más cortos', () => {
  assert.deepEqual(recortes('Bérgamo Luis Ponce de León'), [
    'Bérgamo Luis Ponce de León',
    'Bérgamo Luis Ponce',
    'Bérgamo Luis',
    'Bérgamo'
  ]);
  assert.deepEqual(recortes('Tesino'), ['Tesino']);
});

test('distanciaMetros', () => {
  const a = { lat: -34.8330, lng: -56.1256 };
  assert.equal(Math.round(distanciaMetros(a, a)), 0);
  // ~0,001° de latitud son ~111 m
  assert.ok(Math.abs(distanciaMetros(a, { lat: -34.8320, lng: -56.1256 }) - 111) < 2);
});

test('incluyePortal encuentra el número en la lista combinada de OpenStreetMap', () => {
  const lista = '3835 A,3839 A,3827 A,3823 B,3811 B';
  assert.equal(incluyePortal(lista, 3835), true);
  assert.equal(incluyePortal(lista, 3811), true);
  assert.equal(incluyePortal(lista, 383), false);
  assert.equal(incluyePortal('1200', 1200), true);
  assert.equal(incluyePortal('1200;1210', 1210), true);
  assert.equal(incluyePortal(undefined, 1200), false);
  assert.equal(incluyePortal('1200', NaN), false);
});

test('claveDireccion iguala la misma dirección escrita con distinta ortografía', () => {
  assert.equal(claveDireccion('Bulevar Aparicio Saravía 3835'), claveDireccion('BULEVAR APARICIO SARAVIA 3835'));
  assert.notEqual(claveDireccion('Bulevar Aparicio Saravía 3835'), claveDireccion('Bulevar Aparicio Saravía 3802'));
});

test('expandirAbreviaturas completa el tipo de vía y los títulos', () => {
  assert.equal(expandirAbreviaturas('Bv. Aparicio Saravía'), 'Bulevar Aparicio Saravía');
  assert.equal(expandirAbreviaturas('Av Gral Flores'), 'Avenida General Flores');
  assert.equal(expandirAbreviaturas('Cno. Maldonado'), 'Camino Maldonado');
  assert.equal(expandirAbreviaturas('Instrucciones'), 'Instrucciones');
  assert.equal(expandirAbreviaturas('Avenida Italia'), 'Avenida Italia');
});
