// Composición del hogar (card 4 del formulario) para los exports.
//
// El formulario y el modelo guardan los conteos como `hermanos`, `hermanas`,
// `otrosAdultos`, `otrosMenores`, `menores`, `abuelos` y `abuelas`, y las
// aclaraciones como `otrosAdultosAclarar` / `otrosMenoresAclarar`. Los
// generadores de Excel/PDF/SQL leían nombres viejos (`cantHermanas`,
// `cantOtrosAdultos`, `abueloM`, `aclaraciones`...) que el modelo ya no declara,
// así que esas columnas salían vacías. Este helper es el único lugar que
// resuelve ese nombre; si el dato solo existe con el nombre viejo (registros
// importados antes), se usa como respaldo.

const tieneValor = (v) => v !== undefined && v !== null && v !== '';

function aObjeto(inscripto) {
  if (!inscripto) return {};
  return typeof inscripto.toObject === 'function' ? inscripto.toObject() : inscripto;
}

// Primer valor presente entre los nombres dados. Un array (el viejo `hermanos`
// era una lista de subdocumentos) se cuenta; uno vacío se ignora.
function primero(o, nombres) {
  for (const nombre of nombres) {
    const v = o[nombre];
    if (Array.isArray(v)) {
      if (v.length > 0) return String(v.length);
      continue;
    }
    if (tieneValor(v)) return v;
  }
  return '';
}

function sumaNumerica(...valores) {
  const nums = valores.map((v) => parseInt(v, 10)).filter((n) => !Number.isNaN(n));
  return nums.length > 0 ? String(nums.reduce((a, b) => a + b, 0)) : '';
}

function leerHogar(inscripto) {
  const o = aObjeto(inscripto);

  const aclaraciones = [
    o.aclaraciones,
    tieneValor(o.otrosAdultosAclarar) ? `Otros adultos: ${o.otrosAdultosAclarar}` : '',
    tieneValor(o.otrosMenoresAclarar) ? `Otros menores: ${o.otrosMenoresAclarar}` : ''
  ].filter(tieneValor).join(' | ');

  return {
    // El formulario ya no distingue materno/paterno: guarda un total por sexo.
    // Si solo hay datos viejos, se suman los dos lados.
    abuelos: tieneValor(o.abuelos) ? o.abuelos : sumaNumerica(o.abueloM, o.abueloP),
    abuelas: tieneValor(o.abuelas) ? o.abuelas : sumaNumerica(o.abuelaM, o.abuelaP),
    hermanos: primero(o, ['hermanos', 'cantHermanos']),
    hermanas: primero(o, ['hermanas', 'cantHermanas']),
    otrosAdultos: primero(o, ['otrosAdultos', 'cantOtrosAdultos']),
    otrosMenores: primero(o, ['otrosMenores', 'cantOtrosMenores']),
    menores: primero(o, ['menores', 'cantMenores']),
    aclaraciones
  };
}

module.exports = { leerHogar };
