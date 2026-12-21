export function fakeAgent(answer, record = []) {
  return {
    invoke: async (input) => {
      record.push(input);
      if (answer instanceof Error) throw answer;
      return {
        messages: [
          { type: 'human', content: input.messages.at(-1).content },
          { type: 'tool', content: 'raw tool output that must not leak' },
          { type: 'ai', content: answer },
        ],
      };
    },
  };
}
