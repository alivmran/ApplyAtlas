import { env } from '../../config/env.js';

export interface AiCompletionRequest {
  system: string;
  user: string;
  expectJson?: boolean;
  timeoutMs?: number;
}

export interface AiProviderResponse {
  provider: string;
  content: string;
}

export class ProviderRateLimitError extends Error {
  constructor(public provider: string, message: string, public status = 429) {
    super(message);
    this.name = 'ProviderRateLimitError';
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Provider 1: Google Gemini API Free Tier (best for long CV + JD context)
 */
export async function callGeminiProvider(
  req: AiCompletionRequest
): Promise<AiProviderResponse> {
  if (!env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY not configured');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
  const res = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: req.system }] },
        contents: [{ role: 'user', parts: [{ text: req.user }] }],
        generationConfig: {
          temperature: 0.25,
          ...(req.expectJson ? { responseMimeType: 'application/json' } : {}),
        },
      }),
    },
    req.timeoutMs ?? 15000
  );

  if (res.status === 429 || res.status === 503) {
    throw new ProviderRateLimitError('gemini', `Gemini throttled (${res.status})`, res.status);
  }
  if (!res.ok) {
    throw new Error(`Gemini error HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!content) {
    throw new Error('Gemini returned empty response');
  }

  return { provider: `gemini:${env.GEMINI_MODEL}`, content };
}

/**
 * Provider 2: Groq Free Tier (fast email & diff generation)
 */
export async function callGroqProvider(
  req: AiCompletionRequest
): Promise<AiProviderResponse> {
  if (!env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY not configured');
  }

  const res = await fetchWithTimeout(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.GROQ_MODEL,
        temperature: 0.25,
        ...(req.expectJson ? { response_format: { type: 'json_object' } } : {}),
        messages: [
          { role: 'system', content: req.system },
          { role: 'user', content: req.user },
        ],
      }),
    },
    req.timeoutMs ?? 12000
  );

  if (res.status === 429 || res.status === 503) {
    throw new ProviderRateLimitError('groq', `Groq throttled (${res.status})`, res.status);
  }
  if (!res.ok) {
    throw new Error(`Groq error HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('Groq returned empty response');
  }

  return { provider: `groq:${env.GROQ_MODEL}`, content };
}

/**
 * Provider 3: OpenRouter :free Models Backup
 */
export async function callOpenRouterProvider(
  req: AiCompletionRequest
): Promise<AiProviderResponse> {
  if (!env.OPENROUTER_API_KEY) {
    throw new Error('OPENROUTER_API_KEY not configured');
  }

  const res = await fetchWithTimeout(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        'HTTP-Referer': env.WEB_URL,
        'X-Title': 'ApplyAtlas',
      },
      body: JSON.stringify({
        model: env.OPENROUTER_MODEL,
        temperature: 0.25,
        messages: [
          { role: 'system', content: req.system },
          { role: 'user', content: req.user },
        ],
      }),
    },
    req.timeoutMs ?? 18000
  );

  if (res.status === 429 || res.status === 503) {
    throw new ProviderRateLimitError(
      'openrouter',
      `OpenRouter throttled (${res.status})`,
      res.status
    );
  }
  if (!res.ok) {
    throw new Error(`OpenRouter error HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error('OpenRouter returned empty response');
  }

  return { provider: `openrouter:${env.OPENROUTER_MODEL}`, content };
}
