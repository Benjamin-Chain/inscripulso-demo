/**
 * Migration: Inicializar contador atómico de numeroInscripcion
 * Date: 2026-07-01
 *
 * Descripción:
 * Antes, el próximo numeroInscripcion se calculaba buscando el máximo
 * existente y sumando 1 en cada POST /api/inscriptos. Esto no es seguro
 * ante dos inscripciones creadas al mismo tiempo (pueden calcular el mismo
 * número). Esta migración crea el documento en la colección "counters"
 * que usa el nuevo helper getNextSequence('numeroInscripcion'), arrancando
 * en el máximo numeroInscripcion ya usado para no pisar inscripciones
 * existentes.
 *
 * Es seguro correr esta migración más de una vez: si el contador ya fue
 * inicializado y es mayor o igual al máximo actual, no lo toca.
 *
 * Uso: node migrations/init-numero-inscripcion-counter.js
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const Inscripto = require('../models/Inscripto');
const { Counter } = require('../models/Counter');

async function runMigration() {
  try {
    console.log('🔄 Iniciando migración: contador de numeroInscripcion...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Conectado a MongoDB');

    const lastInscripto = await Inscripto.findOne()
      .sort({ numeroInscripcion: -1 })
      .select('numeroInscripcion');

    const currentMax = (lastInscripto && lastInscripto.numeroInscripcion) || 0;
    console.log(`📊 Máximo numeroInscripcion existente: ${currentMax}`);

    const existingCounter = await Counter.findById('numeroInscripcion');

    if (existingCounter && existingCounter.seq >= currentMax) {
      console.log(`ℹ️  El contador ya existe con seq=${existingCounter.seq} (>= ${currentMax}), no se modifica.`);
    } else {
      await Counter.findOneAndUpdate(
        { _id: 'numeroInscripcion' },
        { $set: { seq: currentMax } },
        { upsert: true }
      );
      console.log(`✅ Contador inicializado en seq=${currentMax}. El próximo inscripto será ${currentMax + 1}.`);
    }

    console.log('✅ Migración completada');
  } catch (error) {
    console.error('❌ Migración falló:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('👋 Desconectado de MongoDB');
    process.exit(0);
  }
}

runMigration();
