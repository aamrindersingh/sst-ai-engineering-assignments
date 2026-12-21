import 'dotenv/config';

export async function getModel() {
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is missing, copy .env.example to .env');
  const { ChatGoogle } = await import('@langchain/google');
  return new ChatGoogle({
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    apiKey: process.env.GEMINI_API_KEY,
    temperature: 0.3,
    maxOutputTokens: 700,
  });
}
