import { urlGoogleMaps, coordenadasValidas, tieneUbicacionExacta, quitarEnlacesMapa, conEnlaceMapa, primeraLineaDomicilio } from './googleMaps';

describe('urlGoogleMaps', () => {
  test('con coordenadas usa el punto exacto', () => {
    expect(urlGoogleMaps({ domicilio: 'Gral Flores 4500', domicilioLat: -34.8387, domicilioLng: -56.1683 })).toBe(
      'https://www.google.com/maps/search/?api=1&query=-34.8387,-56.1683'
    );
  });

  test('acepta coordenadas como texto', () => {
    expect(urlGoogleMaps({ domicilioLat: '-34.8387', domicilioLng: '-56.1683' })).toBe(
      'https://www.google.com/maps/search/?api=1&query=-34.8387,-56.1683'
    );
  });

  test('sin coordenadas busca la primera línea del domicilio en Montevideo', () => {
    const url = urlGoogleMaps({ domicilio: 'Instrucciones esq. Aparicio Saravia\nApto 3, portón verde' });
    expect(url).toBe(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Instrucciones esq. Aparicio Saravia, Montevideo, Uruguay')}`
    );
  });

  test('salta líneas vacías al principio', () => {
    expect(urlGoogleMaps({ domicilio: '\n  \n Bonomi 1234 ' })).toContain(encodeURIComponent('Bonomi 1234, Montevideo'));
  });

  test('coordenadas inválidas o en (0, 0) caen al texto', () => {
    const base = { domicilio: 'Bonomi 1234' };
    expect(urlGoogleMaps({ ...base, domicilioLat: 0, domicilioLng: 0 })).toContain('Bonomi');
    expect(urlGoogleMaps({ ...base, domicilioLat: 95, domicilioLng: -56 })).toContain('Bonomi');
    expect(urlGoogleMaps({ ...base, domicilioLat: null, domicilioLng: -56 })).toContain('Bonomi');
    expect(urlGoogleMaps({ ...base, domicilioLat: 'abc', domicilioLng: '' })).toContain('Bonomi');
  });

  test('sin domicilio ni coordenadas no hay enlace', () => {
    expect(urlGoogleMaps({})).toBeNull();
    expect(urlGoogleMaps({ domicilio: '  \n ' })).toBeNull();
    expect(urlGoogleMaps(null)).toBeNull();
  });

  test('escapa caracteres que romperían la URL', () => {
    const url = urlGoogleMaps({ domicilio: 'Pasaje A & B #12' });
    expect(url).not.toMatch(/&B|#12/);
  });
});

describe('coordenadas', () => {
  test('validación', () => {
    expect(coordenadasValidas(-34.8, -56.1)).toBe(true);
    expect(coordenadasValidas(undefined, -56.1)).toBe(false);
    expect(tieneUbicacionExacta({ domicilioLat: -34.8, domicilioLng: -56.1 })).toBe(true);
    expect(tieneUbicacionExacta({ domicilio: 'x' })).toBe(false);
  });
});

describe('enlaces en el domicilio', () => {
  const URL_NUEVA = 'https://www.google.com/maps/search/?api=1&query=-34.8,-56.1';

  test('quitarEnlacesMapa borra el enlace y conserva la descripción', () => {
    expect(quitarEnlacesMapa('Gral Flores 4500, apto 3 https://maps.app.goo.gl/AbC123 portón verde')).toBe(
      'Gral Flores 4500, apto 3 portón verde'
    );
    expect(quitarEnlacesMapa('Bonomi 1234\nLink: https://goo.gl/maps/abc\nPortón negro')).toBe('Bonomi 1234\nPortón negro');
    expect(quitarEnlacesMapa('Bonomi 1234 maps.app.goo.gl/xyz')).toBe('Bonomi 1234');
  });

  test('sin enlaces devuelve el texto idéntico (no come espacios al escribir)', () => {
    expect(quitarEnlacesMapa('Gral Flores 4500 ')).toBe('Gral Flores 4500 ');
    expect(quitarEnlacesMapa('Bonomi\n')).toBe('Bonomi\n');
  });

  test('no toca enlaces que no son de mapas', () => {
    expect(quitarEnlacesMapa('Bonomi 1234 https://ejemplo.com/x')).toBe('Bonomi 1234 https://ejemplo.com/x');
  });

  test('conEnlaceMapa pone el enlace debajo de la dirección y deja el resto', () => {
    expect(conEnlaceMapa('Bonomi 1234\nApto 3, portón verde', URL_NUEVA)).toBe(`Bonomi 1234\n${URL_NUEVA}\nApto 3, portón verde`);
  });

  test('conEnlaceMapa reemplaza el enlace existente sin duplicarlo', () => {
    const viejo = 'Bonomi 1234\nhttps://maps.app.goo.gl/viejo\nApto 3';
    expect(conEnlaceMapa(viejo, URL_NUEVA)).toBe(`Bonomi 1234\n${URL_NUEVA}\nApto 3`);
    expect(conEnlaceMapa(conEnlaceMapa(viejo, URL_NUEVA), URL_NUEVA)).toBe(`Bonomi 1234\n${URL_NUEVA}\nApto 3`);
  });

  test('conEnlaceMapa sin dirección deja solo el enlace, y con url null lo quita', () => {
    expect(conEnlaceMapa('', URL_NUEVA)).toBe(URL_NUEVA);
    expect(conEnlaceMapa(`Bonomi 1234\n${URL_NUEVA}`, null)).toBe('Bonomi 1234');
  });

  test('la dirección es la primera línea que no es un enlace', () => {
    expect(primeraLineaDomicilio(`${URL_NUEVA}\nBonomi 1234`)).toBe('Bonomi 1234');
    expect(urlGoogleMaps({ domicilio: `${URL_NUEVA}\nBonomi 1234` })).toContain(encodeURIComponent('Bonomi 1234, Montevideo'));
  });
});
