require('dotenv').config();
const mongoose = require('mongoose');
const Inscripto = require('../models/Inscripto');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/inscripciones';

async function fixBooleanFields() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    console.log('\n📊 Finding inscriptos with string boolean values...');
    const inscriptos = await Inscripto.find({});
    console.log(`Found ${inscriptos.length} inscriptos`);

    let updatedCount = 0;
    const booleanFields = [
      'caif', 'clubNinos', 'clubDeportivo', 'centroEducativoRecreativo',
      'madre', 'padre', 'madrastra', 'padrastro',
      'planEquidad', 'tarjetaUruguaySocial', 'asignacionFamiliar',
      'tieneHermanosPrimaria'
    ];
    
    // Also check for the old field names (typos and renames)
    const oldFieldMappings = {
      'clubNinios': 'clubNinos',
      'clubNiniosInicio': 'clubNinosInicio',
      'clubNiniosFin': 'clubNinosFin',
      'asignaciones': 'planEquidad',
      'mides': 'tarjetaUruguaySocial',
      'contribuciones': 'asignacionFamiliar'
    };

    for (const inscripto of inscriptos) {
      let needsUpdate = false;
      const updates = {};
      const unsets = {};

      // Fix old field names (typo correction)
      for (const [oldField, newField] of Object.entries(oldFieldMappings)) {
        if (inscripto[oldField] !== undefined) {
          updates[newField] = inscripto[oldField];
          unsets[oldField] = '';
          needsUpdate = true;
          console.log(`  🔄 Inscripto ${inscripto.numeroInscripcion || inscripto._id}: Renaming ${oldField} → ${newField}`);
        }
      }

      for (const field of booleanFields) {
        const value = inscripto[field];
        
        // Check if the value is a string boolean
        if (value === 'true' || value === 'false') {
          updates[field] = value === 'true';
          needsUpdate = true;
          console.log(`  📝 Inscripto ${inscripto.numeroInscripcion || inscripto._id}: ${field} "${value}" → ${value === 'true'}`);
        } else if (typeof value === 'string' && value !== '') {
          // Convert any other non-empty string to boolean
          updates[field] = true;
          needsUpdate = true;
          console.log(`  📝 Inscripto ${inscripto.numeroInscripcion || inscripto._id}: ${field} "${value}" → true`);
        } else if (value === '' || value === null || value === undefined) {
          // Convert empty/null/undefined to false
          updates[field] = false;
          needsUpdate = true;
          console.log(`  📝 Inscripto ${inscripto.numeroInscripcion || inscripto._id}: ${field} ${value} → false`);
        }
      }

      if (needsUpdate) {
        const updateOps = { $set: updates };
        if (Object.keys(unsets).length > 0) {
          updateOps.$unset = unsets;
        }
        await Inscripto.updateOne({ _id: inscripto._id }, updateOps);
        updatedCount++;
      }
    }

    console.log(`\n✅ Migration completed!`);
    console.log(`   Updated ${updatedCount} inscriptos`);
    console.log(`   ${inscriptos.length - updatedCount} inscriptos already had correct boolean values`);

  } catch (error) {
    console.error('❌ Error during migration:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

// Run the migration
fixBooleanFields();

