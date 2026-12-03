// Versiones en memoria de los modelos SorteoState y SorteoHistory que usa la
// ruta del sorteo (routes/sorteo.js del servidor, portada en sorteoRoutes.js).

import { clone, getDb } from './store';

const withSafe = (doc) => ({ ...clone(doc), toSafeObject: () => clone(doc) });

export const SorteoState = {
  async findOne() {
    const state = getDb().sorteoState;
    return state && state.isActive ? withSafe(state) : null;
  },
  async findOneAndUpdate(_filter, state) {
    getDb().sorteoState = clone(state);
    return withSafe(state);
  },
  async deleteMany() {
    getDb().sorteoState = null;
  },
};

export class SorteoHistory {
  constructor(data) {
    this.data = { ...clone(data), createdAt: new Date().toISOString() };
  }

  async save() {
    getDb().sorteoHistory.unshift(this.data);
    return this;
  }

  toSafeObject() {
    return clone(this.data);
  }

  static find() {
    const rows = getDb().sorteoHistory.map(withSafe);
    const query = {
      sort: () => query,
      limit: (n) => Promise.resolve(rows.slice(0, n)),
      then: (resolve, reject) => Promise.resolve(rows).then(resolve, reject),
    };
    return query;
  }

  static async findOne({ sorteoId }) {
    const found = getDb().sorteoHistory.find((h) => h.sorteoId === sorteoId);
    return found ? withSafe(found) : null;
  }
}
