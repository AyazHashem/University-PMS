/* ------------------------------------------------------------------ */
/*  OpenRouter API client                                             */
/*                                                                     */
/*  Configure your free API key in .env.local:                         */
/*    VITE_OPENROUTER_API_KEY=sk-or-...                                */
/*    VITE_OPENROUTER_MODEL=google/gemma-4-31b-it:free                 */
/*                                                                     */
/*  Get a free key at https://openrouter.ai                            */
/*                                                                     */
/*  NOTE: Because this runs in the browser, the API key is visible to  */
/*  end users. For production, move AI calls to a Cloud Function.      */
/* ------------------------------------------------------------------ */

import type { OpenRouterConfig, AiInsightRequest, AiInsightResponse } from './types';
import { DEFAULT_OPENROUTER_CONFIG, isOpenRouterConfigured } from './types';

const REQUEST_TIMEOUT_MS = 45000;
const FALLBACK_FREE_MODEL = 'openrouter/free';
const RETRYABLE_STATUSES = new Set([404, 429, 500, 502, 503, 504]);

interface OpenRouterCompletionResponse {
  model?: string;
  choices?: Array<{
    finish_reason?: string | null;
    message?: {
      content?: string | null;
      refusal?: string | null;
    };
  }>;
}

interface OpenRouterErrorPayload {
  error?: {
    message?: string;
    code?: number;
    metadata?: {
      raw?: string;
    };
  };
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function formatOpenRouterError(status: number, bodyText: string, statusText: string): string {
  try {
    const parsed = JSON.parse(bodyText) as OpenRouterErrorPayload;
    const rawDetail = parsed.error?.metadata?.raw || parsed.error?.message;
    if (status === 429) {
      return 'AI provider is temporarily rate-limited. Please wait a few seconds and try again.';
    }
    if (status === 401 || status === 403) {
      return 'OpenRouter API key is invalid or unauthorized. Please check VITE_OPENROUTER_API_KEY in .env.local.';
    }
    if (rawDetail) {
      return `AI request failed (${status}): ${rawDetail}`;
    }
  } catch {
    // Non-JSON error body
  }
  return `AI request failed (${status}): ${statusText || 'Unknown error'}`;
}

class OpenRouterService {
  private config: OpenRouterConfig;
  private lastUsedModel: string;

  constructor(config?: Partial<OpenRouterConfig>) {
    this.config = { ...DEFAULT_OPENROUTER_CONFIG, ...config };
    this.lastUsedModel = this.config.model || FALLBACK_FREE_MODEL;
  }

  /** Returns whether an API key is available. */
  isConfigured(): boolean {
    return isOpenRouterConfigured() && Boolean(this.config.apiKey);
  }

  /** Returns the most recently used (or configured) model identifier. */
  getModel(): string {
    return this.lastUsedModel || this.config.model || FALLBACK_FREE_MODEL;
  }

  private getBaseUrl(): string {
    return (this.config.baseUrl || 'https://openrouter.ai/api/v1').replace(/\/+$/, '');
  }

  private getReferer(): string {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return 'https://university-project-management.local';
  }

  private getModelCandidates(): string[] {
    const primary = (this.config.model || '').trim();
    if (!primary || primary === FALLBACK_FREE_MODEL) {
      return [FALLBACK_FREE_MODEL];
    }
    return [primary, FALLBACK_FREE_MODEL];
  }

