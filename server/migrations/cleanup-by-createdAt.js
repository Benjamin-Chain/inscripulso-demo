/*
  Delete Inscripto documents by createdAt range, optionally constrained by year of fechaInscripcion.
  Usage:
    node server/migrations/cleanup-by-createdAt.js "2025-10-30T00:00:00Z" "2025-10-30T23:59:59Z" [year]
*/
const mongoose = require('mongoose');
require('dotenv').config();
const Inscripto = require('../models/Inscripto');

async function main() {
  const [startIso, endIso, yearStr] = process.argv.slice(2);
  if (!startIso || !endIso) {
    console.error('Usage: node cleanup-by-createdAt.js <startISO> <endISO> [year]');
    process.exit(1);
  }
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const filter = { createdAt: { $gte: new Date(startIso), $lte: new Date(endIso) } };
  if (yearStr) {
    const y = parseInt(yearStr);
    if (!isNaN(y)) {
      const ys = new Date(Date.UTC(y, 0, 1, 0, 0, 0));
      const ye = new Date(Date.UTC(y, 11, 31, 23, 59, 59, 999));
      filter.fechaInscripcion = { $gte: ys, $lte: ye };
    }
  }
  const count = await Inscripto.countDocuments(filter);
  console.log(`Deleting ${count} documents in createdAt range...`);
  const res = await Inscripto.deleteMany(filter);
  console.log(`Deleted ${res.deletedCount} documents.`);
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});


