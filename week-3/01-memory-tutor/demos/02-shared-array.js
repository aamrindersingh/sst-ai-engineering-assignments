import { buildMessages } from '../src/tutorService.js';
import { recordingModel, show } from './fakeModel.js';

const model = recordingModel();
const history = [];

async function ask(user, prompt) {
  const messages = buildMessages(history, prompt);
  show(`${user} asks, model input`, messages);
  const reply = await model.invoke(messages);
  history.push({ role: 'user', content: prompt }, { role: 'assistant', content: reply.content });
}

console.log('stage 2: one array for everybody. history exists now, but it is shared.');
await ask('alice', 'My preferred language is JavaScript.');
await ask('bob', 'My preferred language is Python.');
await ask('bob', 'Which language did I say I prefer?');
console.log('\nbob\'s last input contains alice\'s message. synthetic data here, but this is the leak the Map fixes.');
