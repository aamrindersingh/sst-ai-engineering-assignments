export function recordingModel() {
  const inputs = [];
  return {
    inputs,
    async invoke(messages) {
      inputs.push(messages);
      const names = messages.filter((m) => m.role !== 'system').map((m) => `${m.role}: ${m.content}`);
      return { content: `(model saw ${names.length} message${names.length === 1 ? '' : 's'})` };
    },
  };
}

export function show(title, messages) {
  console.log(`\n${title}`);
  for (const m of messages) console.log(`  ${m.role.padEnd(9)} ${m.content.slice(0, 70).replace(/\n/g, ' ')}`);
}
