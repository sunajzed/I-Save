import axios, { AxiosError } from 'axios';
import { AppError } from '../types/instagram';

interface KeyState {
  key: string;
  masked: string;
  healthy: boolean;
  cooldownUntil: number;
  failures: number;
}

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const COOLDOWN_MS = 60 * 1000; // 1 minute cooldown on 429/5xx

class OpenRouterKeyPool {
  private keys: KeyState[] = [];
  private cursor = 0;

  constructor() {
    this.reloadKeys();
  }

  public reloadKeys(): void {
    const raw = process.env.OPENROUTER_API_KEYS || process.env.OPENROUTER_API_KEY || '';
    const parsed = raw
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length > 0 && !k.startsWith('your_'));

    this.keys = parsed.map((k) => ({
      key: k,
      masked: `...${k.slice(-6)}`,
      healthy: true,
      cooldownUntil: 0,
      failures: 0,
    }));
    this.cursor = 0;
  }

  private getNextHealthyKey(): KeyState | null {
    if (this.keys.length === 0) return null;
    const now = Date.now();

    for (let i = 0; i < this.keys.length; i++) {
      const idx = (this.cursor + i) % this.keys.length;
      const candidate = this.keys[idx];
      if (candidate.healthy && candidate.cooldownUntil <= now) {
        this.cursor = (idx + 1) % this.keys.length;
        return candidate;
      }
    }
    return null;
  }

  public getHealthSummary() {
    const now = Date.now();
    return {
      totalKeys: this.keys.length,
      healthyKeys: this.keys.filter((k) => k.healthy && k.cooldownUntil <= now).length,
      keys: this.keys.map((k) => ({
        id: k.masked,
        healthy: k.healthy,
        inCooldown: k.cooldownUntil > now,
        failures: k.failures,
      })),
    };
  }

  public async chatCompletion(systemPrompt: string, userPrompt: string): Promise<string> {
    if (this.keys.length === 0) {
      throw new AppError(
        'OpenRouter AI is not configured. Set OPENROUTER_API_KEYS in the backend environment.',
        503,
        'MISSING_API_KEY'
      );
    }

    const model = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.1-8b-instruct:free';
    const maxAttempts = this.keys.length;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const keyState = this.getNextHealthyKey();
      if (!keyState) {
        throw new AppError(
          'All AI API keys are currently rate-limited or unavailable. Please try again in a minute.',
          429,
          'API_QUOTA_EXCEEDED'
        );
      }

      try {
        const res = await axios.post(
          OPENROUTER_URL,
          {
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            max_tokens: 450,
            temperature: 0.7,
          },
          {
            timeout: 20000,
            headers: {
              Authorization: `Bearer ${keyState.key}`,
              'Content-Type': 'application/json',
              'HTTP-Referer': 'https://i-save.onrender.com',
              'X-Title': 'VYLO',
            },
          }
        );

        const content = res.data?.choices?.[0]?.message?.content;
        if (!content) {
          throw new Error('Empty AI response');
        }
        return String(content).trim();
      } catch (err) {
        keyState.failures += 1;
        if (axios.isAxiosError(err)) {
          const status = (err as AxiosError).response?.status;
          if (status === 401 || status === 403) {
            keyState.healthy = false; // Invalid/revoked key
          } else {
            keyState.cooldownUntil = Date.now() + COOLDOWN_MS;
          }
        } else {
          keyState.cooldownUntil = Date.now() + COOLDOWN_MS;
        }
      }
    }

    throw new AppError(
      'AI service is temporarily unavailable after trying all keys.',
      502,
      'PROVIDER_UNAVAILABLE'
    );
  }
}

export const openRouterPool = new OpenRouterKeyPool();
