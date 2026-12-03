const mongoose = require('mongoose');
const Inscripto = require('../models/Inscripto');

/**
 * A partir de la migración de octubre 2026, las inscripciones ya NO viven
 * todas en una única colección "inscriptos". Cada año de inscripción tiene
 * su propia colección: inscriptos_2026, inscriptos_2027, inscriptos_2028...
 *
 * Esto separa completamente los datos entre años (más simple de razonar,
 * exportar y archivar) a costa de tener que elegir explícitamente "para qué
 * año" es cada operación. Esta función es el único lugar que sabe cómo
 * traducir un año a su modelo de Mongoose correspondiente.
 *
 * numeroInscripcion NO lleva el año adelante: como cada año tiene su propia
 * colección, el contador (ver models/Counter.js, key `numeroInscripcion_<anio>`)
 * arranca naturalmente en 1 cada año. El listado del admin sigue mostrando
 * solo el número, sin prefijo.
 *
 * Se cachean los modelos ya compilados: Mongoose no permite compilar dos
 * veces un modelo con el mismo nombre, y no tiene sentido recompilarlo en
 * cada request.
 */
const modelCache = new Map();

function getInscriptoModel(anio) {
  const year = Number(anio);

  if (!Number.isInteger(year) || year < 2000 || year > 2999) {
    throw new Error(`Año de inscripción inválido: ${anio}`);
  }

  const modelName = `Inscripto_${year}`;

  if (modelCache.has(modelName)) {
    return modelCache.get(modelName);
  }

  // Si el modelo ya fue compilado por mongoose (ej. recarga en desarrollo),
  // se reutiliza en vez de intentar volver a registrarlo (eso tira error).
  if (mongoose.models[modelName]) {
    const existing = mongoose.models[modelName];
    modelCache.set(modelName, existing);
    return existing;
  }

  const collectionName = `inscriptos_${year}`;
  const model = mongoose.model(modelName, Inscripto.schema, collectionName);
  modelCache.set(modelName, model);
  return model;
}

/**
 * Nombre de la key de Counter a usar para el numeroInscripcion de un año
 * dado. Mantiene el contador de cada año totalmente independiente.
 */
function getCounterName(anio) {
  return `numeroInscripcion_${anio}`;
}

module.exports = { getInscriptoModel, getCounterName };
// SYNC_TEST_MARKER_12345