  private async requestModel(
    model: string,
    systemPrompt: string,
    userPrompt: string,
    options?: { temperature?: number; maxTokens?: number }
  ): Promise<{ ok: true; content: string; model: string } | { ok: false; status: number; retryable: boolean; message: string }> {
    const response = await fetch(`${this.getBaseUrl()}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': this.getReferer(),
        'X-Title': 'University Project Management System',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: options?.temperature ?? 0.4,
        max_tokens: options?.maxTokens ?? 1500,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      return {
        ok: false,
        status: response.status,
        retryable: RETRYABLE_STATUSES.has(response.status),
        message: formatOpenRouterError(response.status, errorBody, response.statusText),
      };
    }

    const data = (await response.json()) as OpenRouterCompletionResponse;
    const choice = data.choices?.[0];
    const content = choice?.message?.content?.trim();

    if (!content) {
      return {
        ok: false,
        status: 502,
        retryable: true,
        message:
          choice?.finish_reason === 'length'
            ? 'AI response ran out of token budget before completing. Please retry.'
            : 'OpenRouter returned an empty response. Please retry.',
      };
    }

    const resolvedModel = data.model || model;
    this.lastUsedModel = resolvedModel;
    return { ok: true, content, model: resolvedModel };
  }

  /** Low-level chat completion returning raw text content, with automatic free-model fallback. */
  async chat(
    systemPrompt: string,
    userPrompt: string,
    options?: { temperature?: number; maxTokens?: number }
  ): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error(
        'OpenRouter API key not configured. Set VITE_OPENROUTER_API_KEY in .env.local'
      );
    }

    const candidates = this.getModelCandidates();
    let lastError = 'Failed to reach OpenRouter AI service.';

    for (let i = 0; i < candidates.length; i++) {
      const model = candidates[i];
      const result = await this.requestModel(model, systemPrompt, userPrompt, options);
      if (result.ok) {
        return result.content;
      }
      lastError = result.message;
      if (!result.retryable) {
        throw new Error(result.message);
      }
    }

    throw new Error(lastError);
  }

  /** Request and parse a strict JSON object response from OpenRouter. */
  async generateJson<T>(
    systemPrompt: string,
    userPrompt: string,
    options?: { temperature?: number; maxTokens?: number }
  ): Promise<T> {
    const raw = await this.chat(systemPrompt, userPrompt, {
      temperature: options?.temperature ?? 0.2,
      maxTokens: options?.maxTokens ?? 2200,
    });
    const jsonText = extractJsonObject(raw);
    try {
      return JSON.parse(jsonText) as T;
    } catch {
      throw new Error('AI returned a response that could not be parsed as JSON. Please try again.');
    }
  }

  /** Generate an AI insight from structured context data. */
  async generateInsight(request: AiInsightRequest): Promise<AiInsightResponse> {
    const systemPrompt = this.buildSystemPrompt(request.role, request.insightType);
    const userPrompt = this.buildUserPrompt(request);
    const content = await this.chat(systemPrompt, userPrompt, {
      temperature: 0.4,
      maxTokens: 1200,
    });
    return this.parseInsightResponse(content, request);
  }

  /* ------------------------------------------------------------------ */
  /*  Prompt builders                                                   */
  /* ------------------------------------------------------------------ */

  private buildSystemPrompt(role: 'student' | 'teacher', insightType: string): string {
    const base = `You are an academic analytics assistant for a University Project Management System (like Google Classroom).
You analyze student and instructor data and produce concise, actionable insights in plain language.
Keep responses under 200 words. Use bullet points for recommendations. Be encouraging but honest.`;

    const roleSpecific =
      role === 'student'
        ? 'You are speaking to a student. Use supportive, motivating tone. Focus on what they can do next.'
        : 'You are speaking to a course instructor. Use professional tone. Focus on actionable teaching interventions.';

    const typeSpecific: Record<string, string> = {
      'falling-behind':
        'Identify whether the student is falling behind and explain why, based on grades, missed assignments, and submission patterns.',
      'catch-up-plan':
        'Create a concrete, prioritized catch-up plan with specific steps and estimated time commitments.',
      reminder: 'Write a short, friendly reminder message for an upcoming assignment deadline.',
      'score-distribution':
        'Interpret the assignment score distribution for the instructor. Highlight patterns, outliers, and what they suggest about teaching or the assignment.',
      'student-performance':
        "Analyze a student's performance across multiple assignments. Identify trends, strengths, concerns, and intervention suggestions.",
      general: "Answer the user's question based on the provided academic data.",
    };

    return `${base}\n\n${roleSpecific}\n\nTask: ${typeSpecific[insightType] || typeSpecific.general}`;
  }

  private buildUserPrompt(request: AiInsightRequest): string {
    const { context, data } = request;
    return `Context: ${context}\n\nData:\n${JSON.stringify(data, null, 2)}\n\nProvide your insight now:`;
  }

  /* ------------------------------------------------------------------ */
  /*  Response parsing                                                  */
  /* ------------------------------------------------------------------ */

  private parseInsightResponse(content: string, _request: AiInsightRequest): AiInsightResponse {
    const lines = content
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const recommendations: string[] = [];
    const insightLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith('-') || line.startsWith('•') || line.startsWith('*')) {
        recommendations.push(line.replace(/^[-•*]\s*/, ''));
      } else {
        insightLines.push(line);
      }
    }

    const insight = insightLines.length > 0 ? insightLines.join(' ') : content;
    const confidence: 'low' | 'medium' | 'high' =
      recommendations.length > 0 && insight.length > 50 ? 'high' : 'medium';

    return {
      insight,
      recommendations,
      confidence,
      generatedAt: new Date(),
      model: this.getModel(),
    };
  }
}

export const openRouter = new OpenRouterService();
