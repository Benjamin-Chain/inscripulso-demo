/*
  Ensure CI index is unique only for non-empty values.
  Drops existing ci index if needed and creates a partial unique index where ci != "" and ci exists.
  Usage:
    node server/migrations/fix-ci-unique-index.js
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
  const ciIndexes = indexes.filter((i) => i.key && i.key.ci === 1);
  for (const idx of ciIndexes) {
    console.log('Dropping existing CI index:', idx.name);
    await collection.dropIndex(idx.name).catch(() => {});
  }
  // Normalize documents: unset ci when it's empty string to avoid collisions
  const unsetRes = await collection.updateMany({ ci: '' }, { $unset: { ci: '' } });
  console.log(`Unset empty CI on ${unsetRes.modifiedCount || 0} documents.`);

  console.log('Creating unique sparse CI index (applies only when ci exists)...');
  await collection.createIndex(
    { ci: 1 },
    { unique: true, sparse: true, name: 'ci_unique_sparse' }
  );
  console.log('Done.');
  await mongoose.disconnect();
}

main().catch(async (e) => {
  console.error(e);
  try { await mongoose.disconnect(); } catch {}
  process.exit(1);
});


