/**
 * Smart Vision Career Agent - Step 2: LLM Client Helper
 * Zero-dependency structured JSON caller supporting 3-Provider Sequential Failover:
 * Groq (llama-3.3-70b-versatile -> openai/gpt-oss-120b) ->
 * Google Gemini (gemini-2.5-flash -> gemini-2.0-flash) ->
 * OpenRouter (google/gemma-3-27b-it:free -> meta-llama/llama-3.3-70b-instruct:free)
 * + optional Anthropic fallback.
 */

import type { LLMProviderConfig } from './careerAgentTypes';

// ============================================================================
// INTERNAL TYPES
// ============================================================================

interface GeminiRequest {
  contents: Array<{
    role: 'user' | 'model';
    parts: Array<{ text: string }>;
  }>;
  generationConfig: {
    responseMimeType: 'application/json';
    temperature: number;
    maxOutputTokens?: number;
  };
}

interface GeminiResponse {
  candidates?: Array<{
    content: {
      parts: Array<{ text: string }>;
    };
    finishReason?: string;
  }>;
  error?: {
    code: number;
    message: string;
    status: string;
  };
}

interface OpenAICompatibleResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
    code?: string | number;
  };
}

interface AnthropicRequest {
  model: string;
  max_tokens: number;
  temperature: number;
  system: string;
  messages: Array<{
    role: 'user' | 'assistant';
    content: string;
  }>;
}

interface AnthropicResponse {
  content?: Array<{
    type: 'text';
    text: string;
  }>;
  error?: {
    type: string;
    message: string;
  };
}

// ============================================================================
// JSON EXTRACTION UTILITIES
// ============================================================================

function extractJson<T>(text: string): T {
  let cleaned = String(text ?? '').trim();

  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '');
    const closingFence = cleaned.lastIndexOf('```');
    if (closingFence !== -1) {
      cleaned = cleaned.slice(0, closingFence);
    }
    cleaned = cleaned.trim();
  }

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  return JSON.parse(cleaned) as T;
}

function validateJsonStructure<T>(obj: unknown, _expectedKeys?: string[]): obj is T {
  return obj !== null && typeof obj === 'object';
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// ============================================================================
// PROVIDER 1: GROQ API CALLER
// ============================================================================

interface CallOpenAICompatibleOptions {
  apiKey: string;
  models: string[];
  systemPrompt: string;
  userPrompt: string;
  timeoutMs: number;
  temperature?: number;
}

async function callGroqApi<T>(options: CallOpenAICompatibleOptions): Promise<T> {
  const { apiKey, models, systemPrompt, userPrompt, timeoutMs, temperature = 0.3 } = options;
  let lastError: Error | undefined;

  for (const targetModel of models) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: targetModel,
          temperature,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        const errText = await response.text().catch(() => 'Unknown error');
        throw new Error(`Groq API error (${response.status} on ${targetModel}): ${errText}`);
      }

      const data = (await response.json()) as OpenAICompatibleResponse;
      if (data.error?.message) {
        throw new Error(`Groq API error: ${data.error.message}`);
      }
      const rawText = data.choices?.[0]?.message?.content;
      if (!rawText || !rawText.trim()) {
        throw new Error(`Groq (${targetModel}) returned empty content`);
      }
      return extractJson<T>(rawText);
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err instanceof Error ? err : new Error(String(err));
      if (targetModel !== models[models.length - 1]) {
        await sleep(300);
      }
    }
  }

  throw lastError ?? new Error('Groq API request failed');
}

// ============================================================================
// PROVIDER 2: GOOGLE GEMINI API CALLER
// ============================================================================

interface CallGeminiOptions {
  apiKey: string;
  models: string[];
  systemPrompt: string;
  userPrompt: string;
  timeoutMs: number;
  temperature?: number;
  maxOutputTokens?: number;
}

async function callGeminiApi<T>(options: CallGeminiOptions): Promise<T> {
  const {
    apiKey,
    models,
    systemPrompt,
    userPrompt,
    timeoutMs,
    temperature = 0.35,
    maxOutputTokens,
  } = options;

  const requestBody: GeminiRequest = {
    contents: [
      {
        role: 'user',
        parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature,
      ...(maxOutputTokens && { maxOutputTokens }),
    },
  };

  let lastError: Error | undefined;

  for (const targetModel of models) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        throw new Error(`Gemini API error (${response.status} on ${targetModel}): ${errorText}`);
      }

      const data = (await response.json()) as GeminiResponse;
      if (data.error) {
        throw new Error(`Gemini API error: ${data.error.message}`);
      }
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text || !text.trim()) {
        throw new Error(`Gemini (${targetModel}) returned empty content`);
      }

      return extractJson<T>(text);
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err instanceof Error ? err : new Error(String(err));
      if (targetModel !== models[models.length - 1]) {
        await sleep(300);
      }
    }
  }

  throw lastError ?? new Error('Gemini API request failed');
}

