/**
 * Migration Script: Add numeroInscripcion field
 * 
 * This script:
 * 1. Deletes all existing inscriptos (CAUTION: This is irreversible!)
 * 2. Adds numeroInscripcion field to the schema
 * 3. Creates necessary indexes
 * 
 * Usage: node migrations/add-numero-inscripcion.js
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const Inscripto = require('../models/Inscripto');

async function runMigration() {
  try {
    console.log('🔄 Starting migration...');
    console.log('📡 Connecting to MongoDB...');
    
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Count existing inscriptos
    const count = await Inscripto.countDocuments();
    console.log(`📊 Found ${count} existing inscripto(s)`);

    if (count > 0) {
      console.log('⚠️  WARNING: This will DELETE ALL existing inscriptos!');
      console.log('⚠️  This action is IRREVERSIBLE!');
      console.log('');
      console.log('Waiting 5 seconds before proceeding...');
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      // Delete all inscriptos
      console.log('🗑️  Deleting all inscriptos...');
      const deleteResult = await Inscripto.deleteMany({});
      console.log(`✅ Deleted ${deleteResult.deletedCount} inscripto(s)`);
    } else {
      console.log('ℹ️  No inscriptos to delete');
    }

    // Ensure indexes are created
    console.log('🔧 Creating indexes...');
    await Inscripto.collection.createIndex({ numeroInscripcion: 1 }, { unique: true, sparse: true });
    await Inscripto.collection.createIndex({ ci: 1 });
    await Inscripto.collection.createIndex({ estado: 1 });
    await Inscripto.collection.createIndex({ createdBy: 1 });
    await Inscripto.collection.createIndex({ fechaInscripcion: -1 });
    console.log('✅ Indexes created successfully');

    console.log('');
    console.log('✅ Migration completed successfully!');
    console.log('');
    console.log('Summary:');
    console.log('- All inscriptos deleted');
    console.log('- numeroInscripcion field added to schema');
    console.log('- Indexes created');
    console.log('');
    console.log('Next inscripto will start with numeroInscripcion: 1');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('👋 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run migration
runMigration();

