/*
  Drops unique index on numeroInscripcion if exists.
  Usage:
    node server/migrations/drop-numeroInscripcion-unique-index.js
*/
const mongoose = require('mongoose');
require('dotenv').config();

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not set');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const collection = await db.collection('inscriptos');

  const indexes = await collection.indexes();
  const target = indexes.find((i) => i.key && i.key.numeroInscripcion === 1 && i.unique);
  if (target) {
    console.log('Dropping unique index:', target.name);
    await collection.dropIndex(target.name);
  } else {
    console.log('No unique index on numeroInscripcion found.');
  }
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});


