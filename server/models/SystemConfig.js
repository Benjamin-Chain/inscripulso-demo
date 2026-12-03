const mongoose = require('mongoose');

// Valores por default: son exactamente los que estaban hardcodeados en el
// código antes de este cambio, para no alterar ningún comportamiento
// existente al desplegar esta migración.
const DEFAULT_ESTRATO_LIMITS = {
  1: 19706,
  2: 35696,
  3: 50623,
  4: 65550,
  5: 80477,
  6: 95404
  // 7+ integrantes: sin límite (estrato siempre "normal")
};

const DEFAULT_SORTEO_CONFIG = {
  maxSorteadosPrincipales: 100,
  maxVaronesPrincipales: 50,
  maxNenasPrincipales: 50,
  maxSuplentesVarones: 10,
  maxSuplentesNenas: 10
};

// OJO: estos valores replican el comportamiento ACTUAL del código
// (DatosPersonalesCard.jsx: minDate = currentYear-8, maxDate = currentYear-4),
// que en la práctica permite hasta ~8 años, no 7. El comentario original en
// ese componente decía "ages 5-12" pero ni siquiera coincidía con el cálculo
// real (ver PLAN_MEJORAS_CODIGO.md). Se deja el default en 8 a propósito
// para no cambiar el comportamiento existente al desplegar esta migración;
// si la regla real de negocio es "máximo 7 años", hay que ajustarlo desde
// el panel de Admin -> Configuración apenas se despliegue.
const DEFAULT_EDAD_CONFIG = {
  edadMinima: 4,
  edadMaxima: 8
};

// Fecha y hora del sorteo que se muestra al finalizar una inscripción. El
// default replica el valor que estaba escrito a mano en el modal de
// "Inscripción Finalizada" (viernes 23 de octubre de 2026, 15:30, hora de
// Uruguay = UTC-3). Se guarda como instante UTC; el panel de Admin lo edita
// en la hora local del navegador.
const DEFAULT_FECHA_SORTEO = new Date('2026-10-23T15:30:00-03:00');

const historialEntrySchema = new mongoose.Schema({
  seccion: {
    type: String,
    required: true,
    enum: ['estratoLimits', 'sorteoConfig', 'edadConfig', 'anioActivo', 'fechaSorteo']
  },
  campo: {
    type: String,
    required: true
  },
  valorAnterior: mongoose.Schema.Types.Mixed,
  valorNuevo: mongoose.Schema.Types.Mixed,
  modificadoPor: {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    username: String
  },
  fecha: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const systemConfigSchema = new mongoose.Schema({
  // Usamos un id fijo para garantizar que exista un único documento de
  // configuración en toda la colección.
  singletonKey: {
    type: String,
    required: true,
    unique: true,
    default: 'system-config'
  },
  estratoLimits: {
    type: Object,
    default: () => ({ ...DEFAULT_ESTRATO_LIMITS })
  },
  sorteoConfig: {
    type: Object,
    default: () => ({ ...DEFAULT_SORTEO_CONFIG })
  },
  edadConfig: {
    type: Object,
    default: () => ({ ...DEFAULT_EDAD_CONFIG })
  },
  // Año de inscripción "activo": determina en qué colección (inscriptos_<anio>)
  // se crean las inscripciones nuevas y qué año ve el listado por defecto.
  // Los años anteriores no se borran: quedan archivados en su propia
  // colección y son accesibles vía ?anio=YYYY (solo administradores).
  // Default: año actual + 1, porque históricamente las inscripciones son
  // para el ciclo lectivo del año siguiente.
  anioActivo: {
    type: Number,
    default: () => new Date().getFullYear() + 1
  },
  // Fecha y hora del sorteo (null = todavía sin definir).
  fechaSorteo: {
    type: Date,
    default: () => new Date(DEFAULT_FECHA_SORTEO)
  },
  historial: {
    type: [historialEntrySchema],
    default: []
  }
}, {
  timestamps: true
});

// Devuelve (o crea si no existe) el único documento de configuración.
systemConfigSchema.statics.getSingleton = async function() {
  let config = await this.findOne({ singletonKey: 'system-config' });
  if (!config) {
    config = await this.create({ singletonKey: 'system-config' });
  }
  return config;
};

module.exports = mongoose.model('SystemConfig', systemConfigSchema);
module.exports.DEFAULT_ESTRATO_LIMITS = DEFAULT_ESTRATO_LIMITS;
module.exports.DEFAULT_SORTEO_CONFIG = DEFAULT_SORTEO_CONFIG;
module.exports.DEFAULT_EDAD_CONFIG = DEFAULT_EDAD_CONFIG;
module.exports.DEFAULT_FECHA_SORTEO = DEFAULT_FECHA_SORTEO;
