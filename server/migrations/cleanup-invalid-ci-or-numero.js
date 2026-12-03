/*
  Deletes Inscripto documents where:
    - ci is empty string or does not exist
    - OR numeroInscripcion is null or does not exist

  Usage:
    node server/migrations/cleanup-invalid-ci-or-numero.js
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

  const filter = {
    $or: [
      { ci: '' },
      { ci: { $exists: false } },
      { numeroInscripcion: null },
      { numeroInscripcion: { $exists: false } }
    ]
  };

  const total = await Inscripto.countDocuments(filter);
  console.log(`Found ${total} invalid documents (empty/missing CI or missing numeroInscripcion). Deleting...`);
  const res = await Inscripto.deleteMany(filter);
  console.log(`Deleted ${res.deletedCount} documents.`);

  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});


