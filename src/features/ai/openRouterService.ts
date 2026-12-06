/* ------------------------------------------------------------------ */
/*  OpenRouter API client                                             */
/*                                                                     */
/*  Configure your free API key in .env.local:                         */
/*    VITE_OPENROUTER_API_KEY=sk-or-...                                */
/*    VITE_OPENROUTER_MODEL=meta-llama/llama-3.2-3b-instruct:free      */
/*                                                                     */
/*  Get a free key at https://openrouter.ai                            */
/*                                                                     */
/*  NOTE: Because this runs in the browser, the API key is visible to  */
/*  end users. For production, move AI calls to a Cloud Function.      */
/* ------------------------------------------------------------------ */

import type { OpenRouterConfig, AiInsightRequest, AiInsightResponse } from './types';
import { DEFAULT_OPENROUTER_CONFIG, isOpenRouterConfigured } from './types';

const REQUEST_TIMEOUT_MS = 30000;

class OpenRouterService {
  private config: OpenRouterConfig;

  constructor(config?: Partial<OpenRouterConfig>) {
    this.config = { ...DEFAULT_OPENROUTER_CONFIG, ...config };
  }

  /** Returns whether an API key is available. */
  isConfigured(): boolean {
    return isOpenRouterConfigured() && Boolean(this.config.apiKey);
  }

  /** Generate an AI insight from structured context data. */
  async generateInsight(request: AiInsightRequest): Promise<AiInsightResponse> {
    if (!this.isConfigured()) {
      throw new Error(
        'OpenRouter API key not configured. Set VITE_OPENROUTER_API_KEY in .env.local'
      );
    }

    const systemPrompt = this.buildSystemPrompt(request.role, request.insightType);
    const userPrompt = this.buildUserPrompt(request);

    const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://university-project-management.local',
        'X-Title': 'University Project Management System',
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.4,
        max_tokens: 800,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      throw new Error(
        `OpenRouter API error (${response.status}): ${errorBody || response.statusText}`
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('OpenRouter returned an empty response.');
    }

    return this.parseInsightResponse(content, request);
  }

  /* ------------------------------------------------------------------ */
  /*  Prompt builders                                                   */
  /* ------------------------------------------------------------------ */

  private buildSystemPrompt(role: 'student' | 'teacher', insightType: string): string {
    const base = `You are an academic analytics assistant for a University Project Management System (like Google Classroom). 
You analyze student and instructor data and produce concise, actionable insights in plain language.
Keep responses under 200 words. Use bullet points for recommendations. Be encouraging but honest.`;

    const roleSpecific = role === 'student'
      ? 'You are speaking to a student. Use supportive, motivating tone. Focus on what they can do next.'
      : 'You are speaking to a course instructor. Use professional tone. Focus on actionable teaching interventions.';

    const typeSpecific: Record<string, string> = {
      'falling-behind': 'Identify whether the student is falling behind and explain why, based on grades, missed assignments, and submission patterns.',
      'catch-up-plan': 'Create a concrete, prioritized catch-up plan with specific steps and estimated time commitments.',
      'reminder': 'Write a short, friendly reminder message for an upcoming assignment deadline.',
      'score-distribution': 'Interpret the assignment score distribution for the instructor. Highlight patterns, outliers, and what they suggest about teaching or the assignment.',
      'student-performance': 'Analyze a student\'s performance across multiple assignments. Identify trends, strengths, concerns, and intervention suggestions.',
      'general': 'Answer the user\'s question based on the provided academic data.',
    };

    return `${base}\n\n${roleSpecific}\n\nTask: ${typeSpecific[insightType] || typeSpecific['general']}`;
  }

  private buildUserPrompt(request: AiInsightRequest): string {
    const { context, data } = request;
    return `Context: ${context}\n\nData:\n${JSON.stringify(data, null, 2)}\n\nProvide your insight now:`;
  }

  /* ------------------------------------------------------------------ */
  /*  Response parsing                                                  */
  /* ------------------------------------------------------------------ */

  private parseInsightResponse(content: string, _request: AiInsightRequest): AiInsightResponse {
    // Split content into main insight and recommendations (bullet lines)
    const lines = content.split('\n').map((l) => l.trim()).filter(Boolean);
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
      model: this.config.model,
    };
  }
}

export const openRouter = new OpenRouterService();
