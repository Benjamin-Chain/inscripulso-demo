/*
  Deletes documents imported for 2024 without touching 2025 records (1..19 etc.).
  It removes all Inscripto with fechaInscripcion in [2024-01-01, 2024-12-31].
  Usage:
    node server/migrations/cleanup-import-2024.js
*/
const mongoose = require('mongoose');
require('dotenv').config();
const Inscripto = require('../models/Inscripto');

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const start = new Date(Date.UTC(2024, 0, 1, 0, 0, 0));
  const end = new Date(Date.UTC(2024, 11, 31, 23, 59, 59, 999));
  const filter = { fechaInscripcion: { $gte: start, $lte: end } };
  const count = await Inscripto.countDocuments(filter);
  console.log(`Deleting ${count} Inscripto documents from 2024...`);
  const res = await Inscripto.deleteMany(filter);
  console.log(`Deleted ${res.deletedCount} documents.`);
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});


