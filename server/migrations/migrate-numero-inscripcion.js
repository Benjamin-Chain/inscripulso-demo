/**
 * Migration Script: Migrate existing inscriptos to add numeroInscripcion
 * 
 * This script:
 * 1. Keeps all existing inscriptos
 * 2. Assigns sequential numeroInscripcion to existing records
 * 3. Creates necessary indexes
 * 
 * Usage: node migrations/migrate-numero-inscripcion.js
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
      console.log('🔢 Assigning numeroInscripcion to existing inscriptos...');
      
      // Get all inscriptos sorted by creation date
      const inscriptos = await Inscripto.find()
        .sort({ fechaInscripcion: 1, createdAt: 1 })
        .select('_id numeroInscripcion');
      
      let updated = 0;
      let skipped = 0;
      
      for (let i = 0; i < inscriptos.length; i++) {
        const inscripto = inscriptos[i];
        
        // Only update if numeroInscripcion is not set
        if (!inscripto.numeroInscripcion) {
          const numeroInscripcion = i + 1;
          await Inscripto.updateOne(
            { _id: inscripto._id },
            { $set: { numeroInscripcion } }
          );
          console.log(`  ✓ Assigned numeroInscripcion ${numeroInscripcion} to inscripto ${inscripto._id}`);
          updated++;
        } else {
          console.log(`  ⊘ Skipped inscripto ${inscripto._id} (already has numeroInscripcion: ${inscripto.numeroInscripcion})`);
          skipped++;
        }
      }
      
      console.log(`✅ Updated ${updated} inscripto(s), skipped ${skipped}`);
    } else {
      console.log('ℹ️  No inscriptos to migrate');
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
    console.log(`- ${count} inscripto(s) processed`);
    console.log('- numeroInscripcion field added to schema');
    console.log('- Sequential numbers assigned based on creation date');
    console.log('- Indexes created');
    console.log('');
    
    // Get the highest numeroInscripcion
    const lastInscripto = await Inscripto.findOne()
      .sort({ numeroInscripcion: -1 })
      .select('numeroInscripcion');
    
    if (lastInscripto && lastInscripto.numeroInscripcion) {
      console.log(`Next inscripto will start with numeroInscripcion: ${lastInscripto.numeroInscripcion + 1}`);
    } else {
      console.log('Next inscripto will start with numeroInscripcion: 1');
    }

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

