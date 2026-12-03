/**
 * Migration Template
 * 
 * HOW TO USE:
 * 1. Copy this file: cp migration-template.js your-migration-name.js
 * 2. Update the documentation below
 * 3. Implement your migration logic in the runMigration() function
 * 4. Add a script to package.json: "migrate:your-name": "node migrations/your-migration-name.js"
 * 5. Test in development first!
 * 6. Always backup before running in production
 */

/**
 * Migration: [DESCRIPTIVE NAME]
 * Date: [YYYY-MM-DD]
 * Author: [YOUR NAME]
 * 
 * Description:
 * [Explain what this migration does and why it's needed]
 * 
 * Changes:
 * - [Change 1: e.g., Add field 'status' with default value 'active']
 * - [Change 2: e.g., Create index on 'email' field]
 * - [Change 3: e.g., Remove deprecated field 'oldField']
 * 
 * Affected Collections:
 * - [Collection name, e.g., Inscriptos]
 * 
 * Rollback Instructions:
 * [How to revert this migration if something goes wrong]
 * Example: Run migration rollback-your-name.js or manually remove the field
 * 
 * Prerequisites:
 * - [Any requirements, e.g., "Requires MongoDB 4.0+"]
 * - [Database state requirements, e.g., "All inscriptos must have 'ci' field"]
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');

// Import required models
const Inscripto = require('../models/Inscripto');
const User = require('../models/User');

// Import backup utilities
const {
  backupInscriptosToExcel,
  backupCollectionToJSON,
  createFullInscriptosBackup,
  backupIfDataExists
} = require('../utils/backupHelper');

/**
 * Main migration function
 */
