export async function sendPrompt(conversationId, prompt) {
  let res;
  try {
    res = await fetch('/api/tutor/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ conversationId, prompt }),
    });
  } catch {
    throw new Error('could not reach the server');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'request failed');
  if (typeof data.response !== 'string' || !data.response.trim()) throw new Error('empty answer');
  return data.response;
}

export async function deleteConversation(conversationId) {
  try {
    await fetch(`/api/tutor/conversations/${encodeURIComponent(conversationId)}`, { method: 'DELETE' });
  } catch {
    return;
  }
}
