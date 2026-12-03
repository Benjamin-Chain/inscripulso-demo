const fs = require('fs');
const path = require('path');
const { generateInscriptosExcel } = require('./excelGenerator');

/**
 * Backup Helper Utility
 * 
 * Provides functions to create backups before destructive operations
 * All backups are stored in the 'backups' directory with timestamps
 */

/**
 * Creates a backup directory if it doesn't exist
 */
function ensureBackupDirectory() {
  const backupDir = path.join(__dirname, '..', 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  return backupDir;
}

/**
 * Generates a timestamped filename
 * @param {string} prefix - Prefix for the filename (e.g., 'inscriptos_backup')
 * @param {string} extension - File extension without dot (e.g., 'xlsx', 'json')
 * @returns {string} Filename with timestamp
 */
function getTimestampedFilename(prefix, extension) {
  const now = new Date();
  const timestamp = now.toISOString()
    .replace(/:/g, '-')
    .replace(/\..+/, '')
    .replace('T', '_');
  return `${prefix}_${timestamp}.${extension}`;
}

/**
 * Creates an Excel backup of inscriptos collection
 * @param {Object} InscriptoModel - Mongoose model for Inscripto
 * @param {Object} filter - Optional filter for which inscriptos to backup (default: all)
 * @returns {string|null} Path to the backup file, or null if no data to backup
 */
async function backupInscriptosToExcel(InscriptoModel, filter = {}) {
  try {
    const count = await InscriptoModel.countDocuments(filter);
    
    if (count === 0) {
      console.log('ℹ️  No hay inscriptos para respaldar');
      return null;
    }

    console.log(`📦 Creando respaldo de ${count} inscriptos en Excel...`);
    
    // Get all inscriptos matching the filter
    const inscriptos = await InscriptoModel.find(filter).lean();
    
    // Ensure backup directory exists
    const backupDir = ensureBackupDirectory();
    
    // Generate filename with timestamp
    const filename = getTimestampedFilename('inscriptos_backup', 'xlsx');
    const backupPath = path.join(backupDir, filename);
    
    // Generate Excel file
    await generateInscriptosExcel(inscriptos, backupPath);
    
    console.log(`✅ Respaldo Excel creado: ${filename}`);
    console.log(`   Ubicación: ${backupPath}`);
    return backupPath;
    
  } catch (error) {
    console.error('❌ Error creando respaldo de inscriptos:', error.message);
    throw error;
  }
}

/**
 * Creates a JSON backup of any collection
 * @param {Object} Model - Mongoose model
 * @param {string} collectionName - Name for the backup file
 * @param {Object} filter - Optional filter for which documents to backup (default: all)
 * @param {string|Object} select - Optional fields to select (for security, e.g., '-password')
 * @returns {string|null} Path to the backup file, or null if no data to backup
 */
async function backupCollectionToJSON(Model, collectionName, filter = {}, select = '') {
  try {
    const count = await Model.countDocuments(filter);
    
    if (count === 0) {
      console.log(`ℹ️  No hay ${collectionName} para respaldar`);
      return null;
    }

    console.log(`📦 Creando respaldo de ${count} ${collectionName} en JSON...`);
    
    // Get documents
    let query = Model.find(filter);
    if (select) {
      query = query.select(select);
    }
    const documents = await query.lean();
    
    // Ensure backup directory exists
    const backupDir = ensureBackupDirectory();
    
    // Generate filename with timestamp
    const filename = getTimestampedFilename(`${collectionName}_backup`, 'json');
    const backupPath = path.join(backupDir, filename);
    
    // Save as JSON with pretty formatting
    fs.writeFileSync(backupPath, JSON.stringify(documents, null, 2), 'utf8');
    
    console.log(`✅ Respaldo JSON creado: ${filename}`);
    console.log(`   Ubicación: ${backupPath}`);
    return backupPath;
    
  } catch (error) {
    console.error(`❌ Error creando respaldo de ${collectionName}:`, error.message);
    throw error;
  }
}

/**
 * Creates both Excel and JSON backups of inscriptos
 * Useful for comprehensive backups before destructive operations
 * @param {Object} InscriptoModel - Mongoose model for Inscripto
 * @param {Object} filter - Optional filter for which inscriptos to backup (default: all)
 * @returns {Object} Object with paths to both backup files
 */
async function createFullInscriptosBackup(InscriptoModel, filter = {}) {
  console.log('📦 Creando respaldo completo de inscriptos...');
  
  const excelPath = await backupInscriptosToExcel(InscriptoModel, filter);
  const jsonPath = await backupCollectionToJSON(InscriptoModel, 'inscriptos', filter);
  
  return {
    excel: excelPath,
    json: jsonPath
  };
}

/**
 * Wrapper function that checks if there's existing data before backing up
 * This is useful for migrations that should only backup if there's data to backup
 * @param {Function} backupFunction - The backup function to call
 * @returns {Promise<any>} Result of the backup function
 */
async function backupIfDataExists(backupFunction) {
  try {
    return await backupFunction();
  } catch (error) {
    console.warn('⚠️  No se pudo crear el respaldo, pero continuando con la migración...');
    console.warn('   Error:', error.message);
    return null;
  }
}

module.exports = {
  ensureBackupDirectory,
  getTimestampedFilename,
  backupInscriptosToExcel,
  backupCollectionToJSON,
  createFullInscriptosBackup,
  backupIfDataExists
};


