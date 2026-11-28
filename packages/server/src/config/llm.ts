import dotenv from 'dotenv';
import { resolve } from 'path';
import axios, { AxiosResponse } from 'axios';

// Load .env from the correct location based on where this file is
// Config file is at: packages/server/src/config/llm.ts
// .env is at: packages/server/.env
const envPath = resolve(__dirname, '../../.env');
dotenv.config({ path: envPath });

export interface ConversationTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface LLMProvider {
  /**
   * Generate a completion. `prompt` is the user question plus rendered context;
   * `system` is the fixed system instruction; `history` (optional) is the prior
   * conversation, sent for coherence only — the answer must still come from the
   * current prompt context.
   */
  generate(prompt: string, system: string, history?: ConversationTurn[]): Promise<string>;
}

export interface LLMConfig {
  provider: string;
  apiKey: string;
  model: string;
}

export function getLLMConfig(): LLMConfig {
  return {
    provider: process.env.LLM_PROVIDER || 'gemini',
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.LLM_MODEL || '',
  };
}

// Typed provider errors carry statusCode so the shared errorHandler in
// middleware/error.ts maps them to the documented HTTP status contract.
export class LLMConfigError extends Error {
  statusCode = 503;
  constructor(
    message = 'El análisis con IA no está disponible. Contactá al administrador e intentá más tarde.',
  ) {
    super(message);
    this.name = 'LLMConfigError';
  }
}

export class LLMRateLimitError extends Error {
  statusCode = 429;
  constructor(
    message = 'El proveedor de IA está temporalmente saturado. Intente nuevamente en unos minutos.',
  ) {
    super(message);
    this.name = 'LLMRateLimitError';
  }
}

export class LLMUpstreamError extends Error {
  statusCode = 502;
  constructor(
    message = 'El proveedor de IA no pudo procesar la consulta. Intente nuevamente más tarde.',
  ) {
    super(message);
    this.name = 'LLMUpstreamError';
  }
}

class GeminiProvider implements LLMProvider {
  constructor(private readonly config: LLMConfig) {}

  async generate(prompt: string, system: string, history?: ConversationTurn[]): Promise<string> {
    let response: AxiosResponse;
    try {
      response = await axios.post(
        `https://generativelanguage.googleapis.com/v1beta/models/${this.config.model}:generateContent`,
        {
          systemInstruction: { parts: [{ text: system }] },
          contents: [
            ...(history ?? []).map((m) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.text }],
            })),
            { role: 'user', parts: [{ text: prompt }] },
          ],
          generationConfig: { temperature: 0.2, maxOutputTokens: 8192 },
        },
        {
          headers: { 'x-goog-api-key': this.config.apiKey },
          timeout: 30000,
          maxContentLength: 1024 * 1024,
        },
      );
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 429) {
          throw new LLMRateLimitError();
        }
        throw new LLMUpstreamError();
      }
      throw new LLMUpstreamError();
    }

    const candidates = response.data?.candidates as
      Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }> | undefined;
    const candidate = candidates?.[0];
    const text = candidate?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';

    // Never silently return a cut answer: if Gemini stopped because it hit the
    // output budget, surface a clear error instead of a partial response.
    if (candidate?.finishReason === 'MAX_TOKENS') {
      throw new LLMUpstreamError(
        'El proveedor de IA alcanzó el límite de longitud de la respuesta. Intente con una pregunta más acotada.',
      );
    }

    if (!text.trim()) {
      throw new LLMUpstreamError('El proveedor de IA devolvió una respuesta vacía.');
    }
    return text;
  }
}

export function getProvider(): LLMProvider {
  const config = getLLMConfig();
  if (!config.apiKey || !config.model) {
    throw new LLMConfigError();
  }
  if (config.provider === 'gemini') {
    return new GeminiProvider(config);
  }
  throw new LLMConfigError(`Proveedor de IA no soportado: ${config.provider}`);
}
