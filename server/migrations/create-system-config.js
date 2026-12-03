/**
 * Migration: Crear configuración del sistema (SystemConfig)
 * Date: 2026-07-01
 *
 * Descripción:
 * Crea el documento único de configuración editable desde el panel de
 * Admin (montos de estrato socioeconómico, cupos de sorteo, y rango de
 * edad permitido). Los valores default son EXACTAMENTE los que estaban
 * hardcodeados en el código, para no cambiar ningún comportamiento
 * existente al desplegar.
 *
 * Es seguro correr esta migración más de una vez: si el documento ya
 * existe, no lo pisa.
 *
 * Uso: node migrations/create-system-config.js
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const SystemConfig = require('../models/SystemConfig');

async function runMigration() {
  try {
    console.log('🔄 Iniciando migración: crear SystemConfig...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Conectado a MongoDB');

    const existing = await SystemConfig.findOne({ singletonKey: 'system-config' });

    if (existing) {
      console.log('ℹ️  Ya existe una configuración del sistema, no se modifica.');
      console.log(JSON.stringify({
        estratoLimits: existing.estratoLimits,
        sorteoConfig: existing.sorteoConfig,
        edadConfig: existing.edadConfig
      }, null, 2));
    } else {
      const created = await SystemConfig.getSingleton();
      console.log('✅ Configuración del sistema creada con los valores actuales:');
      console.log(JSON.stringify({
        estratoLimits: created.estratoLimits,
        sorteoConfig: created.sorteoConfig,
        edadConfig: created.edadConfig
      }, null, 2));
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
