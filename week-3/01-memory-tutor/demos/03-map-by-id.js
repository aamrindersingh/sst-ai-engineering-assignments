import { createHistoryStore } from '../src/historyStore.js';
import { createTutorService } from '../src/tutorService.js';
import { recordingModel, show } from './fakeModel.js';

const model = recordingModel();
const tutor = createTutorService({
  llm: model,
  store: createHistoryStore(),
  onModelInput: (id, messages) => show(`conversation ${id}, model input`, messages),
});

console.log('stage 3: a Map keyed by conversation id, kept in a separate service.');
await tutor.chat('chat-a', 'My preferred language is JavaScript.');
await tutor.chat('chat-b', 'My preferred language is Python.');
await tutor.chat('chat-a', 'Which language did I say I prefer?');
await tutor.chat('chat-b', 'Which language did I say I prefer?');
tutor.clear('chat-a');
await tutor.chat('chat-a', 'And now?');
console.log('\neach conversation only sees its own messages, and clearing chat-a leaves chat-b alone.');
