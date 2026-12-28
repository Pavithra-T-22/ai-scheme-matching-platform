// Browser client for the StartupGrowth Flask RAG API.
// No Gemini key or server credential is used in frontend code.

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const DEFAULT_TIMEOUT_MS = 60000;
const HEALTH_TIMEOUT_MS = 8000;

export class AssistantApiError extends Error {
  constructor(message, code = 'api_error', status = 0) {
    super(message);
    this.name = 'AssistantApiError';
    this.code = code;
    this.status = status;
  }
}

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

async function requestJson(path, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(apiUrl(path), {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new AssistantApiError(
        'The AI assistant took too long to answer. Try again.',
        'timeout',
      );
    }
    throw new AssistantApiError(
      'Could not reach the AI assistant service. Check that the Flask backend is running and that the API address is configured.',
      'network_error',
    );
  } finally {
    window.clearTimeout(timer);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const code = data?.error?.code || 'api_error';
    const message =
      data?.error?.message ||
      `The AI assistant returned an error (${response.status}). Try again.`;
    throw new AssistantApiError(message, code, response.status);
  }

  if (!data || typeof data !== 'object') {
    throw new AssistantApiError(
      'The AI assistant returned an invalid response.',
      'invalid_response',
      response.status,
    );
  }

  return data;
}

export function fetchAiHealth() {
  return requestJson('/api/health', { method: 'GET' }, HEALTH_TIMEOUT_MS);
}

export function askAssistant(question, language = 'en') {
  return requestJson('/api/ask', {
    method: 'POST',
    body: JSON.stringify({ question, language }),
  });
}
