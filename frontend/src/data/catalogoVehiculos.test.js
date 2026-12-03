import { CATALOGO_AUTOS, CATALOGO_MOTOS, marcasDe, modelosDe, opcionesMarcaModelo, parseMarcaModelo } from './catalogoVehiculos';

describe('catalogoVehiculos', () => {
  test('las marcas y modelos del catálogo no tienen duplicados ni espacios sobrantes', () => {
    [CATALOGO_AUTOS, CATALOGO_MOTOS].forEach((catalogo) => {
      Object.entries(catalogo).forEach(([marca, modelos]) => {
        expect(marca).toBe(marca.trim());
        expect(new Set(modelos).size).toBe(modelos.length);
        modelos.forEach((m) => expect(m).toBe(m.trim()));
      });
    });
  });

  test('modelosDe devuelve los modelos de la marca y [] si no la conoce', () => {
    expect(modelosDe(CATALOGO_AUTOS, 'TOYOTA')).toContain('HILUX');
    expect(modelosDe(CATALOGO_AUTOS, 'Otro')).toEqual([]);
  });

  test('opcionesMarcaModelo distingue el mismo modelo en marcas distintas', () => {
    const opciones = opcionesMarcaModelo(CATALOGO_AUTOS);
    expect(opciones).toContain('CORSA (CHEVROLET)');
    expect(opciones).toContain('CORSA (OPEL)');
    expect(new Set(opciones).size).toBe(opciones.length);
  });

  test('parseMarcaModelo reconoce la combinación sin importar mayúsculas', () => {
    expect(parseMarcaModelo(CATALOGO_AUTOS, 'Gol (volkswagen)')).toEqual({ marca: 'VOLKSWAGEN', modelo: 'GOL' });
    expect(parseMarcaModelo(CATALOGO_MOTOS, 'BIZ 125 (HONDA)')).toEqual({ marca: 'HONDA', modelo: 'BIZ 125' });
  });

  test('parseMarcaModelo devuelve null para texto libre o parcial', () => {
    expect(parseMarcaModelo(CATALOGO_AUTOS, 'Gol')).toBeNull();
    expect(parseMarcaModelo(CATALOGO_AUTOS, 'GOL (FORD)')).toBeNull();
    expect(parseMarcaModelo(CATALOGO_AUTOS, '')).toBeNull();
  });

  test('las marcas de autos incluyen las que ya se ofrecían', () => {
    ['VOLKSWAGEN', 'CHEVROLET', 'MERCEDES BENZ', 'LADA'].forEach((m) => expect(marcasDe(CATALOGO_AUTOS)).toContain(m));
  });
});
