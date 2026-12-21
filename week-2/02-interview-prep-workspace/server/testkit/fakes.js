let counter = 0;
const nextId = () => (++counter).toString(16).padStart(24, '0');

export function fakeCollection(options = {}) {
  const rows = [];
  const api = {
    rows,
    failWrites: false,
    async create(doc) {
      if (options.failCreate?.() || api.failWrites) throw new Error('db down');
      const row = { _id: nextId(), createdAt: new Date(Date.now() + rows.length), ...doc };
      rows.push(row);
      return row;
    },
    async findById(id) {
      return rows.find((r) => r._id === id) ?? null;
    },
    find(filter = {}) {
      const match = rows.filter((r) => Object.entries(filter).every(([k, v]) => String(r[k]) === String(v)));
      const chain = {
        sort: () => chain,
        lean: async () => [...match].reverse(),
      };
      return chain;
    },
  };
  return api;
}

export function fakeAi({ questions = '1. What is a closure?', feedback = 'Correctness: ok', fail = false } = {}) {
  const calls = { questions: 0, evaluate: 0 };
  return {
    calls,
    generateQuestions: async () => {
      calls.questions++;
      if (fail) throw Object.assign(new Error('provider'), { isAi: true });
      return questions;
    },
    evaluateAnswer: async () => {
      calls.evaluate++;
      if (fail) throw Object.assign(new Error('provider'), { isAi: true });
      return feedback;
    },
  };
}
