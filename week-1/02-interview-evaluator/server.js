import { getChatModel } from '../shared/models.js';
import { createApp } from './app.js';

const llm = await getChatModel({ temperature: 0.2, maxOutputTokens: 600 });
const port = process.env.PORT || 8082;
createApp({ llm }).listen(port, () => {
  console.log(`interview evaluator api on http://localhost:${port}`);
});
