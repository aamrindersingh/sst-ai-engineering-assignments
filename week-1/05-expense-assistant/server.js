import { buildAgent } from '../shared/models.js';
import { createApp, systemPrompt } from './app.js';
import { expenseTools } from './tools.js';

const agent = await buildAgent({ tools: expenseTools, systemPrompt });
const port = process.env.PORT || 8085;
createApp({ agent }).listen(port, () => {
  console.log(`expense assistant api on http://localhost:${port}`);
});
