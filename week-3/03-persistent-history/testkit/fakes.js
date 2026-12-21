let counter = 0;
const nextId = () => String(++counter).padStart(24, '0');

function project(row, projection) {
  const keys = Object.keys(projection).filter((k) => projection[k] === 1);
  const out = {};
  for (const k of keys) out[k] = row[k];
  if (projection._id !== 0) out._id = row._id;
  return out;
}

export function fakeModels() {
  const conversations = [];
  const messages = [];
  const state = { failWrites: false, failReads: false };

  const Conversation = {
    async updateOne(filter, update) {
      if (state.failWrites) throw new Error('db down');
      let row = conversations.find((c) => c._id === filter._id);
      if (!row) {
        row = { _id: filter._id, title: update.$setOnInsert.title, createdAt: update.$setOnInsert.createdAt };
        conversations.push(row);
      }
      Object.assign(row, update.$set);
    },
    async exists(filter) {
      if (state.failReads) throw new Error('db down');
      return conversations.find((c) => c._id === filter._id) ? { _id: filter._id } : null;
    },
    find(filter, projection) {
      if (state.failReads) throw new Error('db down');
      let rows = [...conversations];
      const chain = {
        sort: (by) => {
          rows.sort((a, b) => (b.updatedAt - a.updatedAt) * (by.updatedAt === -1 ? 1 : -1));
          return chain;
        },
        lean: async () => rows.map((r) => project(r, projection)),
      };
      return chain;
    },
  };

  const Message = {
    async insertMany(docs) {
      if (state.failWrites) throw new Error('db down');
      for (const d of docs) messages.push({ _id: nextId(), ...d });
    },
    find(filter, projection) {
      if (state.failReads) throw new Error('db down');
      let rows = messages.filter((m) => m.conversationId === filter.conversationId);
      const chain = {
        sort: () => {
          rows = [...rows].sort((a, b) => a.createdAt - b.createdAt || (a._id < b._id ? -1 : 1));
          return chain;
        },
        lean: async () => rows.map((r) => project(r, projection)),
      };
      return chain;
    },
  };

  return { Conversation, Message, conversations, messages, state };
}

export function fakeLlm({ reply = 'ok', fail = false } = {}) {
  const seen = [];
  return {
    seen,
    invoke: async (input) => {
      seen.push(input);
      if (fail) throw new Error('provider down');
      return { content: typeof reply === 'function' ? reply(input) : reply };
    },
  };
}
