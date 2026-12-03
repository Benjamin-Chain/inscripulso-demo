// Hermanos en el centro (card 10) para los exports.
//
// El formulario guarda `tieneHermanosPrimaria` y el array `hermanosPrimaria`
// ({ nombre, nivel, grupo, ingreso }). Los campos sueltos hermanoCentroPrimaria*
// solo copian al primer hermano, así que Excel y PDF perdían al resto. Este
// helper lee el array completo y, si no hay (registros importados), arma la
// lista con el único hermano de los campos sueltos.
const { etiquetaDeIngreso, ingresoDesdeEtiqueta } = require('./ingresoHermano');

const tieneValor = (v) => v !== undefined && v !== null && v !== '';

function aObjeto(inscripto) {
  if (!inscripto) return {};
  return typeof inscripto.toObject === 'function' ? inscripto.toObject() : inscripto;
}

function leerHermanosCentro(inscripto) {
  const o = aObjeto(inscripto);

  let hermanos = Array.isArray(o.hermanosPrimaria) ? o.hermanosPrimaria : [];
  if (hermanos.length === 0 && tieneValor(o.hermanoCentroPrimariaNombre)) {
    hermanos = [{
      nombre: o.hermanoCentroPrimariaNombre,
      apellido: o.hermanoCentroPrimariaApellido,
      nivel: o.hermanoCentroPrimariaNivel,
      grupo: o.hermanoCentroPrimariaGrupo,
      ingreso: ingresoDesdeEtiqueta(o.hermanoCentroPrimariaIngreso)
    }];
  }

  const lista = hermanos.filter(Boolean).map((h) => ({
    nombre: tieneValor(h.nombre) ? String(h.nombre) : '',
    apellido: tieneValor(h.apellido) ? String(h.apellido) : '',
    nivel: tieneValor(h.nivel) ? String(h.nivel) : '',
    grupo: tieneValor(h.grupo) ? String(h.grupo) : '',
    ingreso: etiquetaDeIngreso(h.ingreso)
  }));

  let tiene = '';
  if (typeof o.tieneHermanosPrimaria === 'boolean') tiene = o.tieneHermanosPrimaria ? 'Sí' : 'No';
  else if (tieneValor(o.hermanoCentroPrimaria)) tiene = o.hermanoCentroPrimaria;
  else if (lista.length > 0) tiene = 'Sí';

  return { tiene, hermanos: lista };
}

// Una celda por columna con un hermano por línea. Se respeta la posición (una
// línea vacía si a ese hermano le falta el dato) para que la línea N de todas
// las columnas corresponda al mismo hermano.
function apilar(hermanos, campo) {
  if (hermanos.length === 0) return '';
  const lineas = hermanos.map((h) => h[campo]);
  return lineas.every((l) => l === '') ? '' : lineas.join('\n');
}

module.exports = { leerHermanosCentro, apilar };
