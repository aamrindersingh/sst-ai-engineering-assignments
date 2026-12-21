import { buildAgent, getSearchTool } from '../shared/models.js';
import { createApp, systemPrompt } from './app.js';

const agent = await buildAgent({ tools: [await getSearchTool()], systemPrompt });
const port = process.env.PORT || 8083;
createApp({ agent }).listen(port, () => {
  console.log(`career research api on http://localhost:${port}`);
});
