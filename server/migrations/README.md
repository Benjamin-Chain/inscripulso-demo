# 🔄 Sistema de Migraciones

Este directorio contiene scripts para migrar la base de datos cuando se realizan cambios en el esquema.

## 📋 Tabla de Contenidos

- [Scripts Disponibles](#scripts-disponibles)
- [Sistema Automático de Respaldos](#-sistema-automático-de-respaldos)
- [Crear Nueva Migración](#crear-nueva-migración)
- [Casos de Uso Comunes](#casos-de-uso-comunes)
- [Backup y Restauración](#backup-y-restauración)
- [Mejores Prácticas](#mejores-prácticas)

---

## Scripts Disponibles

### Migraciones actuales:

#### `add-numero-inscripcion.js` - Reiniciar con numeroInscripcion
- ⚠️ **DESTRUCTIVO**: Elimina todas las inscripciones
- Crea índices para `numeroInscripcion`
- **Uso:** Desarrollo/testing

#### `migrate-numero-inscripcion.js` - Agregar numeroInscripcion (SEGURO)
- ✅ **SEGURO**: Mantiene todas las inscripciones
- Asigna números secuenciales a registros existentes
- **Uso:** Producción

#### `fix-boolean-fields.js` - Corregir campos booleanos
- Convierte strings a valores booleanos verdaderos
- Útil después de importar datos de JSON

### Ejecutar una migración:

```bash
cd server
node migrations/nombre-migracion.js
```

---

## 📦 Sistema Automático de Respaldos

El sistema ahora cuenta con **respaldo automático en Excel** antes de cualquier operación destructiva. Los respaldos se guardan en el directorio `backups/` con timestamp.

### ✨ Características

- ✅ **Respaldo automático** antes de eliminar datos
- ✅ **Formato Excel** (.xlsx) para inscriptos
- ✅ **Formato JSON** para otras colecciones
- ✅ **Timestamp automático** en nombres de archivo
- ✅ **Verificación de datos** antes de respaldar
- ✅ **Fácil integración** en migraciones

### 🔧 Uso en Migraciones

El template de migración incluye utilidades de respaldo listas para usar:

```javascript
// Import backup utilities (ya incluido en migration-template.js)
const {
  backupInscriptosToExcel,
  backupCollectionToJSON,
  createFullInscriptosBackup,
  backupIfDataExists
} = require('../utils/backupHelper');

// En tu función de migración:

// Opción A: Respaldar todos los inscriptos a Excel (RECOMENDADO para eliminaciones)
await backupInscriptosToExcel(Inscripto);

// Opción B: Respaldar a JSON únicamente
await backupCollectionToJSON(Inscripto, 'inscriptos');

// Opción C: Respaldo completo (Excel + JSON)
await createFullInscriptosBackup(Inscripto);

// Opción D: Respaldar inscriptos filtrados
await backupInscriptosToExcel(Inscripto, { estado: 'pendiente' });

// Opción E: Respaldar otras colecciones (ej: usuarios sin contraseñas)
await backupCollectionToJSON(User, 'users', {}, '-password');
```

### 📁 Estructura de Respaldos

Los respaldos se guardan automáticamente en:

```
server/
  backups/
    inscriptos_backup_2025-10-15_14-30-00.xlsx
    inscriptos_backup_2025-10-15_14-30-00.json
    users_backup_2025-10-15_14-30-00.json
```

**Formato del nombre:** `[tipo]_backup_[fecha]_[hora].[extensión]`

### 🚀 Respaldo Automático en migrate-data.js

El script principal de migración (`migrate-data.js`) ahora **respalda automáticamente** antes de eliminar datos:

```bash
node migrate-data.js
```

**Salida esperada:**
```
🔄 Conectando a MongoDB...
✅ Conectado a MongoDB
📥 Migrando usuarios...
📦 Creando respaldo de 5 usuarios en JSON...
✅ Respaldo JSON creado: users_backup_2025-10-15_14-30-00.json
   Ubicación: C:\...\server\backups\users_backup_2025-10-15_14-30-00.json
🗑️ Usuarios existentes eliminados
...
📥 Migrando inscriptos...
📦 Creando respaldo de 150 inscriptos en Excel...
✅ Respaldo Excel creado: inscriptos_backup_2025-10-15_14-30-00.xlsx
   Ubicación: C:\...\server\backups\inscriptos_backup_2025-10-15_14-30-00.xlsx
🗑️ Inscriptos existentes eliminados
...
```

### 💡 Ejemplo Completo de Migración con Respaldo

```javascript
/**
 * Migration: Remove inactive inscriptos
 * Date: 2025-10-15
 * Description: Removes inscriptos marked as inactive
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const Inscripto = require('../models/Inscripto');
const { backupInscriptosToExcel } = require('../utils/backupHelper');

async function runMigration() {
  try {
    console.log('🔄 Starting migration: Remove Inactive Inscriptos');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // STEP 1: Create backup BEFORE deleting
    console.log('📦 Creating backup before deletion...');
    await backupInscriptosToExcel(Inscripto, { estado: 'inactivo' });
    
    // STEP 2: Now it's safe to delete
    console.log('🗑️ Deleting inactive inscriptos...');
    const result = await Inscripto.deleteMany({ estado: 'inactivo' });
    
    console.log(`✅ Deleted ${result.deletedCount} inactive inscriptos`);
    console.log('📁 Backup saved in backups/ directory');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
}

runMigration();
```

### 🔍 Funciones Disponibles

#### `backupInscriptosToExcel(Model, filter?)`
Crea un respaldo en Excel de inscriptos.
- **Params:** 
  - `Model`: Modelo de Mongoose (Inscripto)
  - `filter`: (Opcional) Filtro para seleccionar inscriptos específicos
- **Returns:** Ruta al archivo .xlsx creado, o `null` si no hay datos
- **Ejemplo:** `await backupInscriptosToExcel(Inscripto, { ci: { $exists: true } })`

#### `backupCollectionToJSON(Model, collectionName, filter?, select?)`
Crea un respaldo en JSON de cualquier colección.
- **Params:**
  - `Model`: Modelo de Mongoose
  - `collectionName`: Nombre para el archivo (ej: 'users', 'inscriptos')
  - `filter`: (Opcional) Filtro MongoDB
  - `select`: (Opcional) Campos a incluir/excluir (ej: '-password')
- **Returns:** Ruta al archivo .json creado, o `null` si no hay datos
- **Ejemplo:** `await backupCollectionToJSON(User, 'users', {}, '-password')`

#### `createFullInscriptosBackup(Model, filter?)`
Crea respaldo completo (Excel + JSON).
- **Params:**
  - `Model`: Modelo de Mongoose (Inscripto)
  - `filter`: (Opcional) Filtro para seleccionar inscriptos específicos
- **Returns:** Objeto con rutas `{ excel: '...', json: '...' }`
- **Ejemplo:** `const backup = await createFullInscriptosBackup(Inscripto)`

---

## Crear Nueva Migración

### 1. Copiar el template

```bash
cd server/migrations
cp migration-template.js nombre-descriptivo.js
```

### 2. Editar la migración

Abre `nombre-descriptivo.js` y modifica la función `runMigration()`:

```javascript
async function runMigration() {
  try {
    console.log('🔄 Starting migration: [TU DESCRIPCIÓN]');
    
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // TU LÓGICA DE MIGRACIÓN AQUÍ
    
    console.log('✅ Migration completed!');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
}
```

### 3. Agregar script al package.json

En `server/package.json`:

```json
"scripts": {
  "migrate:nombre": "node migrations/nombre-descriptivo.js"
}
```

### 4. Ejecutar

```bash
npm run migrate:nombre
```

---

## Casos de Uso Comunes

### 🆕 Agregar un nuevo campo

```javascript
// Agregar campo con valor por defecto
await Inscripto.updateMany(
  { nuevoCampo: { $exists: false } },
  { $set: { nuevoCampo: 'valor_default' } }
);

console.log('✅ Campo "nuevoCampo" agregado');
```

### 🗑️ Eliminar un campo (dropear columna)

```javascript
// Eliminar campo obsoleto
const result = await Inscripto.updateMany(
  {},
  { $unset: { campoObsoleto: "" } }
);

console.log(`✅ Campo "campoObsoleto" eliminado de ${result.modifiedCount} documentos`);
```

### 📑 Crear índices

```javascript
// Índice simple
await Inscripto.collection.createIndex({ campo: 1 });

// Índice único
await Inscripto.collection.createIndex(
  { email: 1 }, 
  { unique: true, sparse: true }
);

// Índice compuesto
await Inscripto.collection.createIndex({ 
  campo1: 1, 
  campo2: -1 
});

// Índice de texto (para búsqueda)
await Inscripto.collection.createIndex({
  nombre: 'text',
  apellido: 'text'
});

console.log('✅ Índices creados');
```

### 🔄 Transformar datos existentes

```javascript
// Convertir string a número
const inscriptos = await Inscripto.find({ edad: { $type: 'string' } });

for (const inscripto of inscriptos) {
  await Inscripto.updateOne(
    { _id: inscripto._id },
    { $set: { edad: parseInt(inscripto.edad) } }
  );
}

console.log(`✅ Convertidos ${inscriptos.length} registros`);
```

### 📝 Renombrar un campo

```javascript
// Renombrar campo
await Inscripto.updateMany(
  {},
  { $rename: { "nombreViejo": "nombreNuevo" } }
);

console.log('✅ Campo renombrado');
```

### 🔢 Agregar campo con valor calculado

```javascript
// Agregar campo calculado basado en otros campos
const inscriptos = await Inscripto.find({ nombreCompleto: { $exists: false } });

for (const inscripto of inscriptos) {
  const nombreCompleto = `${inscripto.nombre} ${inscripto.apellido}`;
  await Inscripto.updateOne(
    { _id: inscripto._id },
    { $set: { nombreCompleto } }
  );
}

console.log(`✅ Campo calculado agregado a ${inscriptos.length} registros`);
```

### 🗄️ Migrar datos entre colecciones

```javascript
// Copiar datos de una colección a otra
const oldData = await OldModel.find({});

for (const item of oldData) {
  await NewModel.create({
    campoNuevo: item.campoViejo,
    // mapear campos según sea necesario
  });
}

console.log(`✅ Migrados ${oldData.length} registros`);
```

---

## Requisitos

- ✅ El archivo `.env` debe estar configurado con `MONGODB_URI`
- ✅ El servidor NO debe estar corriendo durante la migración
- ✅ Se recomienda hacer un backup antes de ejecutar cualquier migración

---

## Backup y Restauración

### 💾 Hacer Backup (SIEMPRE antes de migraciones)

#### MongoDB Atlas (Nuestro caso):

**Opción 1: Backup automático de Atlas**
1. Ir a MongoDB Atlas Dashboard
2. Seleccionar tu cluster
3. Tab "Backups" 
4. Click en "Take Snapshot Now"

**Opción 2: Exportar con mongodump**
```bash
# Instalar MongoDB Database Tools primero
# https://www.mongodb.com/try/download/database-tools

mongodump --uri="mongodb+srv://usuario:password@cluster.mongodb.net/inscripciones" \
  --out=./backup-$(date +%Y%m%d-%H%M%S)
```

**Opción 3: Exportar como JSON (más simple)**
```bash
cd server
node -e "
const mongoose = require('mongoose');
const fs = require('fs');
require('dotenv').config();
const Inscripto = require('./models/Inscripto');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const data = await Inscripto.find({});
  fs.writeFileSync('backup-inscriptos-' + Date.now() + '.json', JSON.stringify(data, null, 2));
  console.log('✅ Backup creado');
  process.exit(0);
});
"
```

#### MongoDB Local:

```bash
mongodump --db inscripciones --out ./backup-$(date +%Y%m%d-%H%M%S)
```

### 🔄 Restaurar desde Backup

#### Desde mongodump:

```bash
mongorestore --uri="mongodb+srv://usuario:password@cluster.mongodb.net/inscripciones" \
  --drop \
  ./backup-YYYYMMDD-HHMMSS
```

#### Desde JSON:

```javascript
// restaurar-backup.js
const mongoose = require('mongoose');
const fs = require('fs');
require('dotenv').config();
const Inscripto = require('./models/Inscripto');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const data = JSON.parse(fs.readFileSync('backup-inscriptos-TIMESTAMP.json'));
  
  // Opcional: limpiar colección primero
  await Inscripto.deleteMany({});
  
  await Inscripto.insertMany(data);
  console.log(`✅ Restaurados ${data.length} registros`);
  process.exit(0);
});
```

---

## Verificar la Migración

Después de ejecutar una migración:

### 1. Verificar en la terminal

La migración debe mostrar:
- ✅ Mensajes de éxito
- 📊 Cantidad de registros afectados
- ℹ️ Resumen de cambios

### 2. Verificar en MongoDB Atlas

1. Ir a MongoDB Atlas Dashboard
2. Browse Collections → inscripciones
3. Ver la estructura de documentos
4. Verificar que los campos estén correctos

### 3. Verificar con el servidor

```bash
# Iniciar el servidor
cd server
npm start

# En otra terminal, probar la API
curl http://localhost:3001/api/inscriptos
```

### 4. Verificar en la aplicación

1. Abrir la aplicación web
2. Ir al panel de administración
3. Verificar que los datos se muestren correctamente
4. Crear un nuevo registro de prueba
5. Verificar que el nuevo registro tenga los campos correctos

---

## Mejores Prácticas

### ✅ DO (Hacer):

- **Hacer backup** antes de CADA migración en producción
- **Probar en desarrollo** primero
- **Detener el servidor** antes de migrar
- **Usar transacciones** cuando sea posible (MongoDB 4.0+)
- **Logging detallado** de cada paso
- **Validar datos** después de la migración
- **Nombrar descriptivamente** los archivos: `add-campo-fecha.js`, `remove-campo-legacy.js`
- **Documentar** qué hace cada migración en el comentario del archivo
- **Incluir rollback** si es posible

### ❌ DON'T (No hacer):

- **Nunca migrar sin backup**
- **No ejecutar con el servidor corriendo**
- **No hacer migraciones destructivas en producción** sin confirmar
- **No modificar migraciones ya ejecutadas** (crear una nueva en su lugar)
- **No asumir que funcionará** sin probar primero
- **No ignorar errores** - siempre manejar con try-catch

### 📝 Template de Migración Completa

```javascript
/**
 * Migration: [NOMBRE DESCRIPTIVO]
 * Date: [FECHA]
 * Description: [QUÉ HACE ESTA MIGRACIÓN]
 * 
 * Changes:
 * - [CAMBIO 1]
 * - [CAMBIO 2]
 * 
 * Rollback: [CÓMO REVERTIR SI ES NECESARIO]
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const Inscripto = require('../models/Inscripto');
// const User = require('../models/User'); // si es necesario

async function runMigration() {
  try {
    console.log('🔄 Starting migration: [NOMBRE]');
    console.log('📡 Connecting to MongoDB...');
    
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // ====================================
    // PASO 1: Contar registros afectados
    // ====================================
    const count = await Inscripto.countDocuments({ /* condición */ });
    console.log(`📊 Found ${count} document(s) to migrate`);

    if (count === 0) {
      console.log('ℹ️  No documents to migrate');
      return;
    }

    // ====================================
    // PASO 2: Ejecutar migración
    // ====================================
    console.log('🔧 Executing migration...');
    
    // TU LÓGICA AQUÍ
    const result = await Inscripto.updateMany(
      { /* query */ },
      { /* update */ }
    );
    
    console.log(`✅ Modified ${result.modifiedCount} document(s)`);

    // ====================================
    // PASO 3: Crear índices si es necesario
    // ====================================
    console.log('🔧 Creating indexes...');
    await Inscripto.collection.createIndex({ /* campo: 1 */ });
    console.log('✅ Indexes created');

    // ====================================
    // RESUMEN
    // ====================================
    console.log('');
    console.log('✅ Migration completed successfully!');
    console.log('');
    console.log('Summary:');
    console.log(`- ${result.modifiedCount} document(s) updated`);
    console.log('- [OTROS CAMBIOS]');
    console.log('');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('👋 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run migration
runMigration();
```

---

## 🆘 Troubleshooting

### Error: "Cannot connect to MongoDB"
- Verificar que `.env` tenga `MONGODB_URI` correcto
- Verificar que tu IP esté en MongoDB Atlas Network Access
- Verificar conexión a internet

### Error: "E11000 duplicate key error"
- Hay un índice único que está siendo violado
- Revisar los datos antes de crear índices únicos
- Limpiar duplicados primero

### Error: "Server running, cannot migrate"
- Detener el servidor antes de migrar
- Usar `lsof -i :3001` para ver si hay procesos corriendo

### La migración se colgó
- Verificar los logs de MongoDB Atlas
- Puede haber un timeout de red
- Para operaciones muy largas, considerar usar batches

---

## 📚 Referencias

- [MongoDB Update Operators](https://docs.mongodb.com/manual/reference/operator/update/)
- [MongoDB Indexes](https://docs.mongodb.com/manual/indexes/)
- [Mongoose Migrations](https://mongoosejs.com/docs/migrating_to_6.html)
- [MongoDB Database Tools](https://www.mongodb.com/try/download/database-tools)

