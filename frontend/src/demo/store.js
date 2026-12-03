// Base de datos de la demo: un objeto en memoria que se guarda en localStorage.
// Imita lo mínimo de Mongoose que necesitan las rutas portadas: colecciones
// por año, contadores, configuración, usuarios y estado del sorteo.

import { crearDatosIniciales } from './seed';

const STORAGE_KEY = 'inscripulso-demo-v1';

let db = null;

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* sin almacenamiento: la demo funciona en memoria */
  }
  return crearDatosIniciales();
}

export function getDb() {
  if (!db) db = load();
  return db;
}

export function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    /* modo privado o cuota llena */
  }
}

export function resetDb() {
  db = crearDatosIniciales();
  persist();
}

export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

export const clone = (value) => JSON.parse(JSON.stringify(value));

// ── Configuración ────────────────────────────────────────
export function getConfig() {
  const { historial, ...config } = getDb().config;
  return clone(config);
}

// ── Inscripciones por año ────────────────────────────────
export function coleccion(anio) {
  const data = getDb();
  const key = String(anio);
  if (!data.inscriptos[key]) data.inscriptos[key] = [];
  return data.inscriptos[key];
}

export function nextSequence(anio) {
  const data = getDb();
  const key = `numeroInscripcion_${anio}`;
  data.counters[key] = (data.counters[key] || 0) + 1;
  return data.counters[key];
}

export function setSequence(anio, value) {
  getDb().counters[`numeroInscripcion_${anio}`] = value;
}

// Filtros estilo MongoDB: igualdad, $ne, $in, $exists.
export function matches(doc, filter = {}) {
  return Object.entries(filter).every(([field, cond]) => {
    const value = doc[field];
    if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
      if ('$ne' in cond) return value !== cond.$ne;
      if ('$in' in cond) return cond.$in.includes(value);
      if ('$exists' in cond) return (value !== undefined) === cond.$exists;
    }
    return value === cond;
  });
}

// Modelo mínimo para las rutas copiadas del servidor (sorteo): find().sort() y countDocuments().
export function getInscriptoModel(anio) {
  const withToObject = (doc) => ({ ...clone(doc), toObject: () => clone(doc) });
  return {
    find(filter) {
      const rows = coleccion(anio).filter((d) => matches(d, filter));
      return {
        sort(spec) {
          const [[field, dir]] = Object.entries(spec);
          const sorted = [...rows].sort((a, b) => (a[field] > b[field] ? dir : -dir));
          return Promise.resolve(sorted.map(withToObject));
        },
        then(resolve, reject) {
          return Promise.resolve(rows.map(withToObject)).then(resolve, reject);
        },
      };
    },
    countDocuments(filter) {
      return Promise.resolve(coleccion(anio).filter((d) => matches(d, filter)).length);
    },
  };
}
