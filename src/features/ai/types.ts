/* ------------------------------------------------------------------ */
/*  OpenRouter AI integration types                                   */
/* ------------------------------------------------------------------ */

export interface OpenRouterConfig {
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface AiInsightRequest {
  context: string;
  data: Record<string, unknown>;
  role: 'student' | 'teacher';
  insightType: 'falling-behind' | 'catch-up-plan' | 'reminder' | 'score-distribution' | 'student-performance' | 'general';
}

export interface AiInsightResponse {
  insight: string;
  recommendations: string[];
  confidence: 'low' | 'medium' | 'high';
  generatedAt: Date;
  model: string;
}

/* ------------------------------------------------------------------ */
/*  Default configuration                                             */
/* ------------------------------------------------------------------ */

export const DEFAULT_OPENROUTER_CONFIG: OpenRouterConfig = {
  apiKey: import.meta.env.VITE_OPENROUTER_API_KEY ?? '',
  model: import.meta.env.VITE_OPENROUTER_MODEL ?? 'meta-llama/llama-3.2-3b-instruct:free',
  baseUrl: import.meta.env.VITE_OPENROUTER_BASE_URL ?? 'https://openrouter.ai/api/v1',
};

export const isOpenRouterConfigured = () => Boolean(
  import.meta.env.VITE_OPENROUTER_API_KEY
);
