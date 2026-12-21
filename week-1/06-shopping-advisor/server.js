import { buildAgent, getSearchTool } from '../shared/models.js';
import { createApp, systemPrompt } from './app.js';
import { shoppingTools } from './tools.js';

const agent = await buildAgent({ tools: [...shoppingTools, await getSearchTool()], systemPrompt });
const port = process.env.PORT || 8086;
createApp({ agent }).listen(port, () => {
  console.log(`shopping advisor api on http://localhost:${port}`);
});
