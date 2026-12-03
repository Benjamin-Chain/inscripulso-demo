const mongoose = require('mongoose');
require('dotenv').config();

async function testConnection() {
  try {
    console.log('🔄 Probando conexión a MongoDB...');
    console.log('📍 URI configurada:', process.env.MONGODB_URI ? 'Sí (URI presente)' : 'No (URI faltante)');
    
    // Verificar si la URI tiene la contraseña configurada
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      console.error('❌ MONGODB_URI no está configurada en .env');
      process.exit(1);
    }
    
    if (mongoUri.includes('<replace-with-your-password>')) {
      console.error('❌ Por favor, reemplaza <replace-with-your-password> con tu contraseña real en el archivo .env');
      console.log('📝 Edita el archivo .env y cambia esta línea:');
      console.log('   MONGODB_URI=mongodb+srv://doadmin:<replace-with-your-password>@...');
      console.log('   Por:');
      console.log('   MONGODB_URI=mongodb+srv://doadmin:TU_CONTRASEÑA_AQUI@...');
      process.exit(1);
    }
    
    console.log('🔐 Contraseña configurada: Sí');
    console.log('🌐 Intentando conectar...');
    
    // Configurar timeout más corto para pruebas
    const options = {
      serverSelectionTimeoutMS: 100000, // 10 segundos
      socketTimeoutMS: 100000,
    };
    
    await mongoose.connect(mongoUri, options);
    
    console.log('✅ ¡Conexión a MongoDB exitosa!');
    console.log('📊 Base de datos:', mongoose.connection.name);
    console.log('🏠 Host:', mongoose.connection.host);
    console.log('⚡ Estado:', mongoose.connection.readyState === 1 ? 'Conectado' : 'Desconectado');
    
    // Probar una operación simple
    console.log('🧪 Probando operación básica...');
    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('📁 Colecciones disponibles:', collections.map(c => c.name).join(', ') || 'Ninguna (base nueva)');
    
    console.log('🎉 ¡Prueba de conexión completada exitosamente!');
    
  } catch (error) {
    console.error('❌ Error de conexión a MongoDB:');
    console.error('📝 Detalles:', error.message);
    
    if (error.message.includes('authentication failed')) {
      console.error('🔐 Problema de autenticación - verifica usuario y contraseña');
    } else if (error.message.includes('ENOTFOUND') || error.message.includes('ECONNREFUSED')) {
      console.error('🌐 Problema de conectividad - verifica la URL y conexión a internet');
    } else if (error.message.includes('serverSelectionTimeoutMS')) {
      console.error('⏰ Timeout de conexión - el servidor no responde');
    }
    
    console.log('');
    console.log('💡 Posibles soluciones:');
    console.log('   1. Verifica que la contraseña en .env sea correcta');
    console.log('   2. Confirma que tienes acceso a internet');
    console.log('   3. Verifica que la URL de MongoDB sea correcta');
    console.log('   4. Confirma que la base de datos esté activa en Digital Ocean');
    
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Desconectado de MongoDB');
  }
}

// Ejecutar test
if (require.main === module) {
  testConnection();
}

module.exports = testConnection;
