import 'dotenv/config';

export const modelName = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

function needKey() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing, copy .env.example to .env and fill it in');
  }
  return process.env.GEMINI_API_KEY;
}

let sdkClient;
export async function getSdkClient() {
  if (!sdkClient) {
    const { GoogleGenAI } = await import('@google/genai');
    sdkClient = new GoogleGenAI({ apiKey: needKey(), httpOptions: { timeout: 20000 } });
  }
  return sdkClient;
}

let chatModel;
export async function getChatModel(options = {}) {
  if (!chatModel) {
    const { ChatGoogle } = await import('@langchain/google');
    chatModel = new ChatGoogle({
      model: modelName,
      apiKey: needKey(),
      temperature: 0.3,
      maxOutputTokens: 800,
      ...options,
    });
  }
  return chatModel;
}

export async function getSearchTool() {
  if (!process.env.TAVILY_API_KEY) {
    throw new Error('TAVILY_API_KEY is missing, copy .env.example to .env and fill it in');
  }
  const { TavilySearch } = await import('@langchain/tavily');
  return new TavilySearch({ maxResults: 5, topic: 'general' });
}

export async function buildAgent({ tools, systemPrompt }) {
  const { createAgent } = await import('langchain');
  return createAgent({ model: await getChatModel(), tools, systemPrompt });
}
