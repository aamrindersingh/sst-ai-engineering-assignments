import { createApp } from './app.js';
import { createHistoryStore } from './historyStore.js';
import { getModel } from './model.js';
import { createTutorService } from './tutorService.js';

const llm = await getModel();
const tutor = createTutorService({ llm, store: createHistoryStore() });
const port = process.env.PORT || 8004;

createApp({ tutor, origin: process.env.CLIENT_ORIGIN }).listen(port, () => {
  console.log(`memory tutor api on http://localhost:${port}`);
});
