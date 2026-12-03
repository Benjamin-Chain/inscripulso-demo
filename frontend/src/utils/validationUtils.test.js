import { validateFechaNacimiento, getRangoAnioNacimiento, validateAnioVehiculo, validateAniosVehiculos, validateIngresosHogar, validateSection } from './validationUtils';

const edadConfig = { edadMinima: 4, edadMaxima: 8 };
const now = new Date(2026, 9, 8);

describe('getRangoAnioNacimiento', () => {
  test('edadMaxima fija el año más viejo y edadMinima el más joven', () => {
    expect(getRangoAnioNacimiento(edadConfig, now)).toEqual({ desde: 2018, hasta: 2022 });
  });
});

describe('validateFechaNacimiento', () => {
  const validar = (fecha, opciones) => validateFechaNacimiento(fecha, edadConfig, { now, ...opciones });

  test.each(['2018-01-01', '2020-06-15', '2022-12-31'])('%s está dentro del rango', (fecha) => {
    expect(validar(fecha)).toEqual({ isValid: true, message: '' });
  });

  test.each(['1989-02-25', '2017-12-31', '2023-01-01', '2026-10-08'])('%s está fuera del rango', (fecha) => {
    const resultado = validar(fecha);
    expect(resultado.isValid).toBe(false);
    expect(resultado.message).toBe('El año de nacimiento debe estar entre 2018 y 2022');
  });

  test('una fecha inválida no pasa', () => {
    expect(validar('no-es-una-fecha').isValid).toBe(false);
  });

  test('vacío es válido: que sea obligatoria lo resuelve validateSection', () => {
    expect(validar('').isValid).toBe(true);
    expect(validar(undefined).isValid).toBe(true);
  });

  test('una inscripción condicional autorizada se salta el rango', () => {
    expect(validar('1989-02-25', { autorizado: true }).isValid).toBe(true);
  });

  test('respeta el rango configurado desde el panel de Admin', () => {
    const resultado = validateFechaNacimiento('2018-05-05', { edadMinima: 4, edadMaxima: 7 }, { now });
    expect(resultado.isValid).toBe(false);
    expect(resultado.message).toBe('El año de nacimiento debe estar entre 2019 y 2022');
  });
});

describe('validateAnioVehiculo', () => {
  test('acepta el año actual y anteriores', () => {
    expect(validateAnioVehiculo('2026', 'Año', now).isValid).toBe(true);
    expect(validateAnioVehiculo('2012', 'Año', now).isValid).toBe(true);
  });

  test('rechaza un año posterior al actual', () => {
    const resultado = validateAnioVehiculo('2027', 'Año de la moto', now);
    expect(resultado.isValid).toBe(false);
    expect(resultado.message).toBe('Año de la moto: el año no puede ser posterior a 2026');
  });

  test('un valor vacío es válido (lo exige validateSection)', () => {
    expect(validateAnioVehiculo('', 'Año', now).isValid).toBe(true);
    expect(validateAnioVehiculo(undefined, 'Año', now).isValid).toBe(true);
  });
});

describe('validateAniosVehiculos', () => {
  test('solo valida los vehículos declarados', () => {
    expect(validateAniosVehiculos({ vehiculo: 'moto', anioAuto: '2030', anioMoto: '2012' }, now)).toEqual([]);
    expect(validateAniosVehiculos({ vehiculo: 'autoymoto', anioAuto: '2030', anioMoto: '2031' }, now)).toHaveLength(2);
    expect(validateAniosVehiculos({ vehiculo: 'ninguno', anioAuto: '2030' }, now)).toEqual([]);
  });
});

describe('validateIngresosHogar', () => {
  test.each(['35000', '0', ' 35000 ', ''])('"%s" es válido', (valor) => {
    expect(validateIngresosHogar(valor).isValid).toBe(true);
  });

  test.each(['35.000', '1.250.000', '35000.', '35,000', '$35000', '35 000'])('"%s" es inválido', (valor) => {
    expect(validateIngresosHogar(valor).isValid).toBe(false);
  });

  test('la sección de ingresos informa el error', () => {
    const r = validateSection('card5', { ingresosAclarar: '35.000' });
    expect(r.isValid).toBe(false);
    expect(r.missingFields.join(' ')).toMatch(/sin puntos/);
  });
});
