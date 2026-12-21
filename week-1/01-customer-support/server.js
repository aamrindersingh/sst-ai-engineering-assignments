import { getSdkClient, modelName } from '../shared/models.js';
import { createApp } from './app.js';

async function generate({ system, prompt }) {
  const ai = await getSdkClient();
  const result = await ai.models.generateContent({
    model: modelName,
    contents: prompt,
    config: { systemInstruction: system, temperature: 0.4, maxOutputTokens: 500 },
  });
  return result.text ?? '';
}

const port = process.env.PORT || 8081;
createApp({ generate }).listen(port, () => {
  console.log(`customer support api on http://localhost:${port}`);
});
