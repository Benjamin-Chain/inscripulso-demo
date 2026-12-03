const SystemConfig = require('../models/SystemConfig');

// Cache simple en memoria de la configuración del sistema (estrato, sorteo,
// edad). Se invalida cada vez que el admin guarda cambios desde el panel,
// así evitamos ir a Mongo en cada creación/edición de inscripto sin correr
// el riesgo de servir datos desactualizados después de un cambio.
let cachedConfig = null;

async function getConfig() {
  if (cachedConfig) {
    return cachedConfig;
  }

  const doc = await SystemConfig.getSingleton();
  cachedConfig = {
    estratoLimits: { ...doc.estratoLimits },
    sorteoConfig: { ...doc.sorteoConfig },
    edadConfig: { ...doc.edadConfig },
    anioActivo: doc.anioActivo,
    fechaSorteo: doc.fechaSorteo || null
  };
  return cachedConfig;
}

function invalidateConfig() {
  cachedConfig = null;
}

module.exports = { getConfig, invalidateConfig };
