#!/usr/bin/env node

const mongoose = require('mongoose');
const migrateHermanosFields = require('./migrations/migrate-hermanos-fields');

// Cargar variables de entorno
require('dotenv').config();

async function runMigration() {
  try {
    console.log('Conectando a MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/inscripciones', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    
    console.log('Conectado a MongoDB exitosamente');
    
    // Ejecutar migración
    await migrateHermanosFields();
    
    console.log('Migración completada exitosamente');
  } catch (error) {
    console.error('Error ejecutando migración:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Desconectado de MongoDB');
    process.exit(0);
  }
}

runMigration();

