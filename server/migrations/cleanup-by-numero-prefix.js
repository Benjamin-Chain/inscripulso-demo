/*
  Delete Inscripto documents whose numeroInscripcion falls within a prefix range.
  Intended for removing legacy imports that used 2024xxx numbering.

  Usage examples:
    # Remove 2024xxx (from 2024000 to 2024999)
    node server/migrations/cleanup-by-numero-prefix.js 2024

    # Remove 2025xxx if ever needed
    node server/migrations/cleanup-by-numero-prefix.js 2025
*/
const mongoose = require('mongoose');
require('dotenv').config();
const Inscripto = require('../models/Inscripto');

async function main() {
  const prefixArg = process.argv[2];
  if (!prefixArg || isNaN(parseInt(prefixArg))) {
    console.error('Usage: node cleanup-by-numero-prefix.js <yearPrefix>  # e.g. 2024');
    process.exit(1);
  }
  const prefix = parseInt(prefixArg);
  const min = prefix * 1000;      // 2024 -> 2024000
  const max = prefix * 1000 + 999; // 2024 -> 2024999

  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const filter = { numeroInscripcion: { $gte: min, $lte: max } };
  const count = await Inscripto.countDocuments(filter);
  console.log(`Deleting ${count} documents with numeroInscripcion in [${min}, ${max}] ...`);
  const res = await Inscripto.deleteMany(filter);
  console.log(`Deleted ${res.deletedCount} documents.`);
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});


