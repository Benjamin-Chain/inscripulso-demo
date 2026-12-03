const mongoose = require('mongoose');

const SorteoHistorySchema = new mongoose.Schema({
  sorteoId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  startedAt: {
    type: Date,
    required: true
  },
  endedAt: {
    type: Date,
    required: true
  },
  totalParticipants: {
    type: Number,
    required: true,
    default: 0
  },
  selectedParticipants: [{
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
  statistics: {
    hermanosPrimaria: {
      type: Number,
      default: 0
    },
    gruposHermanos: {
      type: Number,
      default: 0
    },
    comunes: {
      type: Number,
      default: 0
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for better query performance
SorteoHistorySchema.index({ createdAt: -1 });
SorteoHistorySchema.index({ startedAt: -1 });

// Method to get safe object without sensitive data
SorteoHistorySchema.methods.toSafeObject = function() {
  const obj = this.toObject();
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('SorteoHistory', SorteoHistorySchema);
