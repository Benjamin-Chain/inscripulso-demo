#!/usr/bin/env node
// Crea los usuarios de prueba para correr el proyecto en local (si no existen).
// Las contraseñas son de ejemplo: cambialas antes de usar esto en un entorno real.
//
// Uso, desde server:  node scripts/crear-usuarios-demo.js
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

const PASSWORD = process.env.DEMO_PASSWORD || 'demo1234';

const USUARIOS = [
  { username: 'admin', nombre: 'Administración Demo', role: 'administrador', email: 'admin@ejemplo.edu.uy' },
  { username: 'voluntario', nombre: 'Lucía Martínez', role: 'voluntario', email: 'lucia@ejemplo.edu.uy' },
  { username: 'visitante', nombre: 'Visita Demo', role: 'visitado', email: 'visita@ejemplo.edu.uy' }
];

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('Falta MONGODB_URI (ver server/.env.example)');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  for (const datos of USUARIOS) {
    const existe = await User.findOne({ username: datos.username });
    if (existe) {
      console.log(`Usuario "${datos.username}" ya existe.`);
      continue;
    }
    await new User({ ...datos, password: PASSWORD, activo: true }).save();
    console.log(`Usuario "${datos.username}" creado (${datos.role}).`);
  }
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
