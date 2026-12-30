import { env } from '../../config/env.js';
import { cache } from '../../lib/redis.js';
import {
  callGeminiProvider,
  callGroqProvider,
  callOpenRouterProvider,
  ProviderRateLimitError,
  type AiCompletionRequest,
  type AiProviderResponse,
} from './providers.js';

export interface AiRouterResult {
  ok: boolean;
  provider: string;
  content?: string;
  failoverTrail: Array<{ provider: string; status: 'SUCCESS' | 'RATE_LIMITED' | 'SKIPPED' | 'ERROR'; reason?: string }>;
  notice?: string;
}

interface ProviderSlot {
  name: 'gemini' | 'groq' | 'openrouter';
  isConfigured: () => boolean;
  call: (req: AiCompletionRequest) => Promise<AiProviderResponse>;
}

const PROVIDERS: ProviderSlot[] = [
  { name: 'gemini', isConfigured: () => Boolean(env.GEMINI_API_KEY), call: callGeminiProvider },
  { name: 'groq', isConfigured: () => Boolean(env.GROQ_API_KEY), call: callGroqProvider },
  {
    name: 'openrouter',
    isConfigured: () => Boolean(env.OPENROUTER_API_KEY),
    call: callOpenRouterProvider,
  },
];

/**
 * Zero-Spend Free-Tier AI Fallback Chain (SRS Section 4 & Acceptance Criterion 5).
 * Priority order: Gemini Free Tier -> Groq Free Tier -> OpenRouter :free.
 * Automatically fails over on HTTP 429 / timeout and cools down throttled providers in Redis/memory.
 */
export async function runAiFallbackChain(
  req: AiCompletionRequest,
  options: { simulatePrimaryRateLimit?: boolean } = {}
): Promise<AiRouterResult> {
  const trail: AiRouterResult['failoverTrail'] = [];
  const simulate429 = options.simulatePrimaryRateLimit || env.SIMULATE_PRIMARY_AI_RATE_LIMIT;

  for (let idx = 0; idx < PROVIDERS.length; idx++) {
    const slot = PROVIDERS[idx]!;

    if (idx === 0 && simulate429) {
      trail.push({
        provider: slot.name,
        status: 'RATE_LIMITED',
        reason: 'Simulated HTTP 429 primary provider rate-limit triggered failover',
      });
      continue;
    }

    if (!slot.isConfigured()) {
      trail.push({
        provider: slot.name,
        status: 'SKIPPED',
        reason: 'API key not configured',
      });
      continue;
    }

    const cooldown = await cache.get(`ai-cooldown:${slot.name}`);
    if (cooldown) {
      trail.push({
        provider: slot.name,
        status: 'RATE_LIMITED',
        reason: 'Provider in 60s rate-limit cooldown',
      });
      continue;
    }

    try {
      const response = await slot.call(req);
      trail.push({ provider: response.provider, status: 'SUCCESS' });
      return {
        ok: true,
        provider: response.provider,
        content: response.content,
        failoverTrail: trail,
      };
    } catch (err) {
      if (err instanceof ProviderRateLimitError) {
        await cache.set(`ai-cooldown:${slot.name}`, '1', 60);
        trail.push({
          provider: slot.name,
          status: 'RATE_LIMITED',
          reason: err.message,
        });
      } else {
        trail.push({
          provider: slot.name,
          status: 'ERROR',
          reason: err instanceof Error ? err.message : 'Unknown provider error',
        });
      }
    }
  }

  return {
    ok: false,
    provider: 'deterministic-local-engine',
    failoverTrail: trail,
    notice:
      'External free-tier AI providers are currently rate-limited or unconfigured. Generated with ApplyAtlas local deterministic engine — your drafts and Master Profile remain safely preserved.',
  };
}
