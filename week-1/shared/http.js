export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function requireText(body, field, max = 2000) {
  const value = body?.[field];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new HttpError(400, `${field} is required and must be a non-empty string`);
  }
  if (value.length > max) {
    throw new HttpError(400, `${field} must be at most ${max} characters`);
  }
  return value.trim();
}

export function textOf(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : (part?.text ?? '')))
      .join('');
  }
  return '';
}

export function finalAgentText(result) {
  const messages = result?.messages ?? [];
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    const type = message._getType?.() ?? message.type ?? message.role;
    if (type === 'ai' || type === 'assistant') {
      const text = textOf(message.content).trim();
      if (text) return text;
    }
  }
  return '';
}

export function sendAnswer(res, text) {
  if (!text || text.trim().length === 0) {
    throw new HttpError(502, 'The model returned an empty answer');
  }
  res.status(200).json({ response: text.trim() });
}

export async function callUpstream(work) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('upstream call failed:', error.message);
    throw new HttpError(502, 'The AI service failed to answer');
  }
}

export function errorHandler(error, req, res, next) {
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ error: 'request body is not valid JSON' });
  }
  const status = error.status ?? 500;
  res.status(status).json({ error: status === 500 ? 'internal server error' : error.message });
}
