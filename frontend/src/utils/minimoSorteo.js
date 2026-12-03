// Mínimo de participantes para poder hacer el sorteo: 112, idealmente 56
// varones y 56 niñas (más o menos).
export const MINIMO_SORTEO = 112;
export const MINIMO_SORTEO_POR_GENERO = MINIMO_SORTEO / 2;

// Cuenta los participantes del sorteo con el mismo criterio que el backend
// (routes/sorteo.js, POST /start): solo inscripciones finalizadas y no
// marcadas "fuera de sorteo". Cada inscripción aporta al inscripto y a cada
// hermano que se inscribe junto (con nombre cargado), y se cuenta por sexo
// ('M' / 'F'). Un sexo vacío suma al total pero a ningún género.
export const contarParticipantesSorteo = (inscriptos = []) => {
  const conteo = { total: 0, varones: 0, ninas: 0 };

  const sumar = (sexo) => {
    conteo.total += 1;
    if (sexo === 'M') conteo.varones += 1;
    if (sexo === 'F') conteo.ninas += 1;
  };

  inscriptos
    .filter((i) => i.estado === 'finalizado' && i.fueraDeSorteo !== true)
    .forEach((inscripto) => {
      sumar(inscripto.sexo);
      (inscripto.hermanosInscriben || [])
        .filter((h) => h.nombre && h.nombre.trim() !== '')
        .forEach((hermano) => sumar(hermano.sexo));
    });

  return conteo;
};