// ============================================================================
// PROVIDER 3: OPENROUTER API CALLER
// ============================================================================

async function callOpenRouterApi<T>(options: CallOpenAICompatibleOptions): Promise<T> {
  const { apiKey, models, systemPrompt, userPrompt, timeoutMs, temperature = 0.3 } = options;
  let lastError: Error | undefined;

  for (const targetModel of models) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'X-Title': 'Smart Vision AI',
        },
        body: JSON.stringify({
          model: targetModel,
          temperature,
          messages: [
            { role: 'system', content: `${systemPrompt}\n\nRespond strictly with valid JSON only.` },
            { role: 'user', content: userPrompt },
          ],
        }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        const errText = await response.text().catch(() => 'Unknown error');
        throw new Error(`OpenRouter API error (${response.status} on ${targetModel}): ${errText}`);
      }

      const data = (await response.json()) as OpenAICompatibleResponse;
      if (data.error?.message) {
        throw new Error(`OpenRouter API error: ${data.error.message}`);
      }
      const rawText = data.choices?.[0]?.message?.content;
      if (!rawText || !rawText.trim()) {
        throw new Error(`OpenRouter (${targetModel}) returned empty content`);
      }
      return extractJson<T>(rawText);
    } catch (err) {
      clearTimeout(timeoutId);
      lastError = err instanceof Error ? err : new Error(String(err));
      if (targetModel !== models[models.length - 1]) {
        await sleep(300);
      }
    }
  }

  throw lastError ?? new Error('OpenRouter API request failed');
}

// ============================================================================
// OPTIONAL ANTHROPIC FALLBACK
// ============================================================================

interface CallAnthropicOptions {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  timeoutMs: number;
  temperature?: number;
  maxTokens?: number;
}

async function callAnthropicApi<T>(options: CallAnthropicOptions): Promise<T> {
  const {
    apiKey,
    model,
    systemPrompt,
    userPrompt,
    timeoutMs,
    temperature = 0.35,
    maxTokens = 8192,
  } = options;

  const url = 'https://api.anthropic.com/v1/messages';

  const requestBody: AnthropicRequest = {
    model,
    max_tokens: maxTokens,
    temperature,
    system: systemPrompt,
    messages: [{ role: 'user', content: userPrompt }],
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Anthropic API error (${response.status}): ${errorText}`);
    }

    const data = (await response.json()) as AnthropicResponse;

    if (data.error) {
      throw new Error(`Anthropic API error: ${data.error.message}`);
    }

    if (!data.content || data.content.length === 0) {
      throw new Error('Anthropic API returned empty content');
    }

    const text = data.content[0]!.text;
    return extractJson<T>(text);
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Anthropic API request timed out after ${timeoutMs}ms`);
    }
    throw error;
  }
}

// ============================================================================
// MAIN EXPORTED FUNCTION — 3-PROVIDER SEQUENTIAL AUTO-FAILOVER
// ============================================================================

