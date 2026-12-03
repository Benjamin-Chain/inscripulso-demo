const mongoose = require('mongoose');

const SorteoStateSchema = new mongoose.Schema({
  isActive: {
    type: Boolean,
    default: false
  },
  currentStage: {
    type: String,
    enum: ['hermanos_primaria', 'comun', 'suplentes', null],
    default: null
  },
  currentIndex: {
    type: Number,
    default: 0
  },
  startedAt: {
    type: Date,
    default: null
  },
  participantes: {
    hermanosPrimaria: [{
      type: mongoose.Schema.Types.Mixed
    }],
    gruposHermanos: [{
      type: mongoose.Schema.Types.Mixed
    }],
    comunes: [{
      type: mongoose.Schema.Types.Mixed
    }]
  },
  selectedParticipantes: [{
    numeroInscripcion: {
      type: Number,
      required: true
    },
    nombreCompleto: {
      type: String,
      required: true
    },
    sexo: {
      type: String,
      required: true
    },
    selectedAt: {
      type: Date,
      required: true
    }
  }],
  // IMPORTANTE: "config" y "suplentes" faltaban en este schema. Como
  // Mongoose por default usa modo estricto, cualquier campo que no esté
  // declarado acá se descarta EN SILENCIO al guardar (findOneAndUpdate con
  // upsert). Eso significaba que los cupos de sorteo vigentes y los
  // suplentes ya elegidos nunca se persistían realmente en MongoDB, solo
  // quedaban en la variable en memoria del proceso. Si el server se
  // reiniciaba (o, a partir de este cambio, en cada request a /next y
  // /confirm que ahora siempre recargan desde la base) esos datos se
  // perdían. Se agregan explícitamente para que se guarden de verdad.
  config: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  suplentes: {
    varones: [{ type: mongoose.Schema.Types.Mixed }],
    nenas: [{ type: mongoose.Schema.Types.Mixed }]
  },
  disponibles: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  }
}, {
  timestamps: true
});

// Ensure only one active sorteo state
SorteoStateSchema.index({ isActive: 1 }, { unique: true, partialFilterExpression: { isActive: true } });

// Method to get safe object
SorteoStateSchema.methods.toSafeObject = function() {
  const obj = this.toObject();
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('SorteoState', SorteoStateSchema);
