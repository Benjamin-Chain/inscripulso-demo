// Copia de server/utils/ingresoHermano.js (ES module) para la demo en el navegador.
// Cómo entró al centro cada hermano declarado en la Card 10: el formulario
// guarda el código y los exports leen el texto legible.
const INGRESO_HERMANO_ETIQUETAS = { sorteo: 'Por sorteo', directo: 'Directamente' };

const esCodigoValido = (codigo) => Object.hasOwn(INGRESO_HERMANO_ETIQUETAS, codigo);

const etiquetaDeIngreso = (codigo) => (esCodigoValido(codigo) ? INGRESO_HERMANO_ETIQUETAS[codigo] : '');

const ingresoDesdeEtiqueta = (etiqueta) =>
  Object.keys(INGRESO_HERMANO_ETIQUETAS).find((k) => INGRESO_HERMANO_ETIQUETAS[k] === etiqueta) || '';

// Cuenta hermanos por forma de ingreso. Los que no tienen el dato (inscripciones
// anteriores a que existiera el campo) van aparte para que los totales cierren.
function contarPorIngreso(hermanos) {
  const total = { sorteo: 0, directo: 0, sinDato: 0 };
  for (const h of hermanos) {
    if (h && esCodigoValido(h.ingreso)) total[h.ingreso] += 1;
    else total.sinDato += 1;
  }
  return total;
}

export { INGRESO_HERMANO_ETIQUETAS, etiquetaDeIngreso, ingresoDesdeEtiqueta, contarPorIngreso };
