import { clasificarUbicacion, zonaToleranciaDesde, ESCUELA, LIMITES_ZONA } from './zonaCentro';

// Coordenadas devueltas por el servicio de direcciones (IDEuy) y su polígono,
// verificado con un cálculo independiente sobre el KML original.
describe('clasificarUbicacion', () => {
  const casos = [
    ['la escuela', ESCUELA.lat, ESCUELA.lng, 'zona', 'ZONA'],
    ['Av. Gral Flores 4501', -34.84712, -56.15635, 'zona', 'ZONA'],
    ['Av. de las Instrucciones 1200', -34.84095, -56.1968, 'tolerancia', 'TOLERANCIA SUR'],
    ['Instrucciones esq. Aparicio Saravia', -34.83368, -56.18976, 'tolerancia', 'TOLERANCIA SUROESTE'],
    ['Av. José Belloni 4000', -34.83081, -56.14057, 'tolerancia', 'TOLERANCIA NORESTE'],
    ['Camino Casavalle 4304', -34.82811, -56.19379, 'fuera', null],
    ['18 de Julio esq. Ejido (Centro)', -34.90582, -56.18684, 'fuera', null]
  ];

  test.each(casos)('%s', (_nombre, lat, lng, tipo, nombre) => {
    expect(clasificarUbicacion(lat, lng)).toEqual({ tipo, nombre });
  });

  test('coordenadas inválidas no se clasifican', () => {
    expect(clasificarUbicacion(NaN, -56.1)).toBeNull();
    expect(clasificarUbicacion(undefined, undefined)).toBeNull();
  });

  test('la zona tiene prioridad donde se solapa con una tolerancia', () => {
    // Punto dentro de ZONA y de TOLERANCIA SUR a la vez (franja de solape)
    expect(clasificarUbicacion(-34.847, -56.1779)).toEqual({ tipo: 'zona', nombre: 'ZONA' });
  });
});

describe('zonaToleranciaDesde', () => {
  test('mapea al valor del select del formulario', () => {
    expect(zonaToleranciaDesde({ tipo: 'zona' })).toBe('No');
    expect(zonaToleranciaDesde({ tipo: 'tolerancia' })).toBe('Sí');
    expect(zonaToleranciaDesde({ tipo: 'fuera' })).toBe('');
    expect(zonaToleranciaDesde(null)).toBe('');
  });
});

test('los límites encuadran la escuela', () => {
  const [[sur, oeste], [norte, este]] = LIMITES_ZONA;
  expect(ESCUELA.lat).toBeGreaterThan(sur);
  expect(ESCUELA.lat).toBeLessThan(norte);
  expect(ESCUELA.lng).toBeGreaterThan(oeste);
  expect(ESCUELA.lng).toBeLessThan(este);
});
