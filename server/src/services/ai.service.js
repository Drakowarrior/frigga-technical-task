import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const REQUEST_TIMEOUT_MS = 15000;
const RETRY_DELAY_MS = 300;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status) {
  return status === 429 || (status >= 500 && status <= 599);
}

/**
 * Calls Groq's OpenAI-compatible chat completions endpoint.
 * - Fails fast with 503 if GROQ_API_KEY is not configured.
 * - Enforces a 15s timeout and performs 1 retry on 429 / 5xx responses.
 * - Never logs the API key or full prompt contents.
 */
export async function createGroqChatCompletion({
  messages,
  temperature = 0.2,
  maxTokens = 600,
  apiKey = env.groqApiKey,
  model = env.groqModel,
}) {
  if (!apiKey) {
    throw new AppError('AI assistant is not configured', 503);
  }

  const body = JSON.stringify({
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
    reasoning_effort: 'low',
  });

  let lastError;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(GROQ_CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        if (attempt === 0 && isRetryableStatus(response.status)) {
          await sleep(RETRY_DELAY_MS);
          continue;
        }
        throw new AppError('AI assistant is temporarily unavailable. Please try again.', 502);
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content?.trim();

      if (!content) {
        throw new AppError('AI assistant returned an empty response.', 502);
      }

      return content;
    } catch (err) {
      if (err instanceof AppError) {
        throw err;
      }

      const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
      lastError = isTimeout
        ? new AppError('AI assistant timed out. Please try again.', 504)
        : new AppError('Could not reach AI assistant. Please try again.', 502);

      if (attempt === 0 && !isTimeout) {
        await sleep(RETRY_DELAY_MS);
        continue;
      }

      throw lastError;
    }
  }

  throw lastError || new AppError('AI assistant request failed.', 502);
}
