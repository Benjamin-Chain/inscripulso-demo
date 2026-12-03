// Copia de server/utils/ingresos.js (ES module) para la demo en el navegador.
// Los ingresos mensuales del hogar (`ingresosAclarar`) se guardan como string y
// deben ser solo dígitos: "35000". Un "35.000" (punto como separador de miles)
// no es un número válido para el cálculo del estrato, porque parseFloat lo lee
// como 35 y la inscripción quedaría clasificada como estrato bajo por error.
// Un valor vacío es válido acá: que sea obligatorio lo resuelve el formulario.
const MENSAJE_INGRESOS = 'Ingresos mensuales del hogar: ingresá solo números, sin puntos, comas ni otros símbolos (ej: 35000)';

function validarIngresosHogar(valor) {
  const texto = String(valor ?? '').trim();
  if (texto === '' || /^\d+$/.test(texto)) return { isValid: true, message: '' };
  return { isValid: false, message: MENSAJE_INGRESOS };
}

export { validarIngresosHogar, MENSAJE_INGRESOS };
