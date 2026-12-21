import { systemPrompt } from '../src/prompt.js';
import { recordingModel, show } from './fakeModel.js';

const model = recordingModel();

async function ask(prompt) {
  const messages = [{ role: 'system', content: systemPrompt }, { role: 'user', content: prompt }];
  show('model input', messages);
  await model.invoke(messages);
}

console.log('stage 1: stateless. every call sends only the system prompt and the current question.');
await ask('My preferred language is JavaScript.');
await ask('Which language did I say I prefer?');
console.log('\nthe second call has no trace of the first, so a real model cannot answer it.');
