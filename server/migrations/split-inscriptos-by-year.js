/**
 * Migration: Separar inscriptos por año (colección por año)
 * Date: 2026-07-01
 * Description:
 * A partir de esta migración, cada año de inscripción vive en su propia
 * colección (inscriptos_2026, inscriptos_2027, ...) en vez de una única
 * colección "inscriptos" compartida. El contador de numeroInscripcion
 * también pasa a ser por año (key `numeroInscripcion_<anio>`), así que
 * arranca en 1 cada año nuevo sin necesidad de tocar código.
 *
 * Esta migración:
 * 1. Respalda la colección "inscriptos" actual (Excel + JSON) y el
 *    documento de contador "numeroInscripcion" (JSON).
 * 2. Renombra la colección "inscriptos" -> "inscriptos_<anioAnterior>"
 *    (operación de metadata, instantánea, no copia datos).
 * 3. Migra el contador: crea "numeroInscripcion_<anioAnterior>" con el
 *    valor actual, y dejafuncionando "numeroInscripcion_<anioNuevo>" en 0
 *    para que el próximo insert en el año nuevo arranque en 1.
 * 4. Crea (vacía) la colección "inscriptos_<anioNuevo>".
 * 5. Actualiza SystemConfig.anioActivo = <anioNuevo>.
 *
 * Affected collections: inscriptos, counters, systemconfigs
 *
 * Rollback:
 * - Los backups (Excel/JSON) generados en server/backups/ tienen todos los
 *   datos previos a la migración.
 * - Para deshacer manualmente: renombrar "inscriptos_<anioAnterior>" de
 *   vuelta a "inscriptos", restaurar el documento de Counter
 *   "numeroInscripcion" desde el backup JSON, y volver a poner
 *   SystemConfig.anioActivo en su valor anterior.
 *
 * Modo de uso:
 *   node migrations/split-inscriptos-by-year.js --from=2026 --to=2027
 *   (por defecto corre en modo DRY RUN: solo imprime qué haría, no escribe nada)
 *
 *   node migrations/split-inscriptos-by-year.js --from=2026 --to=2027 --execute
 *   (ejecuta los cambios de verdad)
 *
 * Prerequisitos:
 * - El código de la app ya debe tener desplegado el soporte para
 *   colecciones por año (routes/inscriptos.js, routes/sorteo.js,
 *   utils/inscriptoYearModel.js, SystemConfig.anioActivo).
 * - Se recomienda detener el servidor mientras se ejecuta con --execute.
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');

const Inscripto = require('../models/Inscripto'); // bound to legacy 'inscriptos' collection
const { Counter } = require('../models/Counter');
const SystemConfig = require('../models/SystemConfig');
const {
  backupInscriptosToExcel,
  backupCollectionToJSON
} = require('../utils/backupHelper');

// ----------------------------------------------------------------------------
// Parse CLI args
// ----------------------------------------------------------------------------
const args = process.argv.slice(2);
const DRY_RUN = !args.includes('--execute');

function getArg(name, fallback) {
  const prefix = `--${name}=`;
  const found = args.find(a => a.startsWith(prefix));
  if (!found) return fallback;
  const value = parseInt(found.slice(prefix.length), 10);
  return Number.isNaN(value) ? fallback : value;
}

const anioActualPorDefecto = new Date().getFullYear();
const ANIO_ANTERIOR = getArg('from', anioActualPorDefecto);
const ANIO_NUEVO = getArg('to', anioActualPorDefecto + 1);

const OLD_COLLECTION = 'inscriptos';
const ARCHIVE_COLLECTION = `inscriptos_${ANIO_ANTERIOR}`;
const NEW_COLLECTION = `inscriptos_${ANIO_NUEVO}`;
const OLD_COUNTER_ID = 'numeroInscripcion';
const ARCHIVE_COUNTER_ID = `numeroInscripcion_${ANIO_ANTERIOR}`;
const NEW_COUNTER_ID = `numeroInscripcion_${ANIO_NUEVO}`;

async function runMigration() {
  let connection;

  try {
    console.log('╔════════════════════════════════════════════════════════════════╗');
    console.log('║  Migration: Separar inscriptos por año                          ║');
    console.log('╚════════════════════════════════════════════════════════════════╝');
    console.log('');
    console.log(`Modo: ${DRY_RUN ? '🔍 DRY RUN (no se escribe nada)' : '⚠️  EJECUCIÓN REAL'}`);
    console.log(`Año anterior (archivar):  ${ANIO_ANTERIOR}  ->  colección "${ARCHIVE_COLLECTION}"`);
    console.log(`Año nuevo (activo):       ${ANIO_NUEVO}  ->  colección "${NEW_COLLECTION}"`);
    console.log('');
    console.log('📡 Connecting to MongoDB...');

    connection = await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    console.log('');

    const db = mongoose.connection.db;

    // ============================================================================
    // STEP 1: ANALYZE
    // ============================================================================
    console.log('📊 Step 1: Analizando estado actual...');

    const existingCollections = (await db.listCollections().toArray()).map(c => c.name);
    const oldCollectionExists = existingCollections.includes(OLD_COLLECTION);
    const archiveCollectionExists = existingCollections.includes(ARCHIVE_COLLECTION);
    const newCollectionExists = existingCollections.includes(NEW_COLLECTION);

    const totalInscriptosActuales = oldCollectionExists ? await Inscripto.countDocuments() : 0;
    const oldCounterDoc = await Counter.findOne({ _id: OLD_COUNTER_ID }).lean();
    const archiveCounterDoc = await Counter.findOne({ _id: ARCHIVE_COUNTER_ID }).lean();
    const newCounterDoc = await Counter.findOne({ _id: NEW_COUNTER_ID }).lean();
    const systemConfig = await SystemConfig.getSingleton();

    console.log(`   Colección "${OLD_COLLECTION}" existe: ${oldCollectionExists} (${totalInscriptosActuales} documentos)`);
    console.log(`   Colección "${ARCHIVE_COLLECTION}" ya existe: ${archiveCollectionExists}`);
    console.log(`   Colección "${NEW_COLLECTION}" ya existe: ${newCollectionExists}`);
    console.log(`   Counter "${OLD_COUNTER_ID}": ${oldCounterDoc ? `seq=${oldCounterDoc.seq}` : 'no existe'}`);
    console.log(`   Counter "${ARCHIVE_COUNTER_ID}": ${archiveCounterDoc ? `seq=${archiveCounterDoc.seq}` : 'no existe'}`);
    console.log(`   Counter "${NEW_COUNTER_ID}": ${newCounterDoc ? `seq=${newCounterDoc.seq}` : 'no existe'}`);
    console.log(`   SystemConfig.anioActivo actual: ${systemConfig.anioActivo}`);
    console.log('');

    // ----------------------------------------------------------------------------
    // Validaciones de seguridad
    // ----------------------------------------------------------------------------
    const problemas = [];

    if (!oldCollectionExists) {
      problemas.push(`No existe la colección "${OLD_COLLECTION}" para renombrar. ¿Ya se ejecutó esta migración?`);
    }
    if (archiveCollectionExists) {
      problemas.push(`La colección "${ARCHIVE_COLLECTION}" ya existe. No se puede renombrar encima sin perder datos.`);
    }
    if (newCollectionExists) {
      problemas.push(`La colección "${NEW_COLLECTION}" ya existe. Revisar manualmente antes de continuar.`);
    }
    if (archiveCounterDoc) {
      problemas.push(`Ya existe un Counter "${ARCHIVE_COUNTER_ID}". Revisar manualmente antes de continuar.`);
    }

    if (problemas.length > 0) {
      console.log('❌ Se encontraron problemas que impiden continuar de forma segura:');
      problemas.forEach(p => console.log(`   - ${p}`));
      console.log('');
      console.log('No se realizó ningún cambio.');
      return;
    }

    console.log('✅ Validaciones OK, es seguro continuar.');
    console.log('');

    // ============================================================================
    // STEP 2: BACKUP (siempre, incluso en dry run se simula el conteo)
    // ============================================================================
    console.log('📦 Step 2: Backup de seguridad...');
    if (DRY_RUN) {
      console.log(`   [DRY RUN] Se respaldarían ${totalInscriptosActuales} inscriptos (Excel + JSON) y el counter "${OLD_COUNTER_ID}".`);
    } else {
      await backupInscriptosToExcel(Inscripto);
      await backupCollectionToJSON(Inscripto, 'inscriptos_pre_split');
      await backupCollectionToJSON(Counter, 'counters_pre_split');
      console.log('✅ Backup completo.');
    }
    console.log('');

    // ============================================================================
    // STEP 3: EXECUTE
    // ============================================================================
    console.log('🔧 Step 3: Migración...');

    if (DRY_RUN) {
      console.log(`   [DRY RUN] Renombraría "${OLD_COLLECTION}" -> "${ARCHIVE_COLLECTION}" (${totalInscriptosActuales} documentos, instantáneo).`);
      console.log(`   [DRY RUN] Crearía Counter "${ARCHIVE_COUNTER_ID}" con seq=${oldCounterDoc ? oldCounterDoc.seq : 0}.`);
      console.log(`   [DRY RUN] Crearía Counter "${NEW_COUNTER_ID}" con seq=0.`);
      console.log(`   [DRY RUN] Eliminaría el Counter viejo "${OLD_COUNTER_ID}" (ya migrado a "${ARCHIVE_COUNTER_ID}").`);
      console.log(`   [DRY RUN] Crearía la colección vacía "${NEW_COLLECTION}".`);
      console.log(`   [DRY RUN] Actualizaría SystemConfig.anioActivo: ${systemConfig.anioActivo} -> ${ANIO_NUEVO}.`);
    } else {
      // 3.1 Rename collection (metadata only, instant, preserves indexes and _ids)
      await db.collection(OLD_COLLECTION).rename(ARCHIVE_COLLECTION);
      console.log(`   ✅ Colección renombrada: "${OLD_COLLECTION}" -> "${ARCHIVE_COLLECTION}"`);

      // 3.2 Migrate counter: create archive counter with the old value
      const seqActual = oldCounterDoc ? oldCounterDoc.seq : 0;
      await Counter.findOneAndUpdate(
        { _id: ARCHIVE_COUNTER_ID },
        { $set: { seq: seqActual } },
        { upsert: true }
      );
      console.log(`   ✅ Counter "${ARCHIVE_COUNTER_ID}" creado con seq=${seqActual}`);

      // 3.3 Create new counter starting at 0 (getNextSequence hará $inc -> primer valor será 1)
      await Counter.findOneAndUpdate(
        { _id: NEW_COUNTER_ID },
        { $setOnInsert: { seq: 0 } },
        { upsert: true }
      );
      console.log(`   ✅ Counter "${NEW_COUNTER_ID}" listo (arranca en 1 en la próxima inscripción)`);

      // 3.4 Remove old counter doc (already superseded by the archive one)
      if (oldCounterDoc) {
        await Counter.deleteOne({ _id: OLD_COUNTER_ID });
        console.log(`   ✅ Counter viejo "${OLD_COUNTER_ID}" eliminado (ya migrado)`);
      }

      // 3.5 Explicitly create the empty collection for the new year (for clarity in Compass)
      try {
        await db.createCollection(NEW_COLLECTION);
        console.log(`   ✅ Colección "${NEW_COLLECTION}" creada (vacía)`);
      } catch (err) {
        if (err.codeName === 'NamespaceExists') {
          console.log(`   ℹ️  Colección "${NEW_COLLECTION}" ya existía`);
        } else {
          throw err;
        }
      }

      // 3.6 Update active year in SystemConfig
      const cambioAnio = {
        seccion: 'anioActivo',
        campo: 'anioActivo',
        valorAnterior: systemConfig.anioActivo,
        valorNuevo: ANIO_NUEVO,
        modificadoPor: { userId: null, username: 'migration-script' },
        fecha: new Date()
      };
      systemConfig.anioActivo = ANIO_NUEVO;
      systemConfig.historial.push(cambioAnio);
      await systemConfig.save();
      console.log(`   ✅ SystemConfig.anioActivo actualizado: ${cambioAnio.valorAnterior} -> ${ANIO_NUEVO}`);
    }

    console.log('');

    // ============================================================================
    // FINAL SUMMARY
    // ============================================================================
    console.log('╔════════════════════════════════════════════════════════════════╗');
    console.log(`║  ${DRY_RUN ? '✅ DRY RUN COMPLETADO (nada fue modificado)' : '✅ MIGRACIÓN COMPLETADA'}`.padEnd(68) + '║');
    console.log('╚════════════════════════════════════════════════════════════════╝');
    console.log('');
    if (DRY_RUN) {
      console.log('Para ejecutar de verdad: agregar --execute al comando.');
    } else {
      console.log('📝 Próximos pasos:');
      console.log('   1. Reiniciar el servidor (con el código nuevo ya desplegado).');
      console.log(`   2. Verificar en Compass: "${ARCHIVE_COLLECTION}" con ${totalInscriptosActuales} docs, "${NEW_COLLECTION}" vacía.`);
      console.log('   3. Crear una inscripción de prueba y confirmar que numeroInscripcion arranca en 1.');
      console.log(`   4. Desde el panel Admin, confirmar que "Año activo" muestra ${ANIO_NUEVO}.`);
    }
    console.log('');

  } catch (error) {
    console.error('');
    console.error('❌ Migration failed:', error.message);
    console.error(error.stack);
    process.exitCode = 1;
  } finally {
    if (connection) {
      await mongoose.connection.close();
      console.log('👋 Disconnected from MongoDB');
    }
  }
}

runMigration();
