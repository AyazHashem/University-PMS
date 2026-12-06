import { useCallback, useState } from 'react';
import { openRouter } from '../openRouterService';
import type { AiInsightRequest, AiInsightResponse } from '../types';

interface UseAiInsightsReturn {
  generate: (request: AiInsightRequest) => Promise<AiInsightResponse | null>;
  loading: boolean;
  error: string | null;
  lastResponse: AiInsightResponse | null;
  isConfigured: boolean;
}

/**
 * Hook for generating AI-powered academic insights via OpenRouter.
 * Falls back gracefully when no API key is configured.
 */
export const useAiInsights = (role: 'student' | 'teacher'): UseAiInsightsReturn => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResponse, setLastResponse] = useState<AiInsightResponse | null>(null);

  const generate = useCallback(
    async (request: AiInsightRequest): Promise<AiInsightResponse | null> => {
      setLoading(true);
      setError(null);

      try {
        const response = await openRouter.generateInsight({
          ...request,
          role,
        });
        setLastResponse(response);
        return response;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to generate AI insight.';
        setError(message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [role]
  );

  return {
    generate,
    loading,
    error,
    lastResponse,
    isConfigured: openRouter.isConfigured(),
  };
};
