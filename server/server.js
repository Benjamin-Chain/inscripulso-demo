const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const inscriptosRoutes = require('./routes/inscriptos');
const sorteoRoutes = require('./routes/sorteo');
const configRoutes = require('./routes/config');
const migrationRoutes = require('./routes/migration');
const metricasRoutes = require('./routes/metricas');
const geocodeRoutes = require('./routes/geocode');

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Conectar a MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ Conectado a MongoDB exitosamente');
  })
  .catch((error) => {
    console.error('❌ Error conectando a MongoDB:', error);
    process.exit(1);
  });

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/inscriptos', inscriptosRoutes);
app.use('/api/sorteo', sorteoRoutes);
app.use('/api/config', configRoutes);
app.use('/api/migration', migrationRoutes);
app.use('/api/metricas', metricasRoutes);
app.use('/api/geocode', geocodeRoutes);

// Servir archivos estáticos del frontend React
const frontendPath = process.env.FRONTEND_BUILD_PATH
  ? path.resolve(process.env.FRONTEND_BUILD_PATH)
  : path.resolve(__dirname, '../frontend/build');
// El index.html nunca se cachea: referencia a los bundles con hash del último deploy.
// Si el navegador se queda con una copia vieja, pide un main.<hash>.js que ya no existe.
const sendIndex = (res) => {
  res.set('Cache-Control', 'no-store');
  res.sendFile(path.resolve(frontendPath, 'index.html'), { etag: false, lastModified: false });
};

app.get(['/', '/index.html'], (req, res) => sendIndex(res));

// Los archivos de /static llevan hash en el nombre, se pueden cachear indefinidamente
app.use('/static', express.static(path.join(frontendPath, 'static'), {
  immutable: true,
  maxAge: '1y'
}));
app.use(express.static(frontendPath, { index: false }));

// Manejar cualquier petición que no sea de API para servir el index.html de React (SPA routing)
app.use((req, res, next) => {
  // Si la ruta empieza con /api, pasar al siguiente middleware
  if (req.path.startsWith('/api')) {
    return next();
  }
  // Un archivo inexistente (.js, .css, .png...) debe dar 404, no el HTML de la app
  if (path.extname(req.path)) {
    return res.status(404).end();
  }
  // Si no es una ruta de API, servir el index.html de React
  sendIndex(res);
});

// Función para obtener la IP local
function getLocalIP() {
  const os = require('os');
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

// Iniciar servidor
app.listen(port, '0.0.0.0', () => {
  const localIP = getLocalIP();
  console.log(`🚀 Servidor corriendo en:`);
  console.log(`   - Local:   http://localhost:${port}`);
  console.log(`   - Red:     http://${localIP}:${port}`);
  console.log(`📱 Frontend React servido desde: ${frontendPath}`);
  console.log(`🌐 Accesible desde otros dispositivos en la red`);
  console.log(`🗄️ Base de datos: MongoDB`);
});