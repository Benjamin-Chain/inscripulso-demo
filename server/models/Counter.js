const mongoose = require('mongoose');

// Colección genérica de contadores atómicos (patrón estándar de Mongoose
// para reemplazar autoincrementos de MySQL/Postgres).
const counterSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true
  },
  seq: {
    type: Number,
    default: 0
  }
});

const Counter = mongoose.model('Counter', counterSchema);

/**
 * Obtiene el próximo valor de una secuencia de forma atómica.
 * Usar siempre esta función en vez de "buscar el máximo actual + 1",
 * que no es seguro ante escrituras concurrentes.
 *
 * @param {string} name - Nombre de la secuencia (ej: 'numeroInscripcion')
 * @returns {Promise<number>} El siguiente número de la secuencia
 */
async function getNextSequence(name) {
  const counter = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter.seq;
}

/**
 * Inicializa (o corrige) una secuencia para que el próximo valor entregado
 * sea currentMax + 1. Solo se usa desde migraciones/scripts, nunca en
 * caliente durante una request, para no pisar contadores en uso.
 *
 * @param {string} name - Nombre de la secuencia
 * @param {number} currentMax - Valor máximo actualmente en uso (0 si no hay ninguno)
 */
async function setSequenceValue(name, currentMax) {
  await Counter.findOneAndUpdate(
    { _id: name },
    { $set: { seq: currentMax } },
    { upsert: true }
  );
}

module.exports = {
  Counter,
  getNextSequence,
  setSequenceValue
};