async function runMigration() {
  let connection;
  
  try {
    console.log('╔════════════════════════════════════════════════════════════════╗');
    console.log('║  Migration: [YOUR MIGRATION NAME]                             ║');
    console.log('╚════════════════════════════════════════════════════════════════╝');
    console.log('');
    console.log('🔄 Starting migration...');
    console.log('📡 Connecting to MongoDB...');
    
    // Connect to MongoDB
    connection = await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    console.log('');

    // ============================================================================
    // STEP 0: BACKUP - Create backup before any destructive operation
    // ============================================================================
    // IMPORTANT: If your migration will DELETE or significantly MODIFY data,
    // create a backup first!
    
    // Option A: Backup all inscriptos to Excel (recommended for deletions)
    // await backupInscriptosToExcel(Inscripto);
    
    // Option B: Backup to JSON only
    // await backupCollectionToJSON(Inscripto, 'inscriptos');
    
    // Option C: Full backup (both Excel and JSON)
    // await createFullInscriptosBackup(Inscripto);
    
    // Option D: Backup specific filtered data
    // await backupInscriptosToExcel(Inscripto, { estado: 'pendiente' });
    
    // Option E: Backup other collections (e.g., users)
    // await backupCollectionToJSON(User, 'users', {}, '-password'); // exclude passwords
    
    console.log('');

    // ============================================================================
    // STEP 1: ANALYZE - Count and validate documents before migration
    // ============================================================================
    console.log('📊 Step 1: Analyzing data...');
    
    const totalCount = await Inscripto.countDocuments();
    console.log(`   Total documents in collection: ${totalCount}`);
    
    // Count documents that will be affected by this migration
    const affectedCount = await Inscripto.countDocuments({ 
      // Add your filter here
      // Example: { fieldName: { $exists: false } }
    });
    console.log(`   Documents to be migrated: ${affectedCount}`);
    
    if (affectedCount === 0) {
      console.log('');
      console.log('ℹ️  No documents need migration');
      console.log('✅ Migration completed (nothing to do)');
      return;
    }

    // Optional: Add validation checks
    // Example:
    // const invalidDocs = await Inscripto.countDocuments({ ci: null });
    // if (invalidDocs > 0) {
    //   throw new Error(`Found ${invalidDocs} documents with null 'ci' field. Fix these first.`);
    // }

    console.log('');

    // ============================================================================
    // STEP 2: EXECUTE - Run the migration
    // ============================================================================
    console.log('🔧 Step 2: Executing migration...');
    console.log('');

    // ────────────────────────────────────────────────────────────────────────────
    // OPTION A: Simple bulk update
    // ────────────────────────────────────────────────────────────────────────────
    /*
    const result = await Inscripto.updateMany(
      { fieldName: { $exists: false } },  // Filter: documents without the field
      { $set: { fieldName: 'default_value' } }  // Update: add the field
    );
    console.log(`   ✅ Updated ${result.modifiedCount} documents`);
    */

    // ────────────────────────────────────────────────────────────────────────────
    // OPTION B: Complex update with iteration (when you need logic per document)
    // ────────────────────────────────────────────────────────────────────────────
    /*
    const documents = await Inscripto.find({ 
      // your filter here 
    }).select('_id field1 field2'); // Select only needed fields for performance
    
    let processed = 0;
    let updated = 0;
    let skipped = 0;
    
    for (const doc of documents) {
      processed++;
      
      // Your custom logic here
      // Example: Calculate a value based on other fields
      const newValue = calculateSomething(doc);
      
      if (shouldUpdate(doc)) {
        await Inscripto.updateOne(
          { _id: doc._id },
          { $set: { newField: newValue } }
        );
        updated++;
        console.log(`   ✓ [${processed}/${documents.length}] Updated document ${doc._id}`);
      } else {
        skipped++;
        console.log(`   ⊘ [${processed}/${documents.length}] Skipped document ${doc._id}`);
      }
    }
    
    console.log('');
    console.log(`   Summary: ${updated} updated, ${skipped} skipped, ${processed} total`);
    */

    // ────────────────────────────────────────────────────────────────────────────
    // OPTION C: Remove/unset a field
    // ────────────────────────────────────────────────────────────────────────────
    /*
    const result = await Inscripto.updateMany(
      { oldField: { $exists: true } },  // Only documents that have the field
      { $unset: { oldField: "" } }  // Remove the field
    );
    console.log(`   ✅ Removed field from ${result.modifiedCount} documents`);
    */

    // ────────────────────────────────────────────────────────────────────────────
    // OPTION D: Rename a field
    // ────────────────────────────────────────────────────────────────────────────
    /*
    const result = await Inscripto.updateMany(
      {},
      { $rename: { "oldFieldName": "newFieldName" } }
    );
    console.log(`   ✅ Renamed field in ${result.modifiedCount} documents`);
    */

    console.log('');

    // ============================================================================
    // STEP 3: INDEXES - Create or update indexes
    // ============================================================================
    console.log('📑 Step 3: Managing indexes...');
    
    // Create indexes if needed
    // await Inscripto.collection.createIndex({ fieldName: 1 });  // Ascending index
    // await Inscripto.collection.createIndex({ fieldName: -1 });  // Descending index
    // await Inscripto.collection.createIndex({ field1: 1, field2: -1 });  // Compound index
    // await Inscripto.collection.createIndex({ email: 1 }, { unique: true, sparse: true });  // Unique index
    
    console.log('   ✅ Indexes created/updated');
    console.log('');

    // ============================================================================
    // STEP 4: VALIDATION - Verify the migration worked
    // ============================================================================
    console.log('🔍 Step 4: Validating results...');
    
    // Verify the changes
    const verifyCount = await Inscripto.countDocuments({ 
      // Add verification filter
      // Example: { newField: { $exists: true } }
    });
    console.log(`   Documents with new changes: ${verifyCount}`);
    
    // Optional: Additional validation
    // const invalidCount = await Inscripto.countDocuments({ newField: null });
    // if (invalidCount > 0) {
    //   console.warn(`   ⚠️  Warning: ${invalidCount} documents have null value`);
    // }
    
    console.log('');

    // ============================================================================
    // FINAL SUMMARY
    // ============================================================================
    console.log('╔════════════════════════════════════════════════════════════════╗');
    console.log('║  ✅ MIGRATION COMPLETED SUCCESSFULLY                          ║');
    console.log('╚════════════════════════════════════════════════════════════════╝');
    console.log('');
    console.log('📊 Summary:');
    console.log(`   - Total documents: ${totalCount}`);
    console.log(`   - Documents migrated: ${affectedCount}`);
    console.log(`   - Indexes updated: Yes`);
    console.log('');
    console.log('📝 Next steps:');
    console.log('   1. Restart the server');
    console.log('   2. Test the application');
    console.log('   3. Verify data integrity');
    console.log('');

  } catch (error) {
    console.error('');
    console.error('╔════════════════════════════════════════════════════════════════╗');
    console.error('║  ❌ MIGRATION FAILED                                          ║');
    console.error('╚════════════════════════════════════════════════════════════════╝');
    console.error('');
    console.error('Error:', error.message);
    console.error('');
    console.error('Stack trace:');
    console.error(error.stack);
    console.error('');
    console.error('🔧 Troubleshooting:');
    console.error('   1. Check the error message above');
    console.error('   2. Verify your MongoDB connection');
    console.error('   3. Check if the server is running (should be stopped)');
    console.error('   4. Restore from backup if needed');
    console.error('');
    process.exit(1);
    
  } finally {
    // Always close the connection
    if (connection) {
      await mongoose.connection.close();
      console.log('👋 Disconnected from MongoDB');
    }
    process.exit(0);
  }
}

// ============================================================================
// HELPER FUNCTIONS (Optional)
// ============================================================================

/**
 * Example helper function
 */
function calculateSomething(doc) {
  // Your calculation logic
  return 'calculated_value';
}

/**
 * Example validation function
 */
function shouldUpdate(doc) {
  // Your validation logic
  return true;
}

// ============================================================================
// RUN MIGRATION
// ============================================================================

// Add warning for production
if (process.env.NODE_ENV === 'production') {
  console.log('⚠️  WARNING: Running migration in PRODUCTION environment');
  console.log('⚠️  Make sure you have a backup!');
  console.log('');
  console.log('Starting in 5 seconds... (Ctrl+C to cancel)');
  setTimeout(() => {
    runMigration();
  }, 5000);
} else {
  runMigration();
}

