import { buildAgent } from '../shared/models.js';
import { createApp, systemPrompt } from './app.js';
import { getUniversityInformation } from './tool.js';

const agent = await buildAgent({ tools: [getUniversityInformation], systemPrompt });
const port = process.env.PORT || 8084;
createApp({ agent }).listen(port, () => {
  console.log(`university helpdesk api on http://localhost:${port}`);
});
