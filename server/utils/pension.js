// La pensión se guardaba en `planEquidad` (nombre heredado del Plan Equidad). Ahora
// se guarda en `pension`, pero las inscripciones de 2026 y anteriores solo tienen
// `planEquidad`, así que se lee `pension` y, si no existe, se cae a `planEquidad`.
function tienePension(inscripto) {
  if (!inscripto) return false;
  const valor = inscripto.pension !== undefined && inscripto.pension !== null
    ? inscripto.pension
    : inscripto.planEquidad;
  return valor === true || valor === 'true';
}

module.exports = { tienePension };
