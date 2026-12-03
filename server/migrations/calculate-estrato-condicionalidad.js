/**
 * Migration: Calculate estratoSocioeconomico and estadoCondicional for existing records
 * 
 * This migration calculates and sets the estrato socioeconómico and condicionalidad
 * for all existing inscripciones based on income limits and social benefits.
 * Se puede volver a correr para reclasificar registros con la regla vigente.
 * 
 * Rules (ver Inscripto.calculateEstratoYCondicionalidad):
 * - Estrato 'normal': Income EXCEEDS the limit (and no social benefits)
 * - Estrato 'bajo': Income within the limit, no limit (7+), or receives Plan de
 *   Equidad / Tarjeta Uruguay Social
 * - Condicional: TRUE only if income exceeds the limit. Plan de Equidad and TUS
 *   imply estrato bajo, so they are never conditional. Asignación Familiar is
 *   informational only and does not affect the result.
 */

const mongoose = require('mongoose');
const Inscripto = require('../models/Inscripto');
const fs = require('fs').promises;
const path = require('path');

// Connection string - adjust if needed
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/inscripciones';

async function backupData() {
    console.log('📦 Creating backup before migration...');
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(__dirname, '../backups');
    const backupFile = path.join(backupDir, `pre-estrato-migration-${timestamp}.json`);
    
    try {
        await fs.mkdir(backupDir, { recursive: true });
    } catch (err) {
        // Directory already exists, ignore
    }
    
    const allInscriptos = await Inscripto.find({}).lean();
    await fs.writeFile(backupFile, JSON.stringify(allInscriptos, null, 2));
    
    console.log(`✅ Backup created: ${backupFile}`);
    console.log(`   Total records backed up: ${allInscriptos.length}`);
    
    return backupFile;
}

async function migrate() {
    console.log('🚀 Starting migration: Calculate Estrato and Condicionalidad');
    console.log('=' .repeat(60));
    
    try {
        // Connect to MongoDB
        await mongoose.connect(MONGODB_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true
        });
        console.log('✅ Connected to MongoDB');
        
        // Create backup
        await backupData();
        
        // Get all inscriptos
        const inscriptos = await Inscripto.find({});
        console.log(`\n📊 Found ${inscriptos.length} inscripciones to process`);
        
        let updatedCount = 0;
        let errorCount = 0;
        let stats = {
            estratoBajo: 0,
            estratoNormal: 0,
            condicionalPorIngresos: 0,
            noCondicional: 0
        };
        
        console.log('\n🔄 Processing inscripciones...\n');
        
        for (const inscripto of inscriptos) {
            try {
                // Calculate using the model method
                const result = inscripto.calculateEstratoYCondicionalidad();
                
                // Save the updated document
                await inscripto.save();
                
                updatedCount++;
                
                // Update statistics
                if (result.estratoSocioeconomico === 'bajo') {
                    stats.estratoBajo++;
                } else {
                    stats.estratoNormal++;
                }
                
                if (result.estadoCondicional) {
                    stats.condicionalPorIngresos++;
                } else {
                    stats.noCondicional++;
                }
                
                // Log progress every 100 records
                if (updatedCount % 100 === 0) {
                    console.log(`   Processed: ${updatedCount}/${inscriptos.length}`);
                }
                
            } catch (err) {
                errorCount++;
                console.error(`❌ Error processing inscripto ${inscripto._id}:`, err.message);
            }
        }
        
        console.log('\n' + '='.repeat(60));
        console.log('✅ Migration completed!');
        console.log('='.repeat(60));
        console.log('\n📊 Statistics:');
        console.log(`   Total processed: ${updatedCount}`);
        console.log(`   Errors: ${errorCount}`);
        console.log('\n🏷️  Estratificación:');
        console.log(`   Estrato Bajo: ${stats.estratoBajo} (${((stats.estratoBajo/updatedCount)*100).toFixed(1)}%)`);
        console.log(`   Estrato Normal: ${stats.estratoNormal} (${((stats.estratoNormal/updatedCount)*100).toFixed(1)}%)`);
        console.log('\n⚠️  Condicionalidad:');
        console.log(`   Condicional (ingresos superan el límite): ${stats.condicionalPorIngresos}`);
        console.log(`   No Condicional: ${stats.noCondicional}`);
        console.log('');
        
    } catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    } finally {
        await mongoose.connection.close();
        console.log('👋 Disconnected from MongoDB');
    }
}

// Run migration if executed directly
if (require.main === module) {
    migrate()
        .then(() => {
            console.log('\n✨ Migration finished successfully');
            process.exit(0);
        })
        .catch(err => {
            console.error('\n💥 Migration failed:', err);
            process.exit(1);
        });
}

module.exports = migrate;

