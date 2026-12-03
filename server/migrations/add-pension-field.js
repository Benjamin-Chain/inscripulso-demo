/**
 * Migration: Agregar el campo `pension` a las inscripciones del año activo
 * Description:
 * La pensión ("Pensión (discapacidad, militar, fallecimiento, etc)") se guardaba
 * en `planEquidad`, un nombre heredado del Plan Equidad. El formulario ahora
 * escribe `pension` (y lo copia a `planEquidad` para no romper consultas viejas).
 *
 * Esta migración copia `planEquidad` -> `pension` en las inscripciones del año
 * que se indique (por defecto, el año activo) que todavía no tienen `pension`.
 * `planEquidad` no se modifica ni se borra.
 *
 * Las inscripciones de años anteriores (2026 y atrás) NO se tocan: conservan
 * `planEquidad` tal como se cargaron el año pasado, y la app, los PDF, Excel y
 * SQL lo leen igual (ver utils/pension.js). Por seguridad, el script se niega a
 * migrar un año anterior al activo salvo que se pase --permitir-archivado.
 *
 * Es idempotente: solo toca documentos que no tienen `pension`, así que se
 * puede volver a correr sin efectos.
 *
 * Affected collections: inscriptos_<anio>
 *
 * Rollback:
 * - Quitar el campo nuevo (los datos originales siguen en planEquidad):
 *     db.inscriptos_<anio>.updateMany({}, { $unset: { pension: "" } })
 * - O restaurar desde el backup JSON/Excel que genera --execute en server/backups/.
 *
 * Modo de uso (desde server):
 *   node migrations/add-pension-field.js
 *   (DRY RUN: solo imprime qué haría, no escribe nada)
 *
 *   node migrations/add-pension-field.js --anio=2027 --execute
 *   (hace el backup y aplica los cambios de verdad)
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');

const { getConfig } = require('../utils/configCache');
const { getInscriptoModel } = require('../utils/inscriptoYearModel');
const { backupInscriptosToExcel, backupCollectionToJSON } = require('../utils/backupHelper');

const args = process.argv.slice(2);
const DRY_RUN = !args.includes('--execute');
const PERMITIR_ARCHIVADO = args.includes('--permitir-archivado');

const anioArg = args.find((a) => a.startsWith('--anio='));
const ANIO_PEDIDO = anioArg ? parseInt(anioArg.slice('--anio='.length), 10) : null;

// Valores con los que planEquidad se guardó como verdadero a lo largo de las importaciones
const VERDADEROS = [true, 'true', 'SI', 'Si', 'Sí', 'si', 1, '1'];

async function runMigration() {
  try {
    console.log('╔════════════════════════════════════════════════════════════════╗');
    console.log('║  Migration: campo pension (desde planEquidad)                   ║');
    console.log('╚════════════════════════════════════════════════════════════════╝');
    console.log('');
    console.log(`Modo: ${DRY_RUN ? '🔍 DRY RUN (no se escribe nada)' : '⚠️  EJECUCIÓN REAL'}`);

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const { anioActivo } = await getConfig();
    const anio = Number.isInteger(ANIO_PEDIDO) ? ANIO_PEDIDO : anioActivo;
    console.log(`Año a migrar: ${anio} (año activo: ${anioActivo})`);

    if (anio < anioActivo && !PERMITIR_ARCHIVADO) {
      console.log('');
      console.log(`❌ ${anio} es un año anterior al activo y se mantiene como se cargó (con planEquidad).`);
      console.log('   Si de verdad querés migrarlo, agregá --permitir-archivado.');
      return;
    }

    const Inscripto = getInscriptoModel(anio);
    const coleccion = Inscripto.collection;
    const nombre = coleccion.collectionName;

    const existe = (await mongoose.connection.db.listCollections({ name: nombre }).toArray()).length > 0;
    if (!existe) {
      console.log(`❌ No existe la colección "${nombre}". No se hizo ningún cambio.`);
      return;
    }

    // ------------------------------------------------------------------------
    // ANALYZE
    // ------------------------------------------------------------------------
    const pendientes = { pension: { $exists: false } };
    const total = await coleccion.countDocuments({});
    const sinPension = await coleccion.countDocuments(pendientes);
    const sinPensionConPlan = await coleccion.countDocuments({ ...pendientes, planEquidad: { $in: VERDADEROS } });

    console.log('');
    console.log(`📊 Colección "${nombre}":`);
    console.log(`   Inscripciones: ${total}`);
    console.log(`   Sin campo pension (a migrar): ${sinPension}`);
    console.log(`   De esas, con pensión declarada (pension = true): ${sinPensionConPlan}`);
    console.log(`   De esas, sin pensión (pension = false): ${sinPension - sinPensionConPlan}`);

    if (sinPension === 0) {
      console.log('');
      console.log('✅ Nada para migrar: todas las inscripciones ya tienen el campo pension.');
      return;
    }

    if (DRY_RUN) {
      console.log('');
      console.log(`   [DRY RUN] Se respaldarían ${total} inscripciones (Excel + JSON) y se completaría pension en ${sinPension}.`);
      console.log('');
      console.log('Para ejecutar de verdad: agregar --execute al comando.');
      return;
    }

    // ------------------------------------------------------------------------
    // BACKUP + EXECUTE
    // ------------------------------------------------------------------------
    console.log('');
    console.log('📦 Backup de seguridad...');
    await backupInscriptosToExcel(Inscripto);
    await backupCollectionToJSON(Inscripto, `inscriptos_${anio}_pre_pension`);
    console.log('✅ Backup completo.');

    console.log('');
    console.log('🔧 Migrando...');
    const resultado = await coleccion.updateMany(pendientes, [
      { $set: { pension: { $in: [{ $ifNull: ['$planEquidad', false] }, VERDADEROS] } } }
    ]);
    console.log(`   ✅ Documentos actualizados: ${resultado.modifiedCount}`);

    const restantes = await coleccion.countDocuments(pendientes);
    const conPension = await coleccion.countDocuments({ pension: true });
    console.log(`   Verificación: sin pension = ${restantes}, con pension = true: ${conPension}`);
    if (restantes > 0) {
      console.log('   ⚠️  Quedaron documentos sin migrar, revisar manualmente.');
    }
  } catch (error) {
    console.error('');
    console.error('❌ Migration failed:', error.message);
    console.error(error.stack);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

runMigration();