export async function callStructuredJsonLLM<T>(params: {
  systemPrompt: string;
  userPrompt: string;
  config: LLMProviderConfig;
  expectedKeys?: string[];
  retryOnMalformedJson?: boolean;
}): Promise<T> {
  const {
    systemPrompt,
    userPrompt,
    config,
    expectedKeys,
    retryOnMalformedJson = true,
  } = params;

  const timeoutMs = config.timeoutMs ?? 45000;
  const groqModels = [
    config.groqModel ?? 'llama-3.3-70b-versatile',
    'openai/gpt-oss-120b',
  ].filter((m, i, arr) => arr.indexOf(m) === i);
  const geminiModels = [
    config.geminiModel ?? 'gemini-2.5-flash',
    'gemini-2.0-flash',
  ].filter((m, i, arr) => arr.indexOf(m) === i);
  const openRouterModels = [
    config.openRouterModel ?? 'google/gemma-3-27b-it:free',
    'meta-llama/llama-3.3-70b-instruct:free',
  ].filter((m, i, arr) => arr.indexOf(m) === i);
  const anthropicModel = config.anthropicModel ?? 'claude-sonnet-4-20250514';

  const runWaterfall = async (sysPrompt: string, temp: number): Promise<T | null> => {
    let innerError: Error | undefined;

    if (config.groqApiKey) {
      try {
        const res = await callGroqApi<T>({
          apiKey: config.groqApiKey,
          models: groqModels,
          systemPrompt: sysPrompt,
          userPrompt,
          timeoutMs,
          temperature: temp,
        });
        if (validateJsonStructure<T>(res, expectedKeys)) return res;
      } catch (err) {
        innerError = err instanceof Error ? err : new Error(String(err));
      }
    }

    if (config.geminiApiKey) {
      try {
        const res = await callGeminiApi<T>({
          apiKey: config.geminiApiKey,
          models: geminiModels,
          systemPrompt: sysPrompt,
          userPrompt,
          timeoutMs,
          temperature: temp,
        });
        if (validateJsonStructure<T>(res, expectedKeys)) return res;
      } catch (err) {
        innerError = err instanceof Error ? err : new Error(String(err));
      }
    }

    if (config.openRouterApiKey) {
      try {
        const res = await callOpenRouterApi<T>({
          apiKey: config.openRouterApiKey,
          models: openRouterModels,
          systemPrompt: sysPrompt,
          userPrompt,
          timeoutMs,
          temperature: temp,
        });
        if (validateJsonStructure<T>(res, expectedKeys)) return res;
      } catch (err) {
        innerError = err instanceof Error ? err : new Error(String(err));
      }
    }

    if (config.anthropicApiKey) {
      try {
        const res = await callAnthropicApi<T>({
          apiKey: config.anthropicApiKey,
          model: anthropicModel,
          systemPrompt: sysPrompt,
          userPrompt,
          timeoutMs,
          temperature: temp,
        });
        if (validateJsonStructure<T>(res, expectedKeys)) return res;
      } catch (err) {
        innerError = err instanceof Error ? err : new Error(String(err));
      }
    }

    if (innerError) throw innerError;
    return null;
  };

  let lastError: Error | undefined;

  try {
    const firstPass = await runWaterfall(systemPrompt, 0.35);
    if (firstPass) return firstPass;
  } catch (err) {
    lastError = err instanceof Error ? err : new Error(String(err));
  }

  if (
    retryOnMalformedJson &&
    (config.groqApiKey ||
      config.geminiApiKey ||
      config.openRouterApiKey ||
      config.anthropicApiKey)
  ) {
    const strictSystemPrompt = `${systemPrompt}

CRITICAL: Your response MUST be valid JSON only. No markdown, no explanations, no extra text. The response will be parsed directly with JSON.parse().`;
    try {
      const retryPass = await runWaterfall(strictSystemPrompt, 0.2);
      if (retryPass) return retryPass;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw new Error(
    `All LLM providers failed. Last error: ${lastError?.message ?? 'Unknown error'}.`
  );
}

// ============================================================================
// UTILITY: TEST CONNECTION
// ============================================================================

export async function testLlmConnection(config: LLMProviderConfig): Promise<{
  groq: boolean;
  gemini: boolean;
  openRouter: boolean;
  anthropic: boolean;
  errors: string[];
}> {
  const testPrompt = 'Return a JSON object with a single key "status" set to "ok".';
  const testSystemPrompt = 'You are a test responder. Return only valid JSON.';

  const errors: string[] = [];
  let groqOk = false;
  let geminiOk = false;
  let openRouterOk = false;
  let anthropicOk = false;

  if (config.groqApiKey) {
    try {
      await callGroqApi<{ status: string }>({
        apiKey: config.groqApiKey,
        models: [config.groqModel ?? 'llama-3.3-70b-versatile'],
        systemPrompt: testSystemPrompt,
        userPrompt: testPrompt,
        timeoutMs: 10000,
      });
      groqOk = true;
    } catch (error) {
      errors.push(`Groq: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (config.geminiApiKey) {
    try {
      await callGeminiApi<{ status: string }>({
        apiKey: config.geminiApiKey,
        models: [config.geminiModel ?? 'gemini-2.5-flash', 'gemini-2.0-flash'],
        systemPrompt: testSystemPrompt,
        userPrompt: testPrompt,
        timeoutMs: 10000,
      });
      geminiOk = true;
    } catch (error) {
      errors.push(`Gemini: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (config.openRouterApiKey) {
    try {
      await callOpenRouterApi<{ status: string }>({
        apiKey: config.openRouterApiKey,
        models: [config.openRouterModel ?? 'google/gemma-3-27b-it:free'],
        systemPrompt: testSystemPrompt,
        userPrompt: testPrompt,
        timeoutMs: 10000,
      });
      openRouterOk = true;
    } catch (error) {
      errors.push(`OpenRouter: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  if (config.anthropicApiKey) {
    try {
      await callAnthropicApi<{ status: string }>({
        apiKey: config.anthropicApiKey,
        model: config.anthropicModel ?? 'claude-sonnet-4-20250514',
        systemPrompt: testSystemPrompt,
        userPrompt: testPrompt,
        timeoutMs: 10000,
      });
      anthropicOk = true;
    } catch (error) {
      errors.push(`Anthropic: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return {
    groq: groqOk,
    gemini: geminiOk,
    openRouter: openRouterOk,
    anthropic: anthropicOk,
    errors,
  };
}