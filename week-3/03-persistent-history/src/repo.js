export function makeTitle(prompt) {
  return prompt.trim().replace(/\s+/g, ' ').slice(0, 100);
}

export function createRepo({ Conversation, Message }) {
  return {
    async history(id) {
      return Message.find({ conversationId: id }, { role: 1, content: 1, _id: 0 })
        .sort({ createdAt: 1, _id: 1 })
        .lean();
    },

    async saveTurn(id, prompt, answer) {
      const now = Date.now();
      await Conversation.updateOne(
        { _id: id },
        { $setOnInsert: { title: makeTitle(prompt), createdAt: new Date(now) }, $set: { updatedAt: new Date(now) } },
        { upsert: true },
      );
      await Message.insertMany(
        [
          { conversationId: id, role: 'user', content: prompt, createdAt: new Date(now) },
          { conversationId: id, role: 'assistant', content: answer, createdAt: new Date(now + 1) },
        ],
        { ordered: true },
      );
    },

    async list() {
      return Conversation.find({}, { title: 1, createdAt: 1, updatedAt: 1 }).sort({ updatedAt: -1 }).lean();
    },

    async exists(id) {
      return (await Conversation.exists({ _id: id })) !== null;
    },

    async messages(id) {
      return Message.find({ conversationId: id }, { role: 1, content: 1, createdAt: 1 })
        .sort({ createdAt: 1, _id: 1 })
        .lean();
    },
  };
}
