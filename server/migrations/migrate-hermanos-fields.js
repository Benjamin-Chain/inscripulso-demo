const mongoose = require('mongoose');
const Inscripto = require('../models/Inscripto');

async function migrateHermanosFields() {
  try {
    console.log('Iniciando migración de campos hermanos...');
    
    // Obtener todos los inscriptos que tienen el campo hermanos
    const inscriptos = await Inscripto.find({ hermanos: { $exists: true } });
    
    console.log(`Encontrados ${inscriptos.length} inscriptos con campo hermanos`);
    
    for (const inscripto of inscriptos) {
      try {
        // Convertir el array hermanos a cantHermanos
        let cantHermanos = '0';
        if (Array.isArray(inscripto.hermanos)) {
          cantHermanos = inscripto.hermanos.length.toString();
          if (parseInt(cantHermanos) > 9) {
            cantHermanos = '10+';
          }
        }
        
        // Actualizar el documento
        await Inscripto.findByIdAndUpdate(inscripto._id, {
          $set: {
            cantHermanos: cantHermanos,
            cantHermanas: inscripto.hermanas || '0',
            cantOtrosAdultos: inscripto.otrosAdultos || '0',
            cantOtrosMenores: inscripto.otrosMenores || '0',
            cantMenores: inscripto.menores || '0'
          },
          $unset: {
            hermanos: 1,
            hermanas: 1,
            otrosAdultos: 1,
            otrosMenores: 1,
            menores: 1
          }
        });
        
        console.log(`Migrado inscripto ${inscripto.numeroInscripcion || inscripto._id}`);
      } catch (error) {
        console.error(`Error migrando inscripto ${inscripto._id}:`, error.message);
      }
    }
    
    console.log('Migración completada exitosamente');
  } catch (error) {
    console.error('Error en la migración:', error);
  }
}

// Ejecutar migración si se llama directamente
if (require.main === module) {
  mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/inscripciones', {
    useNewUrlParser: true,
    useUnifiedTopology: true
  }).then(() => {
    console.log('Conectado a MongoDB');
    return migrateHermanosFields();
  }).then(() => {
    console.log('Migración finalizada');
    process.exit(0);
  }).catch((error) => {
    console.error('Error en la migración:', error);
    process.exit(1);
  });
}

module.exports = migrateHermanosFields;

