let counter = 0;
const nextId = () => (++counter).toString(16).padStart(24, '0');
const matches = (row, filter) => Object.entries(filter).every(([k, v]) => String(row[k]) === String(v));

export function fakeCollection() {
  const rows = [];
  const api = {
    rows,
    async create(doc) {
      const row = { _id: nextId(), createdAt: new Date(Date.now() + rows.length), updatedAt: new Date(), ...doc };
      rows.push(row);
      return row;
    },
    async findById(id) {
      return rows.find((r) => r._id === id) ?? null;
    },
    async findOneAndUpdate(filter, update) {
      const row = rows.find((r) => matches(r, filter));
      if (!row) return null;
      Object.assign(row, update);
      return row;
    },
    find(filter = {}) {
      const list = rows.filter((r) => matches(r, filter));
      const chain = { sort: () => chain, lean: async () => [...list].reverse() };
      return chain;
    },
  };
  return api;
}
